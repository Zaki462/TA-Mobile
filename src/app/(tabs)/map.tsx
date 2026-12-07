import { useMemo, useState } from "react";
import {
  Alert,
  Linking,
  Platform,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  View,
} from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { Link, router, useLocalSearchParams } from "expo-router";
import { ChevronRight, LocateFixed, MapPin, Navigation, Package } from "lucide-react-native";
import { Colors } from "@/constants/colors";
import FoodMapCanvas from "@/components/FoodMapCanvas";
import { CategoryIcon } from "@/components/CategoryIcon";
import { EmptyBasketAsset } from "@/components/VisualAssets";
import { useAppStore } from "@/stores/appStore";
import { useLocationTracking } from "@/hooks/useLocationTracking";
import { calculateDistanceHaversine } from "@/utils/distance";

export default function MapScreen() {
  const foods = useAppStore((state) => state.foods);
  const { foodId } = useLocalSearchParams<{ foodId?: string }>();
  const [selection, setSelection] = useState<{
    routeFoodId?: string;
    selectedFoodId: string | null;
  } | null>(null);
  const { location, permissionStatus, loading, error } = useLocationTracking();
  const selectedId =
    selection && selection.routeFoodId === foodId
      ? selection.selectedFoodId
      : foodId ?? null;
  const selectFood = (id: string) =>
    setSelection({ routeFoodId: foodId, selectedFoodId: id });
  const nearbyFoods = useMemo(
    () =>
      foods
        .filter((food) => food.status === "Tersedia")
        .map((food) => ({
          food,
          distanceKm: calculateDistanceHaversine(
            location.latitude,
            location.longitude,
            food.coordinates.latitude,
            food.coordinates.longitude
          ),
        }))
        .sort((a, b) => a.distanceKm - b.distanceKm),
    [foods, location]
  );
  const selected = foods.find((food) => food.id === selectedId);
  const selectedDistance = nearbyFoods.find((item) => item.food.id === selectedId)?.distanceKm;
  const routeUrl: `https://${string}` | null = selected
    ? `https://www.google.com/maps/dir/?api=1&destination=${selected.coordinates.latitude},${selected.coordinates.longitude}&travelmode=walking`
    : null;

  const openRoute = async () => {
    if (!routeUrl) return;
    try {
      await Linking.openURL(routeUrl);
    } catch {
      Alert.alert("Rute tidak terbuka", "Coba buka aplikasi peta di perangkat Anda.");
    }
  };

  const locationLabel = loading
    ? "Memuat lokasi..."
    : permissionStatus === "granted"
      ? "Lokasi perangkat aktif"
      : "Lokasi default Malang";

  return (
    <SafeAreaView style={styles.safe} edges={["top"]}>
      <View style={styles.header}>
        <Text style={styles.kicker}>JALUR / MALANG</Text>
        <View style={styles.titleRow}>
          <Text style={styles.title}>Peta donasi</Text>
          <View style={styles.locationPill}>
            {permissionStatus === "granted" ? (
              <LocateFixed size={13} color={Colors.text} strokeWidth={2.5} />
            ) : (
              <MapPin size={13} color={Colors.text} strokeWidth={2.5} />
            )}
            <Text style={styles.permission}>{locationLabel}</Text>
          </View>
        </View>
        {error && <Text style={styles.error}>{error}</Text>}
      </View>

      {Platform.OS === "web" ? (
        <ScrollView contentContainerStyle={styles.webFallback}>
          <Text style={styles.fallbackTitle}>Titik donasi terdekat</Text>
          <Text style={styles.fallbackText}>
            Peta interaktif penuh berjalan di aplikasi Android dan iOS. Pilih titik di bawah untuk melihat rute.
          </Text>
          {nearbyFoods.length > 0 ? (
            nearbyFoods.map(({ food, distanceKm }) => {
              const isSelected = selectedId === food.id;
              return (
                <Pressable
                  key={food.id}
                  accessibilityRole="button"
                  accessibilityState={{ selected: isSelected }}
                  onPress={() => selectFood(food.id)}
                  style={[styles.mockMarker, isSelected && styles.mockMarkerSelected]}
                >
                  <View style={styles.mockMarkerTop}>
                    <View style={styles.mockMarkerLeft}>
                      <CategoryIcon category={food.category} size={15} color={Colors.text} />
                      <Text numberOfLines={1} style={styles.mockMarkerName}>
                        {food.name}
                      </Text>
                    </View>
                    <View style={styles.mockDistanceBadge}>
                      <MapPin size={11} color={Colors.text} strokeWidth={2.5} />
                      <Text style={styles.mockDistanceText}>{distanceKm.toFixed(1)} km</Text>
                    </View>
                  </View>
                  <Text style={styles.mockMarkerText}>
                    {food.donor} · {food.portions} porsi
                  </Text>
                </Pressable>
              );
            })
          ) : (
            <View style={styles.emptyFallback}>
              <EmptyBasketAsset width={104} height={88} />
              <Text style={styles.fallbackText}>Belum ada donasi tersedia di area ini.</Text>
            </View>
          )}
        </ScrollView>
      ) : (
        <FoodMapCanvas
          center={location}
          markers={nearbyFoods.map(({ food }) => ({
            id: food.id,
            name: food.name,
            portions: food.portions,
            coordinates: food.coordinates,
            selected: food.id === selectedId,
          }))}
          showsUserLocation={permissionStatus === "granted"}
          onSelect={selectFood}
        />
      )}

      {selected && (
        <View style={styles.preview}>
          <View style={styles.previewDetails}>
            <View style={styles.previewCatRow}>
              <CategoryIcon category={selected.category} size={12} color={Colors.text} />
              <Text style={styles.previewCategory}>{selected.category}</Text>
            </View>
            <Text numberOfLines={1} style={styles.previewName}>
              {selected.name}
            </Text>
            <View style={styles.previewMetaRow}>
              <Package size={12} color={Colors.textSecondary} strokeWidth={2.25} />
              <Text style={styles.previewDetail}>
                {selected.portions} porsi ·{" "}
                {selectedDistance === undefined
                  ? selected.distanceKm.toFixed(1)
                  : selectedDistance.toFixed(1)}{" "}
                km
              </Text>
            </View>
          </View>
          <View style={styles.previewActions}>
            <Pressable
              accessibilityRole="button"
              onPress={() =>
                router.push({ pathname: "/food/[id]", params: { id: selected.id } })
              }
              style={styles.detailButton}
            >
              <Text style={styles.detailButtonText}>Detail</Text>
              <ChevronRight size={14} color={Colors.text} strokeWidth={2.5} />
            </Pressable>
            {Platform.OS === "web" && routeUrl ? (
              <Link
                href={routeUrl}
                target="_blank"
                rel="noopener noreferrer"
                asChild
              >
                <Pressable
                  accessibilityRole="link"
                  accessibilityLabel={`Buka rute penjemputan ke ${selected.name}`}
                  style={({ pressed }) => [
                    styles.routeButton,
                    pressed && styles.pressed,
                  ]}
                >
                  <Navigation size={13} color={Colors.text} strokeWidth={2.5} />
                  <Text style={styles.routeButtonText}>Rute</Text>
                </Pressable>
              </Link>
            ) : (
              <Pressable
                accessibilityRole="button"
                accessibilityLabel={`Buka rute penjemputan ke ${selected.name}`}
                onPress={() => void openRoute()}
                style={({ pressed }) => [
                  styles.routeButton,
                  pressed && styles.pressed,
                ]}
              >
                <Navigation size={13} color={Colors.text} strokeWidth={2.5} />
                <Text style={styles.routeButtonText}>Rute</Text>
              </Pressable>
            )}
          </View>
        </View>
      )}
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safe: { flex: 1, backgroundColor: Colors.background },
  header: { paddingHorizontal: 20, paddingTop: 12, paddingBottom: 12 },
  kicker: { color: Colors.textSecondary, fontSize: 10, fontWeight: "900", letterSpacing: 1 },
  titleRow: {
    marginTop: 4,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    gap: 8,
  },
  title: { color: Colors.text, fontSize: 25, fontWeight: "900" },
  locationPill: {
    flexDirection: "row",
    alignItems: "center",
    gap: 5,
    backgroundColor: Colors.surface,
    borderWidth: 1.5,
    borderColor: Colors.text,
    borderRadius: 4,
    paddingHorizontal: 8,
    paddingVertical: 5,
  },
  permission: { color: Colors.text, fontSize: 11, fontWeight: "800" },
  error: { marginTop: 4, color: Colors.error, fontSize: 12, fontWeight: "700" },
  webFallback: {
    flexGrow: 1,
    marginHorizontal: 20,
    marginBottom: 20,
    padding: 18,
    paddingBottom: 132,
    borderRadius: 6,
    borderWidth: 2,
    borderColor: Colors.text,
    backgroundColor: Colors.surface,
  },
  fallbackTitle: { color: Colors.text, fontSize: 18, fontWeight: "900" },
  fallbackText: { marginTop: 6, color: Colors.textSecondary, lineHeight: 20, fontSize: 13 },
  mockMarker: {
    minHeight: 68,
    marginTop: 12,
    borderRadius: 5,
    borderWidth: 2,
    borderColor: Colors.text,
    backgroundColor: Colors.background,
    padding: 12,
    justifyContent: "center",
  },
  mockMarkerSelected: { backgroundColor: Colors.secondary },
  mockMarkerTop: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    gap: 8,
  },
  mockMarkerLeft: { flex: 1, minWidth: 0, flexDirection: "row", alignItems: "center", gap: 6 },
  mockMarkerName: { flex: 1, color: Colors.text, fontWeight: "900", fontSize: 14 },
  mockDistanceBadge: {
    flexDirection: "row",
    alignItems: "center",
    gap: 3,
    backgroundColor: Colors.surface,
    borderWidth: 1,
    borderColor: Colors.text,
    borderRadius: 3,
    paddingHorizontal: 6,
    paddingVertical: 2,
  },
  mockDistanceText: { color: Colors.text, fontSize: 11, fontWeight: "800" },
  mockMarkerText: { marginTop: 4, color: Colors.textSecondary, fontSize: 12, fontWeight: "600" },
  emptyFallback: { marginTop: 20, alignItems: "center", gap: 8 },
  preview: {
    position: "absolute",
    left: 14,
    right: 14,
    bottom: 12,
    minHeight: 104,
    borderRadius: 6,
    borderWidth: 2,
    borderColor: Colors.text,
    backgroundColor: Colors.surface,
    padding: 12,
    flexDirection: "row",
    alignItems: "center",
    gap: 10,
    shadowColor: Colors.text,
    shadowOffset: { width: 4, height: 4 },
    shadowOpacity: 1,
    shadowRadius: 0,
    elevation: 4,
  },
  previewDetails: { flex: 1, minWidth: 0 },
  previewCatRow: {
    alignSelf: "flex-start",
    flexDirection: "row",
    alignItems: "center",
    gap: 4,
    backgroundColor: Colors.softAmber,
    borderWidth: 1,
    borderColor: Colors.text,
    borderRadius: 3,
    paddingHorizontal: 6,
    paddingVertical: 2,
  },
  previewCategory: { color: Colors.text, fontSize: 10, fontWeight: "900" },
  previewName: { marginTop: 6, color: Colors.text, fontSize: 15, fontWeight: "900" },
  previewMetaRow: { marginTop: 4, flexDirection: "row", alignItems: "center", gap: 5 },
  previewDetail: { color: Colors.textSecondary, fontSize: 12, fontWeight: "600" },
  previewActions: { gap: 6 },
  detailButton: {
    minWidth: 82,
    minHeight: 42,
    paddingHorizontal: 10,
    borderRadius: 5,
    borderWidth: 2,
    borderColor: Colors.text,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: 3,
    backgroundColor: Colors.surface,
  },
  detailButtonText: { color: Colors.text, fontSize: 12, fontWeight: "900" },
  routeButton: {
    minWidth: 82,
    minHeight: 42,
    paddingHorizontal: 10,
    borderRadius: 5,
    borderWidth: 2,
    borderColor: Colors.text,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: 5,
    backgroundColor: Colors.secondary,
  },
  routeButtonText: { color: Colors.text, fontSize: 12, fontWeight: "900" },
  pressed: { opacity: 0.84, transform: [{ translateY: 1 }] },
});
