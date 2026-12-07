import { FlatList, Pressable, RefreshControl, ScrollView, StyleSheet, Text, View } from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { router } from "expo-router";
import {
  ArrowUpRight,
  CheckCircle2,
  ChevronRight,
  MapPin,
  Navigation,
  Package,
  ShieldCheck,
} from "lucide-react-native";
import { Colors } from "@/constants/colors";
import { CourierDashboard } from "@/components/CourierDashboard";
import { DonorDashboard } from "@/components/DonorDashboard";
import { FoodCard } from "@/components/FoodCard";
import { EmptyBasketAsset } from "@/components/VisualAssets";
import { useAppStore } from "@/stores/appStore";
import type { FoodRequestStatus } from "@/types";

const requestStatusLabel: Record<FoodRequestStatus, string> = {
  pending: "Menunggu Donatur",
  approved: "Disetujui · Menunggu Kurir",
  pickup: "Sedang Dijemput",
  delivery: "Dalam Pengantaran",
  completed: "Selesai",
  cancelled: "Dibatalkan",
};

export default function HomeScreen() {
  const foods = useAppStore((state) => state.foods);
  const requests = useAppStore((state) => state.requests);
  const role = useAppStore((state) => state.role);
  const verificationStatus = useAppStore((state) => state.verificationStatus);
  const isActive = useAppStore((state) => state.isActive);
  const userId = useAppStore((state) => state.userId);
  const userName = useAppStore((state) => state.userName);
  const loading = useAppStore((state) => state.loading);
  const syncing = useAppStore((state) => state.syncing);
  const hydrateFromBackend = useAppStore((state) => state.hydrateFromBackend);
  const transitionRequest = useAppStore((state) => state.transitionRequest);

  const availableFoods = foods.filter((food) => food.status === "Tersedia");
  const nearestFood = [...availableFoods].sort((a, b) => a.distanceKm - b.distanceKm)[0];
  const myActiveRequests = requests.filter(
    (req) =>
      req.requesterId === (userId ?? "local-user") &&
      req.status !== "completed" &&
      req.status !== "cancelled"
  );

  const openFoodRoute = (foodId: string) =>
    router.push({ pathname: "/(tabs)/map", params: { foodId } });

  return (
    <SafeAreaView style={styles.safe} edges={["top"]}>
      <ScrollView
        contentContainerStyle={styles.container}
        showsVerticalScrollIndicator={false}
        refreshControl={
          <RefreshControl
            refreshing={syncing}
            onRefresh={() => void hydrateFromBackend()}
            tintColor={Colors.text}
          />
        }
      >
        <View style={styles.header}>
          <View style={styles.heading}>
            <Text style={styles.kicker}>ZEROWASTE / MALANG</Text>
            <Text style={styles.greeting} numberOfLines={1}>
              Halo, {userName}
            </Text>
          </View>
          <View style={styles.headerRight}>
            <View style={styles.roleTag}>
              <Text style={styles.roleTagText}>{role}</Text>
            </View>
            <Pressable
              accessibilityRole="button"
              accessibilityLabel="Buka profil"
              onPress={() => router.push("/(tabs)/profile")}
              style={({ pressed }) => [styles.avatar, pressed && styles.pressed]}
            >
              <Text style={styles.avatarText}>{userName.charAt(0).toUpperCase()}</Text>
            </Pressable>
          </View>
        </View>

        {role === "Kurir" ? (
          <CourierDashboard
            userId={userId}
            verificationStatus={verificationStatus}
            isActive={isActive}
            requests={requests}
            syncing={syncing}
            loading={loading}
            onRefresh={hydrateFromBackend}
            onTransitionRequest={transitionRequest}
          />
        ) : role === "Donatur" ? (
          <DonorDashboard
            userId={userId}
            foods={foods}
            requests={requests}
            loading={loading}
            onTransitionRequest={transitionRequest}
          />
        ) : role === "Admin" ? (
          <View style={styles.adminCard}>
            <ShieldCheck size={28} color={Colors.text} strokeWidth={2.5} />
            <Text style={styles.adminTitle}>Akun Admin Terdeteksi</Text>
            <Text style={styles.adminText}>
              Kelola verifikasi kurir, moderasi donasi, dan laporan komunitas melalui Portal Admin.
            </Text>
            <Pressable
              accessibilityRole="button"
              onPress={() => router.replace("/admin")}
              style={({ pressed }) => [styles.adminButton, pressed && styles.pressed]}
            >
              <Text style={styles.adminButtonText}>Buka Portal Admin</Text>
              <ArrowUpRight size={18} color={Colors.surface} strokeWidth={2.5} />
            </Pressable>
          </View>
        ) : (
          <>
            {myActiveRequests.length > 0 && (
              <View style={styles.myRequestsGroup}>
                <Text style={styles.myRequestsTitle}>Pesanan Aktif Saya</Text>
                {myActiveRequests.map((req) => (
                  <View key={req.id} style={styles.myRequestCard}>
                    <View style={styles.myRequestTop}>
                      <View style={styles.myRequestBadge}>
                        <Text style={styles.myRequestBadgeText}>
                          {requestStatusLabel[req.status]}
                        </Text>
                      </View>
                      <Text style={styles.myRequestPortions}>
                        {req.portionsRequested} porsi
                      </Text>
                    </View>
                    <Text style={styles.myRequestFood}>{req.foodName}</Text>
                    <View style={styles.myRequestActions}>
                      <Pressable
                        accessibilityRole="button"
                        onPress={() => router.push(`/food/${req.foodId}`)}
                        style={({ pressed }) => [styles.myRequestDetailBtn, pressed && styles.pressed]}
                      >
                        <Text style={styles.myRequestDetailText}>Detail</Text>
                      </Pressable>
                      {(req.status === "pickup" || req.status === "delivery") && (
                        <Pressable
                          accessibilityRole="button"
                          disabled={loading}
                          onPress={() => void transitionRequest(req.id, "completed")}
                          style={({ pressed }) => [styles.myRequestDoneBtn, pressed && styles.pressed]}
                        >
                          <CheckCircle2 size={15} color={Colors.surface} strokeWidth={2.5} />
                          <Text style={styles.myRequestDoneText}>Tandai Selesai</Text>
                        </Pressable>
                      )}
                    </View>
                  </View>
                ))}
              </View>
            )}

            <View style={styles.countStrip}>
              <View style={styles.countBadge}>
                <Package size={18} color={Colors.text} strokeWidth={2.5} />
                <Text style={styles.count}>{availableFoods.length}</Text>
              </View>
              <Text style={styles.countLabel}>donasi tersedia saat ini</Text>
            </View>

            {nearestFood ? (
              <View style={styles.routeCard}>
                <View style={styles.routeTop}>
                  <View style={styles.routeEyebrowWrap}>
                    <Navigation size={13} color={Colors.text} strokeWidth={2.5} />
                    <Text style={styles.routeEyebrow}>RUTE TERDEKAT</Text>
                  </View>
                  <View style={styles.distanceBadge}>
                    <MapPin size={12} color={Colors.text} strokeWidth={2.5} />
                    <Text style={styles.distance}>{nearestFood.distanceKm.toFixed(1)} km</Text>
                  </View>
                </View>
                <Text style={styles.routeFood}>{nearestFood.name}</Text>
                <Text style={styles.routeDonor}>
                  {nearestFood.donor} · {nearestFood.portions} porsi
                </Text>
                <Pressable
                  accessibilityRole="button"
                  accessibilityLabel={`Lihat rute ke ${nearestFood.name}`}
                  onPress={() => openFoodRoute(nearestFood.id)}
                  style={({ pressed }) => [styles.routeButton, pressed && styles.pressed]}
                >
                  <Text style={styles.routeButtonText}>Lihat di peta</Text>
                  <ArrowUpRight size={19} color={Colors.text} strokeWidth={2.5} />
                </Pressable>
              </View>
            ) : (
              <View style={styles.emptyRoute}>
                <EmptyBasketAsset width={110} height={92} />
                <Text style={styles.emptyTitle}>Belum ada donasi tersedia</Text>
                <Text style={styles.emptyText}>
                  Donasi baru akan muncul di sini saat sudah dibagikan oleh donatur.
                </Text>
              </View>
            )}

            <View style={styles.sectionTitleRow}>
              <View>
                <Text style={styles.sectionTitle}>Ambil di sekitar</Text>
                <Text style={styles.sectionSubtitle}>Daftar donasi tersedia di Malang</Text>
              </View>
              <Pressable
                accessibilityRole="button"
                onPress={() => router.push("/(tabs)/explore")}
                style={styles.seeAllButton}
              >
                <Text style={styles.seeAll}>Semua</Text>
                <ChevronRight size={16} color={Colors.text} strokeWidth={2.5} />
              </Pressable>
            </View>

            {availableFoods.length > 0 ? (
              <FlatList
                horizontal
                data={availableFoods}
                keyExtractor={(item) => item.id}
                renderItem={({ item }) => <FoodCard item={item} />}
                showsHorizontalScrollIndicator={false}
                contentContainerStyle={styles.foodList}
              />
            ) : (
              <View style={styles.noFoodBox}>
                <Text style={styles.noFood}>Belum ada makanan yang bisa diambil.</Text>
              </View>
            )}
          </>
        )}
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safe: { flex: 1, backgroundColor: Colors.background },
  container: { paddingBottom: 32 },
  header: {
    paddingHorizontal: 20,
    paddingTop: 14,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
  },
  heading: { flex: 1, minWidth: 0, marginRight: 10 },
  kicker: { color: Colors.textSecondary, fontSize: 11, fontWeight: "900", letterSpacing: 1 },
  greeting: { marginTop: 4, color: Colors.text, fontSize: 21, fontWeight: "900" },
  headerRight: { flexDirection: "row", alignItems: "center", gap: 8 },
  roleTag: {
    borderWidth: 1.5,
    borderColor: Colors.text,
    backgroundColor: Colors.softAmber,
    paddingHorizontal: 8,
    paddingVertical: 4,
    borderRadius: 4,
  },
  roleTagText: { color: Colors.text, fontSize: 11, fontWeight: "800" },
  avatar: {
    width: 44,
    height: 44,
    borderRadius: 6,
    borderWidth: 2,
    borderColor: Colors.text,
    backgroundColor: Colors.secondary,
    alignItems: "center",
    justifyContent: "center",
  },
  avatarText: { color: Colors.text, fontSize: 17, fontWeight: "900" },
  countStrip: {
    marginHorizontal: 20,
    marginTop: 20,
    flexDirection: "row",
    alignItems: "center",
    gap: 10,
  },
  countBadge: {
    flexDirection: "row",
    alignItems: "center",
    gap: 6,
    backgroundColor: Colors.surface,
    borderWidth: 2,
    borderColor: Colors.text,
    borderRadius: 5,
    paddingHorizontal: 10,
    paddingVertical: 5,
  },
  count: { color: Colors.text, fontSize: 22, fontWeight: "900" },
  countLabel: { flex: 1, color: Colors.textSecondary, fontSize: 13, fontWeight: "700" },
  routeCard: {
    marginHorizontal: 20,
    marginTop: 12,
    padding: 18,
    borderRadius: 6,
    borderWidth: 2,
    borderColor: Colors.text,
    backgroundColor: Colors.secondary,
    shadowColor: Colors.text,
    shadowOffset: { width: 5, height: 5 },
    shadowOpacity: 1,
    shadowRadius: 0,
    elevation: 5,
  },
  routeTop: { flexDirection: "row", justifyContent: "space-between", alignItems: "center" },
  routeEyebrowWrap: { flexDirection: "row", alignItems: "center", gap: 6 },
  routeEyebrow: { color: Colors.text, fontSize: 11, fontWeight: "900", letterSpacing: 1 },
  distanceBadge: {
    flexDirection: "row",
    alignItems: "center",
    gap: 4,
    backgroundColor: Colors.surface,
    borderWidth: 1.5,
    borderColor: Colors.text,
    borderRadius: 4,
    paddingHorizontal: 8,
    paddingVertical: 4,
  },
  distance: { color: Colors.text, fontSize: 12, fontWeight: "900" },
  routeFood: { marginTop: 16, color: Colors.text, fontSize: 24, fontWeight: "900" },
  routeDonor: { marginTop: 4, color: Colors.text, fontSize: 13, fontWeight: "700" },
  routeButton: {
    minHeight: 48,
    marginTop: 16,
    borderRadius: 5,
    borderWidth: 2,
    borderColor: Colors.text,
    backgroundColor: Colors.surface,
    paddingHorizontal: 14,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
  },
  routeButtonText: { color: Colors.text, fontWeight: "900", fontSize: 14 },
  emptyRoute: {
    marginHorizontal: 20,
    marginTop: 12,
    padding: 20,
    borderRadius: 6,
    borderWidth: 2,
    borderColor: Colors.text,
    backgroundColor: Colors.surface,
    alignItems: "center",
  },
  emptyTitle: { marginTop: 10, color: Colors.text, fontSize: 17, fontWeight: "900", textAlign: "center" },
  emptyText: {
    marginTop: 6,
    color: Colors.textSecondary,
    lineHeight: 20,
    textAlign: "center",
  },
  emptyButton: {
    minHeight: 44,
    marginTop: 14,
    paddingHorizontal: 14,
    borderRadius: 5,
    borderWidth: 2,
    borderColor: Colors.text,
    backgroundColor: Colors.secondary,
    flexDirection: "row",
    alignItems: "center",
    gap: 6,
  },
  emptyButtonText: { color: Colors.text, fontWeight: "900" },
  sectionTitleRow: {
    marginTop: 28,
    marginHorizontal: 20,
    marginBottom: 12,
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "flex-end",
  },
  sectionTitle: { color: Colors.text, fontSize: 20, fontWeight: "900" },
  sectionSubtitle: { marginTop: 3, color: Colors.textSecondary, fontSize: 12 },
  seeAllButton: {
    minWidth: 56,
    minHeight: 44,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "flex-end",
    gap: 2,
  },
  seeAll: { color: Colors.text, fontWeight: "900", fontSize: 13 },
  foodList: { paddingLeft: 20, paddingRight: 8, paddingBottom: 6 },
  noFoodBox: {
    marginHorizontal: 20,
    padding: 16,
    borderRadius: 6,
    borderWidth: 2,
    borderColor: Colors.text,
    backgroundColor: Colors.surface,
  },
  noFood: { color: Colors.textSecondary, fontWeight: "600" },
  donateAction: {
    minHeight: 88,
    marginHorizontal: 20,
    marginTop: 22,
    borderRadius: 6,
    borderWidth: 2,
    borderColor: Colors.text,
    backgroundColor: Colors.surface,
    padding: 14,
    flexDirection: "row",
    alignItems: "center",
    gap: 12,
    shadowColor: Colors.text,
    shadowOffset: { width: 4, height: 4 },
    shadowOpacity: 1,
    shadowRadius: 0,
    elevation: 4,
  },
  donateCopy: { flex: 1, minWidth: 0 },
  donateTitle: { color: Colors.text, fontSize: 16, fontWeight: "900" },
  donateText: { marginTop: 4, color: Colors.textSecondary, fontSize: 12, lineHeight: 17 },
  donatePlusBox: {
    width: 42,
    height: 42,
    borderRadius: 5,
    borderWidth: 2,
    borderColor: Colors.text,
    backgroundColor: Colors.primary,
    alignItems: "center",
    justifyContent: "center",
  },
  adminCard: {
    marginHorizontal: 20,
    marginTop: 20,
    padding: 18,
    borderRadius: 6,
    borderWidth: 2,
    borderColor: Colors.text,
    backgroundColor: Colors.secondary,
    gap: 10,
  },
  adminTitle: { color: Colors.text, fontSize: 19, fontWeight: "900" },
  adminText: { color: Colors.text, fontSize: 13, lineHeight: 19 },
  adminButton: {
    minHeight: 46,
    marginTop: 4,
    paddingHorizontal: 14,
    borderRadius: 5,
    borderWidth: 2,
    borderColor: Colors.text,
    backgroundColor: Colors.primary,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
  },
  adminButtonText: { color: Colors.surface, fontSize: 14, fontWeight: "900" },
  myRequestsGroup: { marginHorizontal: 20, marginTop: 18, gap: 10 },
  myRequestsTitle: { color: Colors.text, fontSize: 17, fontWeight: "900" },
  myRequestCard: {
    borderRadius: 6,
    borderWidth: 2,
    borderColor: Colors.text,
    backgroundColor: Colors.surface,
    padding: 14,
    gap: 8,
  },
  myRequestTop: { flexDirection: "row", justifyContent: "space-between", alignItems: "center" },
  myRequestBadge: {
    borderWidth: 1.5,
    borderColor: Colors.text,
    backgroundColor: Colors.softAmber,
    borderRadius: 4,
    paddingHorizontal: 8,
    paddingVertical: 3,
  },
  myRequestBadgeText: { color: Colors.text, fontSize: 11, fontWeight: "900" },
  myRequestPortions: { color: Colors.textSecondary, fontSize: 12, fontWeight: "800" },
  myRequestFood: { color: Colors.text, fontSize: 16, fontWeight: "900" },
  myRequestActions: { flexDirection: "row", gap: 8, marginTop: 2 },
  myRequestDetailBtn: {
    minHeight: 44,
    paddingHorizontal: 14,
    borderRadius: 5,
    borderWidth: 2,
    borderColor: Colors.text,
    backgroundColor: Colors.surface,
    alignItems: "center",
    justifyContent: "center",
  },
  myRequestDetailText: { color: Colors.text, fontSize: 13, fontWeight: "900" },
  myRequestDoneBtn: {
    flex: 1,
    minHeight: 44,
    paddingHorizontal: 14,
    borderRadius: 5,
    borderWidth: 2,
    borderColor: Colors.text,
    backgroundColor: Colors.primary,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: 6,
  },
  myRequestDoneText: { color: Colors.surface, fontSize: 13, fontWeight: "900" },
  pressed: { opacity: 0.86, transform: [{ translateY: 1 }] },
});
