export type UserRole = "Donatur" | "Penerima" | "Kurir";

export type FoodCategory =
  | "Nasi"
  | "Roti"
  | "Buah"
  | "Sayuran"
  | "Siap Saji"
  | "Snack"
  | "Minuman";

export type FoodStatus = "Tersedia" | "Dipesan" | "Diambil" | "Selesai";

export type Coordinates = {
  latitude: number;
  longitude: number;
};

export type FoodItem = {
  id: string;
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

export type ActivityItem = {
  id: string;
  title: string;
  detail: string;
  time: string;
  status: "created" | "approved" | "pickup" | "delivery" | "completed" | "cancelled";
};
