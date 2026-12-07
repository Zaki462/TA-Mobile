import { demoLocation } from "@/data/foods";
import { supabase } from "@/services/supabase";
import { calculateDistanceHaversine } from "@/utils/distance";
import type {
  ActivityItem,
  Coordinates,
  FoodCategory,
  FoodItem,
  FoodRequestItem,
  FoodRequestStatus,
  FoodStatus,
  SignupRole,
  UserRole,
  VerificationStatus,
} from "@/types";

type JoinedFoodRow = {
  id: string;
  donor_id: string;
  name: string;
  description: string;
  portions: number;
  image_url: string;
  available_at: string;
  pickup_deadline: string;
  status: FoodStatus;
  created_at: string;
  donor: { full_name: string } | { full_name: string }[] | null;
  category: { name: FoodCategory } | { name: FoodCategory }[] | null;
  pickup_location:
    | { label: string; address: string; latitude: number; longitude: number }
    | { label: string; address: string; latitude: number; longitude: number }[]
    | null;
  food_allergens:
    | { allergen: { name: string } | { name: string }[] | null }[]
    | null;
};

type JoinedRequestRow = {
  id: string;
  food_id: string;
  requester_id: string;
  courier_id: string | null;
  portions_requested: number;
  notes: string | null;
  status: FoodRequestStatus;
  created_at: string;
  food:
    | {
        name: string;
        donor_id: string;
        image_url: string;
        pickup_deadline: string;
        donor: { full_name: string } | { full_name: string }[] | null;
        pickup_location:
          | { label: string; address: string; latitude: number; longitude: number }
          | { label: string; address: string; latitude: number; longitude: number }[]
          | null;
      }
    | {
        name: string;
        donor_id: string;
        image_url: string;
        pickup_deadline: string;
        donor: { full_name: string } | { full_name: string }[] | null;
        pickup_location:
          | { label: string; address: string; latitude: number; longitude: number }
          | { label: string; address: string; latitude: number; longitude: number }[]
          | null;
      }[]
    | null;
  requester: { full_name: string } | { full_name: string }[] | null;
};

type ActivityRow = {
  id: string;
  user_id: string;
  food_id: string | null;
  title: string;
  detail: string;
  status: ActivityItem["status"];
  created_at: string;
};

function firstOf<T>(value: T | T[] | null | undefined): T | null {
  if (!value) return null;
  return Array.isArray(value) ? (value[0] ?? null) : value;
}

function formatRelativeTime(isoDate: string): string {
  const date = new Date(isoDate);
  if (Number.isNaN(date.getTime())) return "Baru saja";
  const diffMs = Date.now() - date.getTime();
  const diffMins = Math.floor(diffMs / 60000);
  if (diffMins < 1) return "Baru saja";
  if (diffMins < 60) return `${diffMins} mnt lalu`;
  const hours = date.getHours().toString().padStart(2, "0");
  const mins = date.getMinutes().toString().padStart(2, "0");
  const today = new Date();
  const isToday = date.toDateString() === today.toDateString();
  return isToday
    ? `Hari ini, ${hours}.${mins}`
    : `${date.getDate()}/${date.getMonth() + 1}, ${hours}.${mins}`;
}

function mapJoinedFoodRow(row: JoinedFoodRow, userCoords: Coordinates): FoodItem {
  const donor = firstOf(row.donor);
  const category = firstOf(row.category);
  const pickup = firstOf(row.pickup_location);
  const lat = pickup?.latitude ?? demoLocation.latitude;
  const lng = pickup?.longitude ?? demoLocation.longitude;

  const allergens = (row.food_allergens ?? [])
    .map((entry) => firstOf(entry.allergen)?.name)
    .filter((name): name is string => Boolean(name));

  return {
    id: row.id,
    donorId: row.donor_id,
    name: row.name,
    donor: donor?.full_name ?? "Donatur ZeroWaste",
    category: category?.name ?? "Nasi",
    description: row.description,
    portions: row.portions,
    image: row.image_url,
    location: pickup ? `${pickup.label}, ${pickup.address}` : "Malang, Jawa Timur",
    coordinates: { latitude: lat, longitude: lng },
    availableAt: row.available_at,
    pickupDeadline: row.pickup_deadline,
    allergens,
    status: row.status,
    distanceKm: calculateDistanceHaversine(
      userCoords.latitude,
      userCoords.longitude,
      lat,
      lng
    ),
  };
}

function mapActivityRow(row: ActivityRow): ActivityItem {
  return {
    id: row.id,
    title: row.title,
    detail: row.detail,
    time: formatRelativeTime(row.created_at),
    status: row.status,
  };
}

function mapRequestRow(row: JoinedRequestRow): FoodRequestItem {
  const food = firstOf(row.food);
  const donor = firstOf(food?.donor);
  const pickup = firstOf(food?.pickup_location);
  const requester = firstOf(row.requester);
  return {
    id: row.id,
    foodId: row.food_id,
    foodName: food?.name ?? "Donasi",
    foodImage: food?.image_url,
    donorId: food?.donor_id,
    donorName: donor?.full_name ?? "Donatur ZeroWaste",
    pickupLocation: pickup
      ? `${pickup.label}, ${pickup.address}`
      : "Malang, Jawa Timur",
    pickupDeadline: food?.pickup_deadline,
    coordinates:
      pickup?.latitude != null && pickup?.longitude != null
        ? { latitude: pickup.latitude, longitude: pickup.longitude }
        : undefined,
    requesterId: row.requester_id,
    requesterName: requester?.full_name ?? "Penerima",
    courierId: row.courier_id,
    portionsRequested: row.portions_requested,
    notes: row.notes,
    status: row.status,
    createdAt: formatRelativeTime(row.created_at),
  };
}

export async function signInWithEmail(email: string, password: string) {
  if (!supabase) throw new Error("Supabase belum dikonfigurasi.");
  const { data, error } = await supabase.auth.signInWithPassword({ email, password });
  if (error) throw error;
  return data;
}

export async function signUpWithEmail(params: {
  email: string;
  password: string;
  fullName: string;
  role: SignupRole;
}) {
  if (!supabase) throw new Error("Supabase belum dikonfigurasi.");
  const { data, error } = await supabase.auth.signUp({
    email: params.email,
    password: params.password,
    options: {
      data: {
        full_name: params.fullName,
        role: params.role,
      },
    },
  });
  if (error) throw error;
  return data;
}

export async function signOutBackend() {
  if (!supabase) return;
  await supabase.auth.signOut();
}

export async function getSessionProfile(): Promise<{
  userId: string;
  email: string;
  userName: string;
  role: UserRole;
  verificationStatus: VerificationStatus;
  isActive: boolean;
} | null> {
  if (!supabase) return null;
  const { data: sessionData } = await supabase.auth.getSession();
  const user = sessionData.session?.user;
  if (!user) return null;

  const { data: profile } = await supabase
    .from("profiles")
    .select("full_name, role, verification_status, is_active")
    .eq("id", user.id)
    .maybeSingle();

  const roleValue = profile?.role as UserRole | undefined;
  const validRole: UserRole =
    roleValue === "Donatur" ||
    roleValue === "Penerima" ||
    roleValue === "Kurir" ||
    roleValue === "Admin"
      ? roleValue
      : "Penerima";

  const verificationValue = profile?.verification_status as VerificationStatus | undefined;
  const validVerification: VerificationStatus =
    verificationValue === "pending" ||
    verificationValue === "verified" ||
    verificationValue === "rejected"
      ? verificationValue
      : validRole === "Kurir"
        ? "pending"
        : "verified";

  return {
    userId: user.id,
    email: user.email ?? "",
    userName: profile?.full_name ?? user.email?.split("@")[0] ?? "Pengguna ZeroWaste",
    role: validRole,
    verificationStatus: validVerification,
    isActive: profile?.is_active ?? true,
  };
}

export async function updateProfileInBackend(
  userId: string,
  updates: { fullName?: string; phone?: string }
) {
  if (!supabase) return;
  const payload: Record<string, string> = {};
  if (updates.fullName !== undefined) payload.full_name = updates.fullName;
  if (updates.phone !== undefined) payload.phone = updates.phone;

  const { error } = await supabase.from("profiles").update(payload).eq("id", userId);
  if (error) throw error;
}

export async function submitModerationReportInBackend(foodId: string, reason: string) {
  if (!supabase) throw new Error("Supabase belum dikonfigurasi.");
  const { data: sessionData } = await supabase.auth.getSession();
  const userId = sessionData.session?.user.id;
  if (!userId) throw new Error("Anda harus masuk untuk mengirim laporan.");

  const { error } = await supabase.from("moderation_reports").insert({
    reporter_id: userId,
    food_id: foodId,
    reason,
  });
  if (error) throw error;
}

export async function fetchFoodsFromBackend(
  userCoords: Coordinates = demoLocation
): Promise<FoodItem[]> {
  if (!supabase) return [];
  const { data, error } = await supabase
    .from("foods")
    .select(
      `
      id,
      donor_id,
      name,
      description,
      portions,
      image_url,
      available_at,
      pickup_deadline,
      status,
      created_at,
      donor:profiles!donor_id(full_name),
      category:food_categories!category_id(name),
      pickup_location:pickup_locations!pickup_location_id(label, address, latitude, longitude),
      food_allergens(allergen:allergens(name))
    `
    )
    .order("created_at", { ascending: false });

  if (error) throw error;
  return ((data as unknown as JoinedFoodRow[]) ?? []).map((row) =>
    mapJoinedFoodRow(row, userCoords)
  );
}

export async function fetchActivitiesFromBackend(): Promise<ActivityItem[]> {
  if (!supabase) return [];
  const { data: sessionData } = await supabase.auth.getSession();
  if (!sessionData.session?.user) return [];

  const { data, error } = await supabase
    .from("activities")
    .select("*")
    .order("created_at", { ascending: false })
    .limit(40);
  if (error) throw error;
  return ((data as ActivityRow[]) ?? []).map(mapActivityRow);
}

export async function fetchFoodRequestsFromBackend(): Promise<FoodRequestItem[]> {
  if (!supabase) return [];
  const { data: sessionData } = await supabase.auth.getSession();
  if (!sessionData.session?.user) return [];

  const { data, error } = await supabase
    .from("food_requests")
    .select(
      `
      id,
      food_id,
      requester_id,
      courier_id,
      portions_requested,
      notes,
      status,
      created_at,
      food:foods!food_id(
        name,
        donor_id,
        image_url,
        pickup_deadline,
        donor:profiles!donor_id(full_name),
        pickup_location:pickup_locations!pickup_location_id(label, address, latitude, longitude)
      ),
      requester:profiles!requester_id(full_name)
    `
    )
    .order("created_at", { ascending: false });

  if (error) throw error;
  return ((data as unknown as JoinedRequestRow[]) ?? []).map(mapRequestRow);
}

export async function uploadFoodImage(uri: string, userId: string): Promise<string> {
  if (!supabase) return uri;
  if (uri.startsWith("http://") || uri.startsWith("https://")) return uri;

  const response = await fetch(uri);
  const arrayBuffer = await response.arrayBuffer();
  const extMatch = uri.split(".").pop()?.split("?")[0]?.toLowerCase();
  const ext = extMatch && ["jpg", "jpeg", "png", "webp"].includes(extMatch) ? extMatch : "jpg";
  const filePath = `${userId}/${Date.now()}.${ext}`;

  const { error: uploadError } = await supabase.storage
    .from("food-images")
    .upload(filePath, arrayBuffer, {
      contentType: `image/${ext === "jpg" ? "jpeg" : ext}`,
      upsert: false,
    });
  if (uploadError) throw uploadError;

  const { data } = supabase.storage.from("food-images").getPublicUrl(filePath);
  return data.publicUrl;
}

export async function createFoodDonationInBackend(params: {
  userId: string;
  donorName: string;
  name: string;
  category: FoodCategory;
  description: string;
  portions: number;
  imageUri: string;
  locationLabel: string;
  locationAddress: string;
  coordinates: Coordinates;
  availableAt: string;
  pickupDeadline: string;
  allergens: string[];
}): Promise<FoodItem> {
  if (!supabase) throw new Error("Supabase belum dikonfigurasi.");

  // 1. Resolve normalized category_id
  const { data: catRow, error: catError } = await supabase
    .from("food_categories")
    .select("id")
    .eq("name", params.category)
    .single();
  if (catError || !catRow) throw new Error(`Kategori ${params.category} tidak ditemukan.`);

  // 2. Create normalized pickup_location
  const { data: locRow, error: locError } = await supabase
    .from("pickup_locations")
    .insert({
      owner_id: params.userId,
      label: params.locationLabel,
      address: params.locationAddress,
      latitude: params.coordinates.latitude,
      longitude: params.coordinates.longitude,
    })
    .select("id")
    .single();
  if (locError || !locRow) throw locError ?? new Error("Gagal menyimpan lokasi pengambilan.");

  // 3. Upload image to Supabase Storage
  const imageUrl = await uploadFoodImage(params.imageUri, params.userId);

  // 4. Insert food row
  const { data: foodRow, error: foodError } = await supabase
    .from("foods")
    .insert({
      donor_id: params.userId,
      category_id: catRow.id,
      pickup_location_id: locRow.id,
      name: params.name,
      description: params.description,
      portions: params.portions,
      image_url: imageUrl,
      available_at: params.availableAt,
      pickup_deadline: params.pickupDeadline,
      status: "Tersedia",
    })
    .select("id")
    .single();
  if (foodError || !foodRow) throw foodError ?? new Error("Gagal menyimpan donasi.");

  // 5. Link normalized allergens in junction table
  if (params.allergens.length > 0) {
    const { data: allergenRows } = await supabase
      .from("allergens")
      .select("id, name")
      .in("name", params.allergens);
    if (allergenRows && allergenRows.length > 0) {
      await supabase.from("food_allergens").insert(
        allergenRows.map((a) => ({
          food_id: foodRow.id,
          allergen_id: a.id,
        }))
      );
    }
  }

  // 6. Record activity
  await supabase.from("activities").insert({
    user_id: params.userId,
    food_id: foodRow.id,
    title: "Donasi dibuat",
    detail: `${params.name} ditambahkan`,
    status: "created",
  });

  return {
    id: foodRow.id,
    donorId: params.userId,
    name: params.name,
    donor: params.donorName,
    category: params.category,
    description: params.description,
    portions: params.portions,
    image: imageUrl,
    location: `${params.locationLabel}, ${params.locationAddress}`,
    coordinates: params.coordinates,
    availableAt: params.availableAt,
    pickupDeadline: params.pickupDeadline,
    allergens: params.allergens,
    status: "Tersedia",
    distanceKm: 0,
  };
}

export async function deleteFoodDonationInBackend(foodId: string) {
  if (!supabase) throw new Error("Supabase belum dikonfigurasi.");
  const { error } = await supabase.from("foods").delete().eq("id", foodId);
  if (error) throw error;
}

export async function requestFoodDonationInBackend(params: {
  foodId: string;
  portions?: number;
  notes?: string;
}): Promise<string> {
  if (!supabase) throw new Error("Supabase belum dikonfigurasi.");
  const { data, error } = await supabase.rpc("request_food_donation", {
    p_food_id: params.foodId,
    p_portions: params.portions ?? 1,
    p_notes: params.notes ?? null,
  });
  if (error) throw error;
  return data as string;
}

export async function transitionFoodRequestInBackend(
  requestId: string,
  nextStatus: FoodRequestStatus
) {
  if (!supabase) throw new Error("Supabase belum dikonfigurasi.");
  const { error } = await supabase.rpc("transition_food_request", {
    p_request_id: requestId,
    p_next_status: nextStatus,
  });
  if (error) throw error;
}

export function subscribeToBackendChanges(onChange: () => void): () => void {
  if (!supabase) return () => {};

  const channel = supabase
    .channel("zerowaste-realtime")
    .on("postgres_changes", { event: "*", schema: "public", table: "foods" }, () => onChange())
    .on(
      "postgres_changes",
      { event: "*", schema: "public", table: "food_requests" },
      () => onChange()
    )
    .on(
      "postgres_changes",
      { event: "*", schema: "public", table: "activities" },
      () => onChange()
    )
    .subscribe();

  return () => {
    void supabase?.removeChannel(channel);
  };
}

// ============================================================================
// Admin Services (khusus web /admin, dilindungi RLS & is_admin() di server)
// ============================================================================

export type AdminDashboardStats = {
  totalUsers: number;
  pendingCouriers: number;
  availableFoods: number;
  completedDonations: number;
  openReports: number;
};

export type AdminProfileRow = {
  id: string;
  fullName: string;
  phone: string | null;
  role: UserRole;
  verificationStatus: VerificationStatus;
  isActive: boolean;
  createdAt: string;
};

export type AdminReportRow = {
  id: string;
  foodId: string | null;
  foodName: string;
  reporterName: string;
  reason: string;
  status: "open" | "resolved" | "dismissed";
  resolutionNotes: string | null;
  createdAt: string;
};

export type AdminAuditLogRow = {
  id: string;
  adminName: string;
  action: string;
  targetTable: string;
  targetId: string | null;
  notes: string | null;
  createdAt: string;
};

export async function fetchAdminDashboardStats(): Promise<AdminDashboardStats> {
  if (!supabase) throw new Error("Supabase belum dikonfigurasi.");
  const { data, error } = await supabase.rpc("admin_get_dashboard_stats");
  if (error) throw error;
  const raw = (data ?? {}) as Record<string, number>;
  return {
    totalUsers: raw.total_users ?? 0,
    pendingCouriers: raw.pending_couriers ?? 0,
    availableFoods: raw.available_foods ?? 0,
    completedDonations: raw.completed_donations ?? 0,
    openReports: raw.open_reports ?? 0,
  };
}

export async function fetchAdminProfiles(): Promise<AdminProfileRow[]> {
  if (!supabase) throw new Error("Supabase belum dikonfigurasi.");
  const { data, error } = await supabase
    .from("profiles")
    .select("id, full_name, phone, role, verification_status, is_active, created_at")
    .order("created_at", { ascending: false });
  if (error) throw error;
  return (data ?? []).map((row) => ({
    id: row.id as string,
    fullName: (row.full_name as string) ?? "Pengguna ZeroWaste",
    phone: (row.phone as string | null) ?? null,
    role: row.role as UserRole,
    verificationStatus: row.verification_status as VerificationStatus,
    isActive: Boolean(row.is_active),
    createdAt: formatRelativeTime(row.created_at as string),
  }));
}

export async function adminVerifyUser(params: {
  userId: string;
  verificationStatus: VerificationStatus;
  isActive: boolean;
  notes?: string;
}) {
  if (!supabase) throw new Error("Supabase belum dikonfigurasi.");
  const { error } = await supabase.rpc("admin_verify_user", {
    p_user_id: params.userId,
    p_verification_status: params.verificationStatus,
    p_is_active: params.isActive,
    p_notes: params.notes ?? null,
  });
  if (error) throw error;
}

export async function fetchAdminModerationReports(): Promise<AdminReportRow[]> {
  if (!supabase) throw new Error("Supabase belum dikonfigurasi.");
  const { data, error } = await supabase
    .from("moderation_reports")
    .select(
      `
      id,
      food_id,
      reason,
      status,
      resolution_notes,
      created_at,
      reporter:profiles!reporter_id(full_name),
      food:foods!food_id(name)
    `
    )
    .order("created_at", { ascending: false });
  if (error) throw error;

  type RawReport = {
    id: string;
    food_id: string | null;
    reason: string;
    status: "open" | "resolved" | "dismissed";
    resolution_notes: string | null;
    created_at: string;
    reporter: { full_name: string } | { full_name: string }[] | null;
    food: { name: string } | { name: string }[] | null;
  };

  return ((data as unknown as RawReport[]) ?? []).map((row) => ({
    id: row.id,
    foodId: row.food_id,
    foodName: firstOf(row.food)?.name ?? "Donasi terhapus",
    reporterName: firstOf(row.reporter)?.full_name ?? "Pengguna",
    reason: row.reason,
    status: row.status,
    resolutionNotes: row.resolution_notes,
    createdAt: formatRelativeTime(row.created_at),
  }));
}

export async function adminResolveReport(params: {
  reportId: string;
  status: "resolved" | "dismissed";
  notes?: string;
  deleteFood?: boolean;
  foodId?: string | null;
}) {
  if (!supabase) throw new Error("Supabase belum dikonfigurasi.");
  const { data: sessionData } = await supabase.auth.getSession();
  const adminId = sessionData.session?.user.id;
  if (!adminId) throw new Error("Autentikasi Admin diperlukan.");

  if (params.deleteFood && params.foodId) {
    const { error: deleteError } = await supabase
      .from("foods")
      .delete()
      .eq("id", params.foodId);
    if (deleteError) throw deleteError;
  }

  const { error } = await supabase
    .from("moderation_reports")
    .update({
      status: params.status,
      resolution_notes: params.notes ?? null,
      resolved_by: adminId,
    })
    .eq("id", params.reportId);
  if (error) throw error;

  await supabase.from("admin_audit_logs").insert({
    admin_id: adminId,
    action: params.deleteFood ? "report:resolved_and_deleted_food" : `report:${params.status}`,
    target_table: "moderation_reports",
    target_id: params.reportId,
    notes: params.notes ?? null,
  });
}

export async function fetchAdminAuditLogs(): Promise<AdminAuditLogRow[]> {
  if (!supabase) throw new Error("Supabase belum dikonfigurasi.");
  const { data, error } = await supabase
    .from("admin_audit_logs")
    .select(
      `
      id,
      action,
      target_table,
      target_id,
      notes,
      created_at,
      admin:profiles!admin_id(full_name)
    `
    )
    .order("created_at", { ascending: false })
    .limit(30);
  if (error) throw error;

  type RawAudit = {
    id: string;
    action: string;
    target_table: string;
    target_id: string | null;
    notes: string | null;
    created_at: string;
    admin: { full_name: string } | { full_name: string }[] | null;
  };

  return ((data as unknown as RawAudit[]) ?? []).map((row) => ({
    id: row.id,
    adminName: firstOf(row.admin)?.full_name ?? "Admin",
    action: row.action,
    targetTable: row.target_table,
    targetId: row.target_id,
    notes: row.notes,
    createdAt: formatRelativeTime(row.created_at),
  }));
}
