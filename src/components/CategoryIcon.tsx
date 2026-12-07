import {
  Apple,
  Coffee,
  Cookie,
  Croissant,
  LayoutGrid,
  Salad,
  Utensils,
  UtensilsCrossed,
} from "lucide-react-native";
import { Colors } from "@/constants/colors";
import type { FoodCategory } from "@/types";

type Props = {
  category: FoodCategory | "Semua";
  size?: number;
  color?: string;
};

export function CategoryIcon({ category, size = 14, color = Colors.text }: Props) {
  const strokeWidth = 2.25;
  switch (category) {
    case "Nasi":
      return <Utensils size={size} color={color} strokeWidth={strokeWidth} />;
    case "Roti":
      return <Croissant size={size} color={color} strokeWidth={strokeWidth} />;
    case "Buah":
      return <Apple size={size} color={color} strokeWidth={strokeWidth} />;
    case "Sayuran":
      return <Salad size={size} color={color} strokeWidth={strokeWidth} />;
    case "Siap Saji":
      return <UtensilsCrossed size={size} color={color} strokeWidth={strokeWidth} />;
    case "Snack":
      return <Cookie size={size} color={color} strokeWidth={strokeWidth} />;
    case "Minuman":
      return <Coffee size={size} color={color} strokeWidth={strokeWidth} />;
    default:
      return <LayoutGrid size={size} color={color} strokeWidth={strokeWidth} />;
  }
}
