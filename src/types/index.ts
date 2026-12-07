export type SignupRole = "Donatur" | "Penerima" | "Kurir";
export type UserRole = SignupRole | "Admin";
export type VerificationStatus = "pending" | "verified" | "rejected";

export type FoodCategory =
  | "Nasi"
  | "Roti"
  | "Buah"
  | "Sayuran"
  | "Siap Saji"
  | "Snack"
  | "Minuman";

export type FoodStatus = "Tersedia" | "Dipesan" | "Diambil" | "Selesai";

export type FoodRequestStatus =
  | "pending"
  | "approved"
  | "pickup"
  | "delivery"
  | "completed"
  | "cancelled";

export type Coordinates = {
  latitude: number;
  longitude: number;
};

export type FoodItem = {
  id: string;
  donorId?: string;
  name: string;
  donor: string;
  category: FoodCategory;
  description: string;
  portions: number;
  image: string;
  location: string;
  coordinates: Coordinates;
  availableAt: string;
  pickupDeadline: string;
  allergens: string[];
  status: FoodStatus;
  distanceKm: number;
};

export type FoodRequestItem = {
  id: string;
  foodId: string;
  foodName: string;
  foodImage?: string;
  donorId?: string;
  donorName?: string;
  pickupLocation?: string;
  pickupDeadline?: string;
  coordinates?: Coordinates;
  requesterId: string;
  requesterName: string;
  courierId: string | null;
  portionsRequested: number;
  notes: string | null;
  status: FoodRequestStatus;
  createdAt: string;
};

export type ActivityItem = {
  id: string;
  title: string;
  detail: string;
  time: string;
  status: "created" | "approved" | "pickup" | "delivery" | "completed" | "cancelled";
};
