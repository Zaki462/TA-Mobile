import { Platform } from "react-native";
import type { ActivityItem, FoodItem, FoodRequestItem } from "@/types";

const cacheKey = "zerowaste.cached-data";

export async function saveLocalData(
  foods: FoodItem[],
  activities: ActivityItem[],
  requests: FoodRequestItem[]
) {
  const cachedData = JSON.stringify({ foods, activities, requests });
  if (Platform.OS === "web") {
    localStorage.setItem(cacheKey, cachedData);
    return;
  }

  const { Directory, File, Paths } = await import("expo-file-system");
  const directory = new Directory(Paths.document, "zerowaste");
  const cacheFile = new File(directory, "cached-data.json");
  if (!directory.exists) directory.create();
  cacheFile.write(cachedData);
}

export async function readLocalData() {
  if (Platform.OS === "web") {
    const cachedData = localStorage.getItem(cacheKey);
    return cachedData
      ? JSON.parse(cachedData) as {
          foods: FoodItem[];
          activities: ActivityItem[];
          requests?: FoodRequestItem[];
        }
      : null;
  }

  const { Directory, File, Paths } = await import("expo-file-system");
  const directory = new Directory(Paths.document, "zerowaste");
  const cacheFile = new File(directory, "cached-data.json");
  if (!cacheFile.exists) return null;
  return JSON.parse(await cacheFile.text()) as {
    foods: FoodItem[];
    activities: ActivityItem[];
    requests?: FoodRequestItem[];
  };
}
