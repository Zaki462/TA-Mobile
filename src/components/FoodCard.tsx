import { memo } from "react";
import { Pressable, StyleSheet, Text, View } from "react-native";
import { Image } from "expo-image";
import { router } from "expo-router";
import { Colors } from "@/constants/colors";
import type { FoodItem } from "@/types";

type Props = {
  item: FoodItem;
};

export const FoodCard = memo(function FoodCard({ item }: Props) {
  return (
    <Pressable
      onPress={() => router.push({ pathname: "/food/[id]", params: { id: item.id } })}
      style={({ pressed }) => [styles.card, pressed && styles.pressed]}
    >
      <Image source={{ uri: item.image }} style={styles.image} contentFit="cover" />
      <View style={styles.body}>
        <View style={styles.row}>
          <Text style={styles.category}>{item.category}</Text>
          <Text style={styles.distance}>{item.distanceKm.toFixed(1)} km</Text>
        </View>
        <Text numberOfLines={1} style={styles.name}>{item.name}</Text>
        <Text numberOfLines={1} style={styles.donor}>{item.donor}</Text>
        <View style={styles.footer}>
          <Text style={styles.portions}>{item.portions} porsi</Text>
          <Text style={styles.deadline}>Sampai {item.pickupDeadline}</Text>
        </View>
      </View>
    </Pressable>
  );
});

const styles = StyleSheet.create({
  card: {
    width: 228,
    marginRight: 12,
    overflow: "hidden",
    borderRadius: 20,
    backgroundColor: Colors.surface,
    borderWidth: 1,
    borderColor: Colors.border,
  },
  pressed: { opacity: 0.88 },
  image: { width: "100%", height: 128 },
  body: { padding: 14 },
  row: { flexDirection: "row", justifyContent: "space-between", alignItems: "center" },
  category: {
    color: Colors.primary,
    backgroundColor: Colors.lightSage,
    paddingHorizontal: 8,
    paddingVertical: 4,
    borderRadius: 8,
    overflow: "hidden",
    fontSize: 11,
    fontWeight: "700",
  },
  distance: { color: Colors.textSecondary, fontSize: 12 },
  name: { marginTop: 9, color: Colors.text, fontSize: 16, fontWeight: "800" },
  donor: { marginTop: 3, color: Colors.textSecondary, fontSize: 13 },
  footer: { marginTop: 12, flexDirection: "row", justifyContent: "space-between" },
  portions: { color: Colors.text, fontSize: 12, fontWeight: "700" },
  deadline: { maxWidth: 112, color: Colors.warning, fontSize: 11, textAlign: "right" },
});
