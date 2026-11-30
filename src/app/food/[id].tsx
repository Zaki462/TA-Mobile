import { useMemo, useState } from "react";
import { Pressable, ScrollView, StyleSheet, Text, View } from "react-native";
import { Image } from "expo-image";
import { router, useLocalSearchParams } from "expo-router";
import { SafeAreaView } from "react-native-safe-area-context";
import { Colors } from "@/constants/colors";
import { PrimaryButton } from "@/components/PrimaryButton";
import { useAppStore } from "@/stores/appStore";
import { realtimeEvents$ } from "@/services/realtime";

export default function FoodDetailScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const foods = useAppStore((state) => state.foods);
  const role = useAppStore((state) => state.role);
  const updateFood = useAppStore((state) => state.updateFood);
  const [requested, setRequested] = useState(false);

  const food = useMemo(() => foods.find((item) => item.id === id), [foods, id]);
  if (!food) {
    return (
      <SafeAreaView style={styles.safe}>
        <View style={styles.empty}>
          <Text style={styles.emptyTitle}>Makanan tidak ditemukan</Text>
          <PrimaryButton label="Kembali" onPress={() => router.back()} />
        </View>
      </SafeAreaView>
    );
  }

  const requestFood = () => {
    if (requested) return;
    setRequested(true);
    updateFood(food.id, { status: "Dipesan" });
    realtimeEvents$.next({
      type: "request",
      foodId: food.id,
      title: `Request dikirim untuk ${food.name}`,
    });
  };

  return (
    <SafeAreaView style={styles.safe} edges={["top"]}>
      <ScrollView contentContainerStyle={styles.container}>
        <View style={styles.imageWrap}>
          <Image source={{ uri: food.image }} style={styles.image} contentFit="cover" />
          <Pressable onPress={() => router.back()} style={styles.back}>
            <Text style={styles.backText}>‹</Text>
          </Pressable>
        </View>
        <View style={styles.body}>
          <View style={styles.statusRow}>
            <Text style={styles.category}>{food.category}</Text>
            <Text style={styles.status}>{requested ? "Dipesan" : food.status}</Text>
          </View>
          <Text style={styles.name}>{food.name}</Text>
          <Text style={styles.donor}>oleh {food.donor}</Text>
          <Text style={styles.description}>{food.description}</Text>

          <View style={styles.infoGrid}>
            <View style={styles.infoCard}>
              <Text style={styles.infoLabel}>Porsi</Text>
              <Text style={styles.infoValue}>{food.portions}</Text>
            </View>
            <View style={styles.infoCard}>
              <Text style={styles.infoLabel}>Jarak</Text>
              <Text style={styles.infoValue}>{food.distanceKm} km</Text>
            </View>
          </View>

          <View style={styles.detailRow}>
            <Text style={styles.detailLabel}>Waktu tersedia</Text>
            <Text style={styles.detailValue}>{food.availableAt}</Text>
          </View>
          <View style={styles.detailRow}>
            <Text style={styles.detailLabel}>Batas pengambilan</Text>
            <Text style={styles.detailValue}>{food.pickupDeadline}</Text>
          </View>
          <View style={styles.detailRow}>
            <Text style={styles.detailLabel}>Lokasi</Text>
            <Text style={styles.detailValue}>{food.location}</Text>
          </View>
          <View style={styles.detailRow}>
            <Text style={styles.detailLabel}>Alergen</Text>
            <Text style={styles.detailValue}>
              {food.allergens.length ? food.allergens.join(", ") : "Tidak ada"}
            </Text>
          </View>

          {role === "Penerima" && (
            <PrimaryButton
              label={requested ? "Request Terkirim" : "Request Food"}
              onPress={requestFood}
              style={requested ? styles.requested : undefined}
            />
          )}
        </View>
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safe: { flex: 1, backgroundColor: Colors.background },
  container: { paddingBottom: 32 },
  imageWrap: { height: 280 },
  image: { width: "100%", height: "100%" },
  back: {
    position: "absolute",
    left: 16,
    top: 12,
    width: 44,
    height: 44,
    borderRadius: 22,
    backgroundColor: "rgba(255,255,255,0.92)",
    alignItems: "center",
    justifyContent: "center",
  },
  backText: { color: Colors.text, fontSize: 34, lineHeight: 38 },
  body: { paddingHorizontal: 20, paddingTop: 18 },
  statusRow: { flexDirection: "row", justifyContent: "space-between", alignItems: "center" },
  category: {
    color: Colors.primary,
    backgroundColor: Colors.lightSage,
    borderRadius: 8,
    paddingHorizontal: 9,
    paddingVertical: 5,
    overflow: "hidden",
    fontWeight: "800",
  },
  status: { color: Colors.warning, fontSize: 12, fontWeight: "800" },
  name: { marginTop: 14, color: Colors.text, fontSize: 28, fontWeight: "900" },
  donor: { marginTop: 5, color: Colors.textSecondary, fontSize: 14 },
  description: { marginTop: 14, color: Colors.text, lineHeight: 22 },
  infoGrid: { marginTop: 18, flexDirection: "row", gap: 10 },
  infoCard: {
    flex: 1,
    minHeight: 78,
    borderRadius: 16,
    backgroundColor: Colors.surface,
    borderWidth: 1,
    borderColor: Colors.border,
    alignItems: "center",
    justifyContent: "center",
  },
  infoLabel: { color: Colors.textSecondary, fontSize: 12 },
  infoValue: { marginTop: 5, color: Colors.text, fontSize: 18, fontWeight: "900" },
  detailRow: {
    minHeight: 58,
    marginTop: 10,
    borderBottomWidth: 1,
    borderBottomColor: Colors.border,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
  },
  detailLabel: { color: Colors.textSecondary, fontSize: 13 },
  detailValue: { maxWidth: "58%", color: Colors.text, fontSize: 13, textAlign: "right", fontWeight: "700" },
  requested: { marginTop: 20, backgroundColor: Colors.secondary },
  empty: { flex: 1, padding: 20, alignItems: "center", justifyContent: "center" },
  emptyTitle: { marginBottom: 20, color: Colors.text, fontSize: 18, fontWeight: "800" },
});
