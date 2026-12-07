-- ZeroWaste Production Supabase Schema (Normalized 3NF + Option A Strict Role + Admin)
-- Satu project Supabase untuk Mobile App (Donatur, Penerima, Kurir) & Admin Dashboard.
-- Jalankan script ini di Supabase SQL Editor.

create extension if not exists "pgcrypto";

-- ============================================================================
-- 0. Helper Trigger Function untuk updated_at
-- ============================================================================
create or replace function public.set_updated_at()
returns trigger
language plpgsql
as $$
begin
  new.updated_at = now();
  return new;
end;
$$;

-- ============================================================================
-- 1. Profiles (1:1 dengan auth.users, termasuk role Admin & status verifikasi)
-- ============================================================================
create table if not exists public.profiles (
  id uuid primary key references auth.users(id) on delete cascade,
  full_name text not null default 'Pengguna ZeroWaste',
  phone text,
  avatar_url text,
  role text not null default 'Penerima' check (role in ('Donatur', 'Penerima', 'Kurir', 'Admin')),
  verification_status text not null default 'verified' check (verification_status in ('pending', 'verified', 'rejected')),
  is_active boolean not null default true,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index if not exists idx_profiles_role_verification
  on public.profiles(role, verification_status);

drop trigger if exists trg_profiles_updated_at on public.profiles;
create trigger trg_profiles_updated_at
  before update on public.profiles
  for each row execute function public.set_updated_at();

-- Helper: cek apakah pengguna saat ini adalah Admin aktif
create or replace function public.is_admin()
returns boolean
language sql
stable
security definer set search_path = public
as $$
  select exists (
    select 1
    from public.profiles
    where id = auth.uid()
      and role = 'Admin'
      and is_active = true
  );
$$;

-- Proteksi Opsi A: user biasa tidak boleh mengubah role, verification_status, atau is_active miliknya
create or replace function public.protect_profile_role_and_status()
returns trigger
language plpgsql
security definer set search_path = public
as $$
begin
  if auth.uid() is not null and not public.is_admin() then
    if new.role is distinct from old.role
       or new.verification_status is distinct from old.verification_status
       or new.is_active is distinct from old.is_active then
      raise exception 'Perubahan peran atau status verifikasi hanya dapat dilakukan oleh Admin.';
    end if;
  end if;
  return new;
end;
$$;

drop trigger if exists trg_protect_profile_role on public.profiles;
create trigger trg_protect_profile_role
  before update on public.profiles
  for each row execute function public.protect_profile_role_and_status();

alter table public.profiles enable row level security;

drop policy if exists "Profiles dapat dibaca publik terbatas" on public.profiles;
create policy "Profiles dapat dibaca publik terbatas"
  on public.profiles for select
  to anon, authenticated
  using (true);

drop policy if exists "Pengguna dapat membuat profil sendiri" on public.profiles;
create policy "Pengguna dapat membuat profil sendiri"
  on public.profiles for insert
  to authenticated
  with check (
    auth.uid() = id
    and role in ('Donatur', 'Penerima', 'Kurir')
  );

drop policy if exists "Pengguna dapat memperbarui profil sendiri" on public.profiles;
create policy "Pengguna dapat memperbarui profil sendiri"
  on public.profiles for update
  to authenticated
  using (auth.uid() = id or public.is_admin())
  with check (auth.uid() = id or public.is_admin());

-- Trigger otomatis membuat profil saat user baru mendaftar (Admin tidak bisa dibuat dari signup publik)
create or replace function public.handle_new_user()
returns trigger
language plpgsql
security definer set search_path = public
as $$
declare
  v_role text;
  v_verification text;
begin
  v_role := case
    when (new.raw_user_meta_data ->> 'role') in ('Donatur', 'Penerima', 'Kurir')
      then new.raw_user_meta_data ->> 'role'
    else 'Penerima'
  end;

  -- Kurir wajib diverifikasi Admin terlebih dahulu sebelum mengambil pesanan
  v_verification := case
    when v_role = 'Kurir' then 'pending'
    else 'verified'
  end;

  insert into public.profiles (id, full_name, role, verification_status)
  values (
    new.id,
    coalesce(new.raw_user_meta_data ->> 'full_name', split_part(new.email, '@', 1), 'Pengguna ZeroWaste'),
    v_role,
    v_verification
  )
  on conflict (id) do nothing;

  return new;
end;
$$;

drop trigger if exists on_auth_user_created on auth.users;
create trigger on_auth_user_created
  after insert on auth.users
  for each row execute function public.handle_new_user();

-- ============================================================================
-- 2. Lookup Tables (Normalisasi 3NF: Kategori & Alergen)
-- ============================================================================
create table if not exists public.food_categories (
  id smallint generated by default as identity primary key,
  name text not null unique,
  sort_order smallint not null default 0
);

insert into public.food_categories (name, sort_order)
values
  ('Nasi', 1),
  ('Roti', 2),
  ('Buah', 3),
  ('Sayuran', 4),
  ('Siap Saji', 5),
  ('Snack', 6),
  ('Minuman', 7)
on conflict (name) do nothing;

alter table public.food_categories enable row level security;

drop policy if exists "Kategori makanan dapat dibaca semua" on public.food_categories;
create policy "Kategori makanan dapat dibaca semua"
  on public.food_categories for select
  to anon, authenticated
  using (true);

drop policy if exists "Admin dapat mengelola kategori makanan" on public.food_categories;
create policy "Admin dapat mengelola kategori makanan"
  on public.food_categories for all
  to authenticated
  using (public.is_admin())
  with check (public.is_admin());

create table if not exists public.allergens (
  id smallint generated by default as identity primary key,
  name text not null unique
);

insert into public.allergens (name)
values
  ('Kacang'),
  ('Sambal'),
  ('Gluten'),
  ('Susu'),
  ('Telur'),
  ('Seafood'),
  ('Kedelai')
on conflict (name) do nothing;

alter table public.allergens enable row level security;

drop policy if exists "Alergen dapat dibaca semua" on public.allergens;
create policy "Alergen dapat dibaca semua"
  on public.allergens for select
  to anon, authenticated
  using (true);

drop policy if exists "Admin dapat mengelola alergen" on public.allergens;
create policy "Admin dapat mengelola alergen"
  on public.allergens for all
  to authenticated
  using (public.is_admin())
  with check (public.is_admin());

-- ============================================================================
-- 3. Pickup Locations (Normalisasi lokasi penjemputan)
-- ============================================================================
create table if not exists public.pickup_locations (
  id uuid primary key default gen_random_uuid(),
  owner_id uuid not null references public.profiles(id) on delete cascade,
  label text not null,
  address text not null,
  latitude double precision not null check (latitude between -90 and 90),
  longitude double precision not null check (longitude between -180 and 180),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index if not exists idx_pickup_locations_owner on public.pickup_locations(owner_id);

drop trigger if exists trg_pickup_locations_updated_at on public.pickup_locations;
create trigger trg_pickup_locations_updated_at
  before update on public.pickup_locations
  for each row execute function public.set_updated_at();

alter table public.pickup_locations enable row level security;

drop policy if exists "Lokasi penjemputan dapat dibaca semua" on public.pickup_locations;
create policy "Lokasi penjemputan dapat dibaca semua"
  on public.pickup_locations for select
  to anon, authenticated
  using (true);

drop policy if exists "Pemilik atau Admin dapat mengelola lokasi" on public.pickup_locations;
create policy "Pemilik atau Admin dapat mengelola lokasi"
  on public.pickup_locations for all
  to authenticated
  using (auth.uid() = owner_id or public.is_admin())
  with check (auth.uid() = owner_id or public.is_admin());

-- ============================================================================
-- 4. Foods (Tabel inti donasi makanan, bebas transitive dependency)
-- ============================================================================
create table if not exists public.foods (
  id uuid primary key default gen_random_uuid(),
  donor_id uuid not null references public.profiles(id) on delete cascade,
  category_id smallint not null references public.food_categories(id) on delete restrict,
  pickup_location_id uuid not null references public.pickup_locations(id) on delete restrict,
  name text not null,
  description text not null,
  portions integer not null check (portions >= 1),
  image_url text not null,
  available_at text not null default 'Hari ini',
  pickup_deadline text not null default 'Hari ini, 18.00',
  status text not null default 'Tersedia' check (status in ('Tersedia', 'Dipesan', 'Diambil', 'Selesai')),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

comment on column public.foods.portions is
  'Jumlah porsi yang masih tersedia untuk diminta.';

create index if not exists idx_foods_status_created on public.foods(status, created_at desc);
create index if not exists idx_foods_donor on public.foods(donor_id);
create index if not exists idx_foods_category on public.foods(category_id);

drop trigger if exists trg_foods_updated_at on public.foods;
create trigger trg_foods_updated_at
  before update on public.foods
  for each row execute function public.set_updated_at();

alter table public.foods enable row level security;

drop policy if exists "Daftar makanan tersedia dapat dibaca publik" on public.foods;
create policy "Daftar makanan tersedia dapat dibaca publik"
  on public.foods for select
  to anon, authenticated
  using (true);

drop policy if exists "Pengguna terautentikasi dapat membuat donasi" on public.foods;
create policy "Pengguna terautentikasi dapat membuat donasi"
  on public.foods for insert
  to authenticated
  with check (
    auth.uid() = donor_id
    and exists (
      select 1 from public.profiles p
      where p.id = auth.uid()
        and p.verification_status = 'verified'
        and p.is_active = true
        and p.role in ('Donatur', 'Admin')
    )
  );

drop policy if exists "Donatur atau Admin dapat memperbarui donasi" on public.foods;
create policy "Donatur atau Admin dapat memperbarui donasi"
  on public.foods for update
  to authenticated
  using (auth.uid() = donor_id or public.is_admin())
  with check (auth.uid() = donor_id or public.is_admin());

drop policy if exists "Donatur atau Admin dapat menghapus donasi" on public.foods;
create policy "Donatur atau Admin dapat menghapus donasi"
  on public.foods for delete
  to authenticated
  using (auth.uid() = donor_id or public.is_admin());

-- ============================================================================
-- 5. Food Allergens (Junction M:N untuk memenuhi 1NF)
-- ============================================================================
create table if not exists public.food_allergens (
  food_id uuid not null references public.foods(id) on delete cascade,
  allergen_id smallint not null references public.allergens(id) on delete cascade,
  primary key (food_id, allergen_id)
);

create index if not exists idx_food_allergens_allergen on public.food_allergens(allergen_id);

alter table public.food_allergens enable row level security;

drop policy if exists "Alergen makanan dapat dibaca publik" on public.food_allergens;
create policy "Alergen makanan dapat dibaca publik"
  on public.food_allergens for select
  to anon, authenticated
  using (true);

drop policy if exists "Donatur atau Admin dapat mengelola alergen donasinya" on public.food_allergens;
create policy "Donatur atau Admin dapat mengelola alergen donasinya"
  on public.food_allergens for all
  to authenticated
  using (
    public.is_admin()
    or exists (
      select 1 from public.foods f
      where f.id = food_id and f.donor_id = auth.uid()
    )
  )
  with check (
    public.is_admin()
    or exists (
      select 1 from public.foods f
      where f.id = food_id and f.donor_id = auth.uid()
    )
  );

-- ============================================================================
-- 6. Food Requests (Permintaan & Pengiriman Kurir)
-- ============================================================================
create table if not exists public.food_requests (
  id uuid primary key default gen_random_uuid(),
  food_id uuid not null references public.foods(id) on delete cascade,
  requester_id uuid not null references public.profiles(id) on delete cascade,
  courier_id uuid references public.profiles(id) on delete set null,
  portions_requested integer not null default 1 check (portions_requested >= 1),
  notes text,
  status text not null default 'pending' check (status in ('pending', 'approved', 'pickup', 'delivery', 'completed', 'cancelled')),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index if not exists idx_food_requests_food on public.food_requests(food_id);
create index if not exists idx_food_requests_requester on public.food_requests(requester_id, created_at desc);
create index if not exists idx_food_requests_courier on public.food_requests(courier_id, status);

drop trigger if exists trg_food_requests_updated_at on public.food_requests;
create trigger trg_food_requests_updated_at
  before update on public.food_requests
  for each row execute function public.set_updated_at();

alter table public.food_requests enable row level security;

drop policy if exists "Pihak terkait, kurir terverifikasi, dan Admin dapat melihat permintaan" on public.food_requests;
create policy "Pihak terkait, kurir terverifikasi, dan Admin dapat melihat permintaan"
  on public.food_requests for select
  to authenticated
  using (
    public.is_admin()
    or auth.uid() = requester_id
    or auth.uid() = courier_id
    or exists (
      select 1 from public.foods f
      where f.id = food_id and f.donor_id = auth.uid()
    )
    or (
      status = 'approved'
      and courier_id is null
      and exists (
        select 1 from public.profiles p
        where p.id = auth.uid()
          and p.role = 'Kurir'
          and p.verification_status = 'verified'
          and p.is_active = true
      )
    )
  );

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

-- ============================================================================
-- 7. Activities (Audit log aktivitas per pengguna)
-- ============================================================================
create table if not exists public.activities (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references public.profiles(id) on delete cascade,
  food_id uuid references public.foods(id) on delete set null,
  title text not null,
  detail text not null,
  status text not null check (status in ('created', 'approved', 'pickup', 'delivery', 'completed', 'cancelled')),
  created_at timestamptz not null default now()
);

create index if not exists idx_activities_user_created on public.activities(user_id, created_at desc);

alter table public.activities enable row level security;

drop policy if exists "Pengguna membaca aktivitasnya dan Admin membaca semua" on public.activities;
create policy "Pengguna membaca aktivitasnya dan Admin membaca semua"
  on public.activities for select
  to authenticated
  using (auth.uid() = user_id or public.is_admin());

drop policy if exists "Pengguna dapat mencatat aktivitas miliknya" on public.activities;
create policy "Pengguna dapat mencatat aktivitas miliknya"
  on public.activities for insert
  to authenticated
  with check (auth.uid() = user_id or public.is_admin());

-- ============================================================================
-- 8. Admin Tables (Moderasi Laporan & Audit Log Admin)
-- ============================================================================
create table if not exists public.moderation_reports (
  id uuid primary key default gen_random_uuid(),
  reporter_id uuid not null references public.profiles(id) on delete cascade,
  food_id uuid references public.foods(id) on delete set null,
  reason text not null,
  status text not null default 'open' check (status in ('open', 'resolved', 'dismissed')),
  resolution_notes text,
  resolved_by uuid references public.profiles(id) on delete set null,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index if not exists idx_moderation_reports_status
  on public.moderation_reports(status, created_at desc);

drop trigger if exists trg_moderation_reports_updated_at on public.moderation_reports;
create trigger trg_moderation_reports_updated_at
  before update on public.moderation_reports
  for each row execute function public.set_updated_at();

alter table public.moderation_reports enable row level security;

drop policy if exists "Pelapor atau Admin dapat membaca laporan" on public.moderation_reports;
create policy "Pelapor atau Admin dapat membaca laporan"
  on public.moderation_reports for select
  to authenticated
  using (auth.uid() = reporter_id or public.is_admin());

drop policy if exists "Pengguna terautentikasi dapat membuat laporan" on public.moderation_reports;
create policy "Pengguna terautentikasi dapat membuat laporan"
  on public.moderation_reports for insert
  to authenticated
  with check (auth.uid() = reporter_id);

drop policy if exists "Hanya Admin yang dapat memproses laporan" on public.moderation_reports;
create policy "Hanya Admin yang dapat memproses laporan"
  on public.moderation_reports for update
  to authenticated
  using (public.is_admin())
  with check (public.is_admin());

create table if not exists public.admin_audit_logs (
  id uuid primary key default gen_random_uuid(),
  admin_id uuid not null references public.profiles(id) on delete cascade,
  action text not null,
  target_table text not null,
  target_id uuid,
  notes text,
  created_at timestamptz not null default now()
);

create index if not exists idx_admin_audit_logs_created
  on public.admin_audit_logs(created_at desc);

alter table public.admin_audit_logs enable row level security;

drop policy if exists "Hanya Admin yang dapat mengakses audit log" on public.admin_audit_logs;
create policy "Hanya Admin yang dapat mengakses audit log"
  on public.admin_audit_logs for all
  to authenticated
  using (public.is_admin())
  with check (public.is_admin());

-- ============================================================================
-- 9. Atomic Production RPCs & Admin RPCs (SECURITY DEFINER)
-- ============================================================================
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

-- Admin RPC: Verifikasi atau tolak akun pengguna (mis. Kurir)
create or replace function public.admin_verify_user(
  p_user_id uuid,
  p_verification_status text,
  p_is_active boolean default true,
  p_notes text default null
)
returns void
language plpgsql
security definer set search_path = public
as $$
declare
  v_target_role text;
begin
  if not public.is_admin() then
    raise exception 'Akses ditolak: hanya Admin yang diizinkan.';
  end if;

  if p_verification_status not in ('pending', 'verified', 'rejected') then
    raise exception 'Status verifikasi tidak valid.';
  end if;

  select role into v_target_role
  from public.profiles
  where id = p_user_id;

  if not found then
    raise exception 'Pengguna tidak ditemukan.';
  end if;

  if not p_is_active and v_target_role <> 'Kurir' then
    raise exception 'Hanya akun Kurir yang dapat dinonaktifkan.';
  end if;

  update public.profiles
  set verification_status = p_verification_status,
      is_active = p_is_active
  where id = p_user_id;

  insert into public.admin_audit_logs (admin_id, action, target_table, target_id, notes)
  values (auth.uid(), 'verify_user:' || p_verification_status, 'profiles', p_user_id, p_notes);
end;
$$;

-- Admin RPC: Ringkasan metrik untuk Dashboard Admin
create or replace function public.admin_get_dashboard_stats()
returns jsonb
language plpgsql
security definer set search_path = public
as $$
declare
  v_result jsonb;
begin
  if not public.is_admin() then
    raise exception 'Akses ditolak: hanya Admin yang diizinkan.';
  end if;

  select jsonb_build_object(
    'total_users', (select count(*) from public.profiles),
    'pending_couriers', (select count(*) from public.profiles where role = 'Kurir' and verification_status = 'pending'),
    'available_foods', (select count(*) from public.foods where status = 'Tersedia'),
    'completed_donations', (select count(*) from public.foods where status = 'Selesai'),
    'open_reports', (select count(*) from public.moderation_reports where status = 'open')
  ) into v_result;

  return v_result;
end;
$$;

-- ============================================================================
-- 10. Storage Bucket & Policies (food-images)
-- ============================================================================
insert into storage.buckets (id, name, public)
values ('food-images', 'food-images', true)
on conflict (id) do nothing;

drop policy if exists "Gambar makanan dapat diakses publik" on storage.objects;
create policy "Gambar makanan dapat diakses publik"
  on storage.objects for select
  to anon, authenticated
  using (bucket_id = 'food-images');

drop policy if exists "Pengguna terautentikasi dapat mengunggah gambar makanan" on storage.objects;
create policy "Pengguna terautentikasi dapat mengunggah gambar makanan"
  on storage.objects for insert
  to authenticated
  with check (
    bucket_id = 'food-images'
    and (storage.foldername(name))[1] = auth.uid()::text
  );

drop policy if exists "Pemilik atau Admin dapat menghapus gambar makanan" on storage.objects;
create policy "Pemilik atau Admin dapat menghapus gambar makanan"
  on storage.objects for delete
  to authenticated
  using (
    bucket_id = 'food-images'
    and ((storage.foldername(name))[1] = auth.uid()::text or public.is_admin())
  );

-- ============================================================================
-- 11. Aktifkan Supabase Realtime
-- ============================================================================
do $$
begin
  if not exists (
    select 1 from pg_publication_tables
    where pubname = 'supabase_realtime' and schemaname = 'public' and tablename = 'foods'
  ) then
    alter publication supabase_realtime add table public.foods;
  end if;

  if not exists (
    select 1 from pg_publication_tables
    where pubname = 'supabase_realtime' and schemaname = 'public' and tablename = 'food_requests'
  ) then
    alter publication supabase_realtime add table public.food_requests;
  end if;

  if not exists (
    select 1 from pg_publication_tables
    where pubname = 'supabase_realtime' and schemaname = 'public' and tablename = 'activities'
  ) then
    alter publication supabase_realtime add table public.activities;
  end if;
end;
$$;

-- ============================================================================
-- 12. Schema, Table, Sequence, and RPC Grants (wajib untuk PostgREST)
-- ============================================================================
grant usage on schema public to anon, authenticated;

grant select on
  public.profiles,
  public.food_categories,
  public.allergens,
  public.pickup_locations,
  public.foods,
  public.food_allergens
to anon, authenticated;

grant select, insert, update, delete on
  public.profiles,
  public.pickup_locations,
  public.foods,
  public.food_allergens,
  public.food_requests,
  public.activities,
  public.moderation_reports
to authenticated;

grant select, insert on public.admin_audit_logs to authenticated;
grant insert, update, delete on public.food_categories, public.allergens to authenticated;
grant usage, select on all sequences in schema public to anon, authenticated;

grant execute on function
  public.is_admin(),
  public.request_food_donation(uuid, integer, text),
  public.transition_food_request(uuid, text),
  public.admin_verify_user(uuid, text, boolean, text),
  public.admin_get_dashboard_stats()
to authenticated;
