import { Directory, File, Paths } from "expo-file-system";
import type { ActivityItem, FoodItem } from "@/types";

const directory = new Directory(Paths.document, "zerowaste");
const cacheFile = new File(directory, "cached-data.json");

export async function saveLocalData(foods: FoodItem[], activities: ActivityItem[]) {
  if (!directory.exists) directory.create();
  cacheFile.write(JSON.stringify({ foods, activities }));
}

export async function readLocalData() {
  if (!cacheFile.exists) return null;
  return JSON.parse(await cacheFile.text()) as {
    foods: FoodItem[];
    activities: ActivityItem[];
  };
}
