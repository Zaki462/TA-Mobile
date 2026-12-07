begin;

with request_allocations as (
  select
    food_id,
    coalesce(sum(portions_requested) filter (where status <> 'cancelled'), 0)::integer
      as allocated_portions,
    bool_or(status not in ('completed', 'cancelled')) as has_active_requests
  from public.food_requests
  group by food_id
)
update public.foods as food
set portions = greatest(0, food.portions - allocations.allocated_portions),
    status = case
      when greatest(0, food.portions - allocations.allocated_portions) > 0 then 'Tersedia'
      when allocations.has_active_requests then 'Dipesan'
      else 'Selesai'
    end
from request_allocations as allocations
where allocations.food_id = food.id;

comment on column public.foods.portions is
  'Jumlah porsi yang masih tersedia untuk diminta.';

drop policy if exists "Donatur atau Admin dapat menghapus donasi" on public.foods;
create policy "Donatur atau Admin dapat menghapus donasi"
  on public.foods for delete
  to authenticated
  using (
    public.is_admin()
    or (
      auth.uid() = donor_id
      and not exists (
        select 1
        from public.food_requests r
        where r.food_id = foods.id
          and r.status not in ('completed', 'cancelled')
      )
    )
  );

create or replace function public.request_food_donation(
  p_food_id uuid,
  p_portions integer default 1,
  p_notes text default null
)
returns uuid
language plpgsql
security definer set search_path = public
as $$
declare
  v_user_id uuid := auth.uid();
  v_profile record;
  v_food record;
  v_request_id uuid;
begin
  if v_user_id is null then
    raise exception 'Anda harus masuk untuk meminta donasi.';
  end if;

  select role, verification_status, is_active
  into v_profile
  from public.profiles
  where id = v_user_id;

  if not found or not v_profile.is_active then
    raise exception 'Akun Anda sedang dinonaktifkan.';
  end if;

  if v_profile.verification_status <> 'verified' then
    raise exception 'Akun Anda masih menunggu verifikasi Admin.';
  end if;

  select id, donor_id, name, status, portions
  into v_food
  from public.foods
  where id = p_food_id
  for update;

  if not found then
    raise exception 'Donasi tidak ditemukan.';
  end if;

  if v_food.donor_id = v_user_id then
    raise exception 'Anda tidak dapat meminta donasi milik sendiri.';
  end if;

  if v_food.status <> 'Tersedia' then
    raise exception 'Donasi ini sudah tidak tersedia.';
  end if;

  if p_portions is null or p_portions < 1 or p_portions > v_food.portions then
    raise exception 'Jumlah porsi permintaan tidak valid.';
  end if;

  insert into public.food_requests (food_id, requester_id, portions_requested, notes, status)
  values (p_food_id, v_user_id, p_portions, p_notes, 'pending')
  returning id into v_request_id;

  update public.foods
  set portions = portions - p_portions,
      status = case when portions - p_portions > 0 then 'Tersedia' else 'Dipesan' end
  where id = p_food_id;

  insert into public.activities (user_id, food_id, title, detail, status)
  values
    (v_user_id, p_food_id, 'Permintaan dikirim', 'Meminta ' || p_portions || ' porsi ' || v_food.name, 'approved'),
    (v_food.donor_id, p_food_id, 'Permintaan masuk', 'Ada permintaan untuk ' || v_food.name, 'approved');

  return v_request_id;
end;
$$;

create or replace function public.transition_food_request(
  p_request_id uuid,
  p_next_status text
)
returns void
language plpgsql
security definer set search_path = public
as $$
declare
  v_user_id uuid := auth.uid();
  v_req record;
  v_profile record;
  v_next_food_status text;
  v_activity_title text;
  v_remaining_portions integer;
  v_has_active_requests boolean;
begin
  if v_user_id is null then
    raise exception 'Autentikasi diperlukan.';
  end if;

  select r.*, f.donor_id, f.name as food_name
  into v_req
  from public.food_requests r
  join public.foods f on f.id = r.food_id
  where r.id = p_request_id
  for update;

  if not found then
    raise exception 'Permintaan tidak ditemukan.';
  end if;

  select role, verification_status, is_active
  into v_profile
  from public.profiles
  where id = v_user_id;

  if not v_profile.is_active then
    raise exception 'Akun Anda sedang dinonaktifkan.';
  end if;

  if p_next_status = 'approved' then
    if (v_req.donor_id <> v_user_id and v_profile.role <> 'Admin') or v_req.status <> 'pending' then
      raise exception 'Hanya donatur atau admin yang dapat menyetujui permintaan pending.';
    end if;
    v_activity_title := 'Request disetujui';

  elsif p_next_status = 'pickup' then
    if v_req.status <> 'approved' then
      raise exception 'Pesanan belum disetujui donatur.';
    end if;
    if v_profile.role = 'Kurir' and v_profile.verification_status <> 'verified' then
      raise exception 'Akun Kurir Anda masih menunggu verifikasi Admin.';
    end if;
    if v_profile.role <> 'Kurir' and v_req.requester_id <> v_user_id and v_profile.role <> 'Admin' then
      raise exception 'Hanya kurir terverifikasi atau penerima yang dapat mengambil pesanan.';
    end if;
    update public.food_requests set courier_id = coalesce(courier_id, v_user_id) where id = p_request_id;
    v_activity_title := 'Sedang dijemput';

  elsif p_next_status = 'delivery' then
    if v_profile.role = 'Kurir' and v_profile.verification_status <> 'verified' then
      raise exception 'Akun Kurir Anda masih menunggu verifikasi Admin.';
    end if;
    if v_req.status <> 'pickup' or (v_req.courier_id <> v_user_id and v_profile.role <> 'Kurir' and v_profile.role <> 'Admin') then
      raise exception 'Status pengantaran hanya dapat diubah oleh kurir.';
    end if;
    v_activity_title := 'Dalam pengantaran';

  elsif p_next_status = 'completed' then
    if v_req.status not in ('approved', 'pickup', 'delivery')
       or (v_req.requester_id <> v_user_id and v_req.donor_id <> v_user_id and v_req.courier_id <> v_user_id and v_profile.role <> 'Admin') then
      raise exception 'Anda tidak memiliki izin menyelesaikan pesanan ini.';
    end if;
    v_activity_title := 'Donasi selesai';

  elsif p_next_status = 'cancelled' then
    if v_req.status not in ('pending', 'approved')
       or (v_req.requester_id <> v_user_id and v_req.donor_id <> v_user_id and v_profile.role <> 'Admin') then
      raise exception 'Permintaan hanya dapat dibatalkan sebelum penjemputan.';
    end if;
    update public.foods
    set portions = portions + v_req.portions_requested
    where id = v_req.food_id;
    v_activity_title := 'Permintaan dibatalkan';

  else
    raise exception 'Status transisi tidak dikenal.';
  end if;

  update public.food_requests
  set status = p_next_status
  where id = p_request_id;

  select portions
  into v_remaining_portions
  from public.foods
  where id = v_req.food_id
  for update;

  select exists (
    select 1
    from public.food_requests
    where food_id = v_req.food_id
      and status not in ('completed', 'cancelled')
  )
  into v_has_active_requests;

  v_next_food_status := case
    when v_remaining_portions > 0 then 'Tersedia'
    when v_has_active_requests then 'Dipesan'
    else 'Selesai'
  end;

  update public.foods
  set status = v_next_food_status
  where id = v_req.food_id;

  insert into public.activities (user_id, food_id, title, detail, status)
  values
    (v_req.requester_id, v_req.food_id, v_activity_title, v_req.food_name, p_next_status),
    (v_req.donor_id, v_req.food_id, v_activity_title, v_req.food_name, p_next_status);
end;
$$;

commit;
