import { create } from "zustand";
import { demoLocation } from "@/data/foods";
import {
  createFoodDonationInBackend,
  deleteFoodDonationInBackend,
  fetchActivitiesFromBackend,
  fetchFoodRequestsFromBackend,
  fetchFoodsFromBackend,
  getSessionProfile,
  requestFoodDonationInBackend,
  signInWithEmail,
  signOutBackend,
  signUpWithEmail,
  transitionFoodRequestInBackend,
} from "@/services/backend";
import { saveLocalData } from "@/services/localCache";
import { realtimeEvents$ } from "@/services/realtime";
import { clearSession, saveSession } from "@/services/secureStorage";
import { isSupabaseConfigured } from "@/services/supabase";
import type {
  ActivityItem,
  Coordinates,
  FoodCategory,
  FoodItem,
  FoodRequestItem,
  FoodRequestStatus,
  SignupRole,
  UserRole,
  VerificationStatus,
} from "@/types";

type CreateDonationInput = {
  name: string;
  category: FoodCategory;
  description: string;
  portions: number;
  imageUri: string;
  locationLabel?: string;
  locationAddress?: string;
  coordinates?: Coordinates;
  availableAt?: string;
  pickupDeadline?: string;
  allergens?: string[];
};

type AppState = {
  role: UserRole;
  verificationStatus: VerificationStatus;
  isActive: boolean;
  isAuthenticated: boolean;
  userId: string | null;
  userEmail: string | null;
  userName: string;
  foods: FoodItem[];
  requests: FoodRequestItem[];
  activities: ActivityItem[];
  currentLocation: Coordinates | null;
  loading: boolean;
  syncing: boolean;
  backendError: string | null;
  backendConnected: boolean;
  setRole: (role: UserRole) => void;
  login: (name: string) => void;
  signIn: (email: string, password: string) => Promise<void>;
  signUp: (
    email: string,
    password: string,
    fullName: string,
    role: SignupRole
  ) => Promise<{ needsConfirmation: boolean }>;
  logout: () => Promise<void>;
  setLocation: (location: Coordinates) => void;
  hydrateFromBackend: () => Promise<void>;
  addFood: (food: FoodItem) => void;
  createDonation: (input: CreateDonationInput) => Promise<void>;
  deleteDonation: (foodId: string) => Promise<void>;
  requestDonation: (foodId: string, foodName: string, portions?: number) => Promise<void>;
  transitionRequest: (requestId: string, nextStatus: FoodRequestStatus) => Promise<void>;
  updateFood: (id: string, updates: Partial<FoodItem>) => void;
  removeFood: (id: string) => void;
  clearError: () => void;
};

export const useAppStore = create<AppState>((set, get) => ({
  role: "Penerima",
  verificationStatus: "verified",
  isActive: true,
  isAuthenticated: false,
  userId: null,
  userEmail: null,
  userName: "Pengguna ZeroWaste",
  foods: [],
  requests: [],
  activities: [],
  currentLocation: null,
  loading: false,
  syncing: false,
  backendError: null,
  backendConnected: isSupabaseConfigured,

  setRole: (role) => {
    // Opsi A: pada mode produksi (Supabase), peran dikunci per akun dan tidak bisa diganti bebas dari client.
    if (isSupabaseConfigured && get().userId) return;
    set({ role });
    void saveSession({ role, userName: get().userName });
  },

  login: (userName) =>
    set((state) => {
      void saveSession({ role: state.role, userName });
      return { isAuthenticated: true, userName };
    }),

  signIn: async (email, password) => {
    set({ loading: true, backendError: null });
    try {
      await signInWithEmail(email, password);
      await get().hydrateFromBackend();
    } catch (err) {
      const message = err instanceof Error ? err.message : "Gagal masuk ke akun.";
      set({ backendError: message });
      throw err;
    } finally {
      set({ loading: false });
    }
  },

  signUp: async (email, password, fullName, role) => {
    set({ loading: true, backendError: null });
    try {
      const data = await signUpWithEmail({ email, password, fullName, role });
      const needsConfirmation = !data.session;
      if (!needsConfirmation) {
        await get().hydrateFromBackend();
      }
      return { needsConfirmation };
    } catch (err) {
      const message = err instanceof Error ? err.message : "Gagal mendaftar akun.";
      set({ backendError: message });
      throw err;
    } finally {
      set({ loading: false });
    }
  },

  logout: async () => {
    void clearSession();
    if (isSupabaseConfigured) {
      await signOutBackend();
    }
    set({
      isAuthenticated: false,
      userId: null,
      userEmail: null,
      userName: "Pengguna ZeroWaste",
      verificationStatus: "verified",
      isActive: true,
      activities: [],
      requests: [],
    });
  },

  setLocation: (currentLocation) => set({ currentLocation }),

  hydrateFromBackend: async () => {
    if (!isSupabaseConfigured) return;
    set({ syncing: true, backendError: null });
    try {
      const coords = get().currentLocation ?? demoLocation;
      const [profile, backendFoods, backendActivities, backendRequests] = await Promise.all([
        getSessionProfile(),
        fetchFoodsFromBackend(coords),
        fetchActivitiesFromBackend(),
        fetchFoodRequestsFromBackend(),
      ]);

      const nextFoods = backendFoods;
      const nextActivities = backendActivities;

      if (profile) {
        set({
          isAuthenticated: true,
          userId: profile.userId,
          userEmail: profile.email,
          userName: profile.userName,
          role: profile.role,
          verificationStatus: profile.verificationStatus,
          isActive: profile.isActive,
          foods: nextFoods,
          activities: nextActivities,
          requests: backendRequests,
        });
      } else {
        set({
          foods: nextFoods,
          activities: nextActivities,
          requests: [],
        });
      }
      void saveLocalData(nextFoods, nextActivities, backendRequests);
    } catch (err) {
      const message =
        err instanceof Error ? err.message : "Gagal memuat data dari server.";
      set({ backendError: message });
    } finally {
      set({ syncing: false });
    }
  },

  addFood: (food) =>
    set((state) => {
      const nextFoods = [food, ...state.foods];
      const nextActivities = [
        {
          id: `activity-${Date.now()}`,
          title: "Donasi dibuat",
          detail: `${food.name} ditambahkan`,
          time: "Baru saja",
          status: "created",
        },
        ...state.activities,
      ] as ActivityItem[];
      void saveLocalData(nextFoods, nextActivities, state.requests);
      return { foods: nextFoods, activities: nextActivities };
    }),

  createDonation: async (input) => {
    const { userId, userName, currentLocation, verificationStatus, isActive } = get();
    if (!isActive) {
      throw new Error("Akun Anda sedang dinonaktifkan.");
    }
    if (verificationStatus !== "verified") {
      throw new Error("Akun Anda masih menunggu verifikasi Admin.");
    }
    const coords = input.coordinates ?? currentLocation ?? demoLocation;

    if (isSupabaseConfigured && userId) {
      set({ loading: true, backendError: null });
      try {
        const created = await createFoodDonationInBackend({
          userId,
          donorName: userName,
          name: input.name,
          category: input.category,
          description: input.description,
          portions: input.portions,
          imageUri: input.imageUri,
          locationLabel: input.locationLabel ?? "Titik Ambil",
          locationAddress: input.locationAddress ?? "Malang, Jawa Timur",
          coordinates: coords,
          availableAt: input.availableAt ?? "Hari ini",
          pickupDeadline: input.pickupDeadline ?? "Hari ini, 18.00",
          allergens: input.allergens ?? [],
        });
        set((state) => {
          const nextFoods = [created, ...state.foods];
          const nextActivities: ActivityItem[] = [
            {
              id: `activity-${Date.now()}`,
              title: "Donasi dibuat",
              detail: `${created.name} ditambahkan`,
              time: "Baru saja",
              status: "created",
            },
            ...state.activities,
          ];
          void saveLocalData(nextFoods, nextActivities, state.requests);
          return { foods: nextFoods, activities: nextActivities };
        });
        return;
      } catch (err) {
        const message =
          err instanceof Error ? err.message : "Gagal menyimpan donasi ke server.";
        set({ backendError: message });
        throw err;
      } finally {
        set({ loading: false });
      }
    }

    const fallbackFood: FoodItem = {
      id: `donasi-${Date.now()}`,
      donorId: userId ?? "local-user",
      name: input.name,
      donor: userName,
      category: input.category,
      description: input.description,
      portions: input.portions,
      image: input.imageUri,
      location: input.locationAddress ?? "Malang, Jawa Timur",
      coordinates: coords,
      availableAt: input.availableAt ?? "Hari ini",
      pickupDeadline: input.pickupDeadline ?? "Hari ini, 18.00",
      allergens: input.allergens ?? [],
      status: "Tersedia",
      distanceKm: 0,
    };
    get().addFood(fallbackFood);
  },

  deleteDonation: async (foodId) => {
    const { userId } = get();
    if (isSupabaseConfigured && userId) {
      set({ loading: true, backendError: null });
      try {
        await deleteFoodDonationInBackend(foodId);
      } catch (err) {
        const message = err instanceof Error ? err.message : "Gagal menghapus donasi.";
        set({ backendError: message });
        throw err;
      } finally {
        set({ loading: false });
      }
    }
    get().removeFood(foodId);
  },

  requestDonation: async (foodId, foodName, portions = 1) => {
    const { userId, verificationStatus, isActive } = get();
    if (!isActive) {
      throw new Error("Akun Anda sedang dinonaktifkan.");
    }
    if (verificationStatus !== "verified") {
      throw new Error("Akun Anda masih menunggu verifikasi Admin.");
    }
    if (!Number.isInteger(portions) || portions < 1) {
      throw new Error("Jumlah porsi permintaan tidak valid.");
    }
    if (isSupabaseConfigured && userId) {
      set({ loading: true, backendError: null });
      try {
        await requestFoodDonationInBackend({ foodId, portions });
        await get().hydrateFromBackend();
      } catch (err) {
        const message =
          err instanceof Error ? err.message : "Gagal mengirim permintaan donasi.";
        set({ backendError: message });
        throw err;
      } finally {
        set({ loading: false });
      }
    } else {
      const food = get().foods.find((item) => item.id === foodId);
      if (!food || food.status !== "Tersedia" || portions > food.portions) {
        throw new Error("Jumlah porsi yang diminta sudah tidak tersedia.");
      }
      const remainingPortions = food.portions - portions;
      set((state) => {
        const remainingStatus: FoodItem["status"] =
          remainingPortions > 0 ? "Tersedia" : "Dipesan";
        const nextFoods = state.foods.map((item) =>
          item.id === foodId
            ? {
                ...item,
                portions: remainingPortions,
                status: remainingStatus,
              }
            : item
        );
        const request: FoodRequestItem = {
          id: `request-${Date.now()}`,
          foodId,
          foodName,
          foodImage: food.image,
          donorId: food.donorId,
          donorName: food.donor,
          pickupLocation: food.location,
          pickupDeadline: food.pickupDeadline,
          coordinates: food.coordinates,
          requesterId: userId ?? "local-user",
          requesterName: state.userName,
          courierId: null,
          portionsRequested: portions,
          notes: null,
          status: "pending",
          createdAt: new Date().toISOString(),
        };
        const nextRequests = [request, ...state.requests];
        const nextActivities: ActivityItem[] = [
          {
            id: `activity-${Date.now()}`,
            title: "Permintaan dikirim",
            detail: `Meminta ${portions} porsi ${foodName}`,
            time: "Baru saja",
            status: "approved",
          },
          ...state.activities,
        ];
        void saveLocalData(nextFoods, nextActivities, nextRequests);
        return {
          foods: nextFoods,
          requests: nextRequests,
          activities: nextActivities,
        };
      });
    }

    realtimeEvents$.next({
      type: "request",
      foodId,
      title: `Request dikirim untuk ${foodName}`,
    });
  },

  transitionRequest: async (requestId, nextStatus) => {
    const { userId, role, verificationStatus, isActive } = get();
    if (!isSupabaseConfigured || !userId) {
      const currentUserId = userId ?? "local-user";
      const request = get().requests.find((item) => item.id === requestId);
      if (!request) throw new Error("Permintaan tidak ditemukan.");
      if (!isActive) throw new Error("Akun Anda sedang dinonaktifkan.");

      const isDonor = request.donorId === currentUserId;
      const isRequester = request.requesterId === currentUserId;
      const isCourier = request.courierId === currentUserId;

      if (
        (nextStatus === "approved" &&
          (request.status !== "pending" || (!isDonor && role !== "Admin"))) ||
        (nextStatus === "pickup" &&
          (request.status !== "approved" ||
            (role === "Kurir" && verificationStatus !== "verified") ||
            (role !== "Kurir" && !isRequester && role !== "Admin"))) ||
        (nextStatus === "delivery" &&
          (request.status !== "pickup" || (!isCourier && role !== "Admin"))) ||
        (nextStatus === "completed" &&
          (!["approved", "pickup", "delivery"].includes(request.status) ||
            (!isRequester && !isDonor && !isCourier && role !== "Admin"))) ||
        (nextStatus === "cancelled" &&
          (!["pending", "approved"].includes(request.status) ||
            (!isRequester && !isDonor && role !== "Admin"))) ||
        nextStatus === "pending"
      ) {
        throw new Error("Perubahan status permintaan ini tidak diizinkan.");
      }

      set((state) => {
        const nextRequests = state.requests.map((item) =>
          item.id === requestId
            ? {
                ...item,
                status: nextStatus,
                courierId:
                  nextStatus === "pickup" ? item.courierId ?? currentUserId : item.courierId,
              }
            : item
        );
        const restoredPortions =
          nextStatus === "cancelled" ? request.portionsRequested : 0;
        const nextFoods = state.foods.map((food) => {
          if (food.id !== request.foodId) return food;
          const remainingPortions = food.portions + restoredPortions;
          const hasActiveRequests = nextRequests.some(
            (item) =>
              item.foodId === food.id &&
              item.status !== "completed" &&
              item.status !== "cancelled"
          );
          const nextFoodStatus: FoodItem["status"] =
            remainingPortions > 0
              ? "Tersedia"
              : hasActiveRequests
                ? "Dipesan"
                : "Selesai";
          return {
            ...food,
            portions: remainingPortions,
            status: nextFoodStatus,
          };
        });
        const activityTitle: Record<FoodRequestStatus, string> = {
          pending: "Permintaan dibuat",
          approved: "Request disetujui",
          pickup: "Sedang dijemput",
          delivery: "Dalam pengantaran",
          completed: "Donasi selesai",
          cancelled: "Permintaan dibatalkan",
        };
        const nextActivities: ActivityItem[] = [
          {
            id: `activity-${Date.now()}`,
            title: activityTitle[nextStatus],
            detail: request.foodName,
            time: "Baru saja",
            status: nextStatus,
          },
          ...state.activities,
        ];
        void saveLocalData(nextFoods, nextActivities, nextRequests);
        return {
          foods: nextFoods,
          requests: nextRequests,
          activities: nextActivities,
        };
      });
      return;
    }
    set({ loading: true, backendError: null });
    try {
      await transitionFoodRequestInBackend(requestId, nextStatus);
      await get().hydrateFromBackend();
    } catch (err) {
      const message =
        err instanceof Error ? err.message : "Gagal memperbarui status permintaan.";
      set({ backendError: message });
      throw err;
    } finally {
      set({ loading: false });
    }
  },

  updateFood: (id, updates) =>
    set((state) => {
      const nextFoods = state.foods.map((food) =>
        food.id === id ? { ...food, ...updates } : food
      );
      void saveLocalData(nextFoods, state.activities, state.requests);
      return { foods: nextFoods };
    }),

  removeFood: (id) =>
    set((state) => {
      const nextFoods = state.foods.filter((food) => food.id !== id);
      void saveLocalData(nextFoods, state.activities, state.requests);
      return { foods: nextFoods };
    }),

  clearError: () => set({ backendError: null }),
}));
