import { useState } from "react";
import { Platform, Pressable, StyleSheet, Text, View } from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import MapView, { Marker, PROVIDER_DEFAULT } from "react-native-maps";
import { router } from "expo-router";
import { Colors } from "@/constants/colors";
import { demoLocation } from "@/data/foods";
import { useAppStore } from "@/stores/appStore";
import { useLocationTracking } from "@/hooks/useLocationTracking";
import { calculateDistanceHaversine } from "@/utils/distance";

export default function MapScreen() {
  const foods = useAppStore((state) => state.foods);
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const { location, permissionStatus, loading, error } = useLocationTracking();

  const sortedFoods = [...foods].sort((a, b) =>
    calculateDistanceHaversine(
      location.latitude,
      location.longitude,
      a.coordinates.latitude,
      a.coordinates.longitude
    ) -
    calculateDistanceHaversine(
      location.latitude,
      location.longitude,
      b.coordinates.latitude,
      b.coordinates.longitude
    )
  );

  const selected = foods.find((food) => food.id === selectedId);

  return (
    <SafeAreaView style={styles.safe} edges={["top"]}>
      <View style={styles.header}>
        <Text style={styles.title}>Peta Makanan</Text>
        <Text style={styles.permission}>
          {loading
            ? "Memuat lokasi..."
            : permissionStatus === "granted"
              ? "Lokasi perangkat aktif"
              : "Menggunakan lokasi demo"}
        </Text>
        {error && <Text style={styles.permission}>{error}</Text>}
      </View>
      {Platform.OS === "web" ? (
        <View style={styles.webFallback}>
          <Text style={styles.fallbackTitle}>Peta demo Malang</Text>
          <Text style={styles.fallbackText}>
            Peta interaktif native memerlukan Android atau iOS.
          </Text>
          {sortedFoods.map((food) => (
            <Pressable
              key={food.id}
              onPress={() => setSelectedId(food.id)}
              style={styles.mockMarker}
            >
              <Text style={styles.mockMarkerText}>{food.category} · {food.name}</Text>
            </Pressable>
          ))}
        </View>
      ) : (
        <MapView
          style={styles.map}
          provider={PROVIDER_DEFAULT}
          initialRegion={{
            ...demoLocation,
            latitudeDelta: 0.08,
            longitudeDelta: 0.08,
          }}
          showsUserLocation
        >
          {sortedFoods.map((food) => (
            <Marker
              key={food.id}
              coordinate={food.coordinates}
              title={food.name}
              description={`${food.portions} porsi · ${food.distanceKm} km`}
              pinColor={food.category === "Roti" ? Colors.amber : Colors.primary}
              onPress={() => setSelectedId(food.id)}
            />
          ))}
        </MapView>
      )}
      {selected && (
        <View style={styles.preview}>
          <View style={{ flex: 1 }}>
            <Text style={styles.previewCategory}>{selected.category}</Text>
            <Text style={styles.previewName}>{selected.name}</Text>
            <Text style={styles.previewDetail}>
              {selected.portions} porsi · {selected.distanceKm} km
            </Text>
          </View>
          <Pressable
            onPress={() =>
              router.push({ pathname: "/food/[id]", params: { id: selected.id } })
            }
            style={styles.previewButton}
          >
            <Text style={styles.previewButtonText}>Detail</Text>
          </Pressable>
        </View>
      )}
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safe: { flex: 1, backgroundColor: Colors.background },
  header: { paddingHorizontal: 20, paddingTop: 12, paddingBottom: 10 },
  title: { color: Colors.text, fontSize: 25, fontWeight: "900" },
  permission: { marginTop: 4, color: Colors.textSecondary, fontSize: 12 },
  map: { flex: 1 },
  webFallback: {
    flex: 1,
    margin: 20,
    borderRadius: 20,
    backgroundColor: Colors.lightSage,
    padding: 20,
  },
  fallbackTitle: { color: Colors.text, fontSize: 18, fontWeight: "800" },
  fallbackText: { marginTop: 6, color: Colors.textSecondary },
  mockMarker: {
    marginTop: 10,
    minHeight: 48,
    borderRadius: 12,
    backgroundColor: Colors.surface,
    paddingHorizontal: 12,
    justifyContent: "center",
  },
  mockMarkerText: { color: Colors.text, fontWeight: "700" },
  preview: {
    position: "absolute",
    left: 16,
    right: 16,
    bottom: 16,
    minHeight: 92,
    borderRadius: 18,
    backgroundColor: Colors.surface,
    borderWidth: 1,
    borderColor: Colors.border,
    padding: 14,
    flexDirection: "row",
    alignItems: "center",
  },
  previewCategory: { color: Colors.primary, fontSize: 11, fontWeight: "800" },
  previewName: { marginTop: 4, color: Colors.text, fontSize: 16, fontWeight: "800" },
  previewDetail: { marginTop: 4, color: Colors.textSecondary, fontSize: 12 },
  previewButton: {
    width: 72,
    height: 42,
    borderRadius: 12,
    backgroundColor: Colors.primary,
    alignItems: "center",
    justifyContent: "center",
  },
  previewButtonText: { color: Colors.surface, fontWeight: "800" },
});
