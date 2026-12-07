import { memo } from "react";
import { Pressable, StyleSheet, Text, View } from "react-native";
import { Image } from "expo-image";
import { router } from "expo-router";
import { Clock, MapPin, Package } from "lucide-react-native";
import { Colors } from "@/constants/colors";
import { CategoryIcon } from "@/components/CategoryIcon";
import type { FoodItem } from "@/types";

type Props = {
  item: FoodItem;
  variant?: "rail" | "list";
};

export const FoodCard = memo(function FoodCard({ item, variant = "rail" }: Props) {
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={`${item.name}, ${item.category}, ${item.distanceKm.toFixed(1)} kilometer`}
      accessibilityHint="Buka detail makanan dan opsi rute penjemputan."
      onPress={() => router.push({ pathname: "/food/[id]", params: { id: item.id } })}
      style={({ pressed }) => [
        styles.card,
        variant === "list" && styles.listCard,
        pressed && styles.pressed,
      ]}
    >
      <View style={styles.imageWrap}>
        <Image
          source={{ uri: item.image }}
          style={[styles.image, variant === "list" && styles.listImage]}
          contentFit="cover"
          accessible={false}
        />
        <View style={styles.categoryBadge}>
          <CategoryIcon category={item.category} size={12} color={Colors.text} />
          <Text style={styles.category}>{item.category}</Text>
        </View>
      </View>

      <View style={styles.body}>
        <View style={styles.row}>
          <Text numberOfLines={1} style={styles.donor}>
            {item.donor}
          </Text>
          <View style={styles.distancePill}>
            <MapPin size={11} color={Colors.text} strokeWidth={2.5} />
            <Text style={styles.distance}>{item.distanceKm.toFixed(1)} km</Text>
          </View>
        </View>

        <Text numberOfLines={1} style={styles.name}>
          {item.name}
        </Text>

        <View style={styles.footer}>
          <View style={styles.metaItem}>
            <Package size={13} color={Colors.text} strokeWidth={2.25} />
            <Text style={styles.portions}>{item.portions} porsi</Text>
          </View>
          <View style={styles.metaItem}>
            <Clock size={12} color={Colors.textSecondary} strokeWidth={2.25} />
            <Text numberOfLines={1} style={styles.deadline}>
              {item.pickupDeadline}
            </Text>
          </View>
        </View>
      </View>
    </Pressable>
  );
});

const styles = StyleSheet.create({
  card: {
    width: 236,
    marginRight: 12,
    overflow: "hidden",
    borderRadius: 6,
    backgroundColor: Colors.surface,
    borderWidth: 2,
    borderColor: Colors.border,
  },
  listCard: {
    width: "100%",
    marginRight: 0,
    shadowColor: Colors.text,
    shadowOffset: { width: 3, height: 3 },
    shadowOpacity: 1,
    shadowRadius: 0,
    elevation: 3,
  },
  pressed: { opacity: 0.88, transform: [{ translateY: 1 }] },
  imageWrap: {
    position: "relative",
    borderBottomWidth: 2,
    borderBottomColor: Colors.border,
  },
  image: { width: "100%", height: 128 },
  listImage: { height: 162 },
  categoryBadge: {
    position: "absolute",
    top: 10,
    left: 10,
    flexDirection: "row",
    alignItems: "center",
    gap: 5,
    backgroundColor: Colors.secondary,
    borderWidth: 1.5,
    borderColor: Colors.text,
    paddingHorizontal: 8,
    paddingVertical: 4,
    borderRadius: 4,
  },
  category: {
    color: Colors.text,
    fontSize: 11,
    fontWeight: "800",
  },
  body: { padding: 14 },
  row: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    gap: 8,
  },
  donor: { flex: 1, minWidth: 0, color: Colors.textSecondary, fontSize: 12, fontWeight: "700" },
  distancePill: {
    flexDirection: "row",
    alignItems: "center",
    gap: 3,
    backgroundColor: Colors.softAmber,
    borderWidth: 1,
    borderColor: Colors.text,
    borderRadius: 3,
    paddingHorizontal: 6,
    paddingVertical: 2,
  },
  distance: { color: Colors.text, fontSize: 11, fontWeight: "800" },
  name: { marginTop: 7, color: Colors.text, fontSize: 16, fontWeight: "900" },
  footer: {
    marginTop: 12,
    paddingTop: 10,
    borderTopWidth: 1,
    borderTopColor: "#E2DAC0",
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    gap: 8,
  },
  metaItem: {
    flexDirection: "row",
    alignItems: "center",
    gap: 5,
  },
  portions: { color: Colors.text, fontSize: 12, fontWeight: "800" },
  deadline: {
    maxWidth: 124,
    color: Colors.textSecondary,
    fontSize: 11,
    textAlign: "right",
    fontWeight: "700",
  },
});
