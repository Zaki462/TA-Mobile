import { create } from "zustand";
import { activities, foods } from "@/data/foods";
import type { ActivityItem, Coordinates, FoodItem, UserRole } from "@/types";
import { saveLocalData } from "@/services/localCache";
import { clearSession, saveSession } from "@/services/secureStorage";

type AppState = {
  role: UserRole;
  isAuthenticated: boolean;
  userName: string;
  foods: FoodItem[];
  activities: ActivityItem[];
  currentLocation: Coordinates | null;
  setRole: (role: UserRole) => void;
  login: (name: string) => void;
  logout: () => void;
  setLocation: (location: Coordinates) => void;
  addFood: (food: FoodItem) => void;
  updateFood: (id: string, updates: Partial<FoodItem>) => void;
  removeFood: (id: string) => void;
};

export const useAppStore = create<AppState>((set) => ({
  role: "Penerima",
  isAuthenticated: false,
  userName: "Pengguna ZeroWaste",
  foods,
  activities,
  currentLocation: null,
  setRole: (role) => set({ role }),
  login: (userName) =>
    set((state) => {
      void saveSession({ role: state.role, userName });
      return { isAuthenticated: true, userName };
    }),
  logout: () => {
    void clearSession();
    set({ isAuthenticated: false });
  },
  setLocation: (currentLocation) => set({ currentLocation }),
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
      void saveLocalData(nextFoods, nextActivities);
      return { foods: nextFoods, activities: nextActivities };
    }),
  updateFood: (id, updates) =>
    set((state) => {
      const nextFoods = state.foods.map((food) =>
        food.id === id ? { ...food, ...updates } : food
      );
      void saveLocalData(nextFoods, state.activities);
      return { foods: nextFoods };
    }),
  removeFood: (id) =>
    set((state) => {
      const nextFoods = state.foods.filter((food) => food.id !== id);
      void saveLocalData(nextFoods, state.activities);
      return { foods: nextFoods };
    }),
}));
