import { useState } from "react";
import { Alert, Pressable, StyleSheet, Text, View } from "react-native";
import { router } from "expo-router";
import {
  Check,
  ChevronRight,
  Clock,
  Package,
  Plus,
  User,
} from "lucide-react-native";
import { Colors } from "@/constants/colors";
import { EmptyBasketAsset, ShareFoodAsset } from "@/components/VisualAssets";
import type { FoodItem, FoodRequestItem, FoodRequestStatus } from "@/types";

type DonorDashboardProps = {
  userId: string | null;
  foods: FoodItem[];
  requests: FoodRequestItem[];
  loading: boolean;
  onTransitionRequest: (requestId: string, nextStatus: FoodRequestStatus) => Promise<void>;
};

export function DonorDashboard({
  userId,
  foods,
  requests,
  loading,
  onTransitionRequest,
}: DonorDashboardProps) {
  const [busyId, setBusyId] = useState<string | null>(null);

  const currentUserId = userId ?? "local-user";
  const myFoods = foods.filter((food) => food.donorId === currentUserId);
  const myFoodIds = new Set(myFoods.map((f) => f.id));
  const pendingRequests = requests.filter(
    (req) =>
      req.status === "pending" &&
      (req.donorId === currentUserId || myFoodIds.has(req.foodId))
  );

  const handleApprove = async (requestId: string) => {
    if (busyId || loading) return;
    setBusyId(requestId);
    try {
      await onTransitionRequest(requestId, "approved");
    } catch (err) {
      Alert.alert(
        "Gagal menyetujui",
        err instanceof Error ? err.message : "Periksa koneksi Anda lalu coba lagi."
      );
    } finally {
      setBusyId(null);
    }
  };

  return (
    <View style={styles.section}>
      <Pressable
        accessibilityRole="button"
        onPress={() => router.push("/donate")}
        style={({ pressed }) => [styles.donateAction, pressed && styles.pressed]}
      >
        <ShareFoodAsset width={60} height={60} />
        <View style={styles.donateCopy}>
          <Text style={styles.donateTitle}>Bagikan makanan berlebih</Text>
          <Text style={styles.donateText}>Buat donasi baru agar dapat diambil penerima atau kurir.</Text>
        </View>
        <View style={styles.donatePlusBox}>
          <Plus size={20} color={Colors.surface} strokeWidth={2.75} />
        </View>
      </Pressable>

      {pendingRequests.length > 0 && (
        <View style={styles.group}>
          <Text style={styles.groupTitle}>Permintaan Masuk ({pendingRequests.length})</Text>
          {pendingRequests.map((req) => {
            const isBusy = busyId === req.id;
            return (
              <View key={req.id} style={styles.requestCard}>
                <View style={styles.requestTop}>
                  <View style={styles.pendingBadge}>
                    <Clock size={12} color={Colors.text} strokeWidth={2.5} />
                    <Text style={styles.badgeText}>Menunggu Persetujuan</Text>
                  </View>
                  <Text style={styles.timeText}>{req.createdAt}</Text>
                </View>
                <Text style={styles.cardTitle}>{req.foodName}</Text>
                <View style={styles.metaRow}>
                  <User size={14} color={Colors.textSecondary} strokeWidth={2.25} />
                  <Text style={styles.metaText}>
                    Diminta oleh {req.requesterName} · {req.portionsRequested} porsi
                  </Text>
                </View>
                <View style={styles.actionsRow}>
                  <Pressable
                    accessibilityRole="button"
                    onPress={() => router.push(`/food/${req.foodId}`)}
                    style={({ pressed }) => [styles.secondaryBtn, pressed && styles.pressed]}
                  >
                    <Text style={styles.secondaryBtnText}>Detail</Text>
                  </Pressable>
                  <Pressable
                    accessibilityRole="button"
                    disabled={isBusy || loading}
                    onPress={() => void handleApprove(req.id)}
                    style={({ pressed }) => [
                      styles.primaryBtn,
                      (isBusy || loading) && styles.disabledBtn,
                      pressed && styles.pressed,
                    ]}
                  >
                    <Check size={15} color={Colors.surface} strokeWidth={2.5} />
                    <Text style={styles.primaryBtnText}>
                      {isBusy ? "Menyetujui..." : "Setujui Permintaan"}
                    </Text>
                  </Pressable>
                </View>
              </View>
            );
          })}
        </View>
      )}

      <View style={styles.group}>
        <Text style={styles.groupTitle}>Donasi Saya ({myFoods.length})</Text>
        {myFoods.length > 0 ? (
          myFoods.map((food) => (
            <Pressable
              key={food.id}
              accessibilityRole="button"
              onPress={() => router.push(`/food/${food.id}`)}
              style={({ pressed }) => [styles.foodRow, pressed && styles.pressed]}
            >
              <View style={styles.foodRowLeft}>
                <View style={styles.foodRowTop}>
                  <View
                    style={[
                      styles.statusBadge,
                      food.status === "Tersedia" && styles.statusAvailable,
                      food.status === "Selesai" && styles.statusDone,
                    ]}
                  >
                    <Text style={styles.badgeText}>{food.status}</Text>
                  </View>
                  <Text style={styles.metaText}>{food.category}</Text>
                </View>
                <Text style={styles.cardTitle} numberOfLines={1}>
                  {food.name}
                </Text>
                <View style={styles.metaRow}>
                  <Package size={13} color={Colors.textSecondary} strokeWidth={2.25} />
                  <Text style={styles.metaText}>
                    {food.portions} porsi · Batas {food.pickupDeadline}
                  </Text>
                </View>
              </View>
              <ChevronRight size={19} color={Colors.text} strokeWidth={2.5} />
            </Pressable>
          ))
        ) : (
          <View style={styles.emptyBox}>
            <EmptyBasketAsset width={104} height={88} />
            <Text style={styles.emptyTitle}>Belum ada donasi Anda</Text>
            <Text style={styles.emptyText}>
              Tambahkan makanan berlebih agar warga sekitar atau kurir dapat mengambilnya.
            </Text>
          </View>
        )}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  section: { marginTop: 18, paddingHorizontal: 20, gap: 18 },
  donateAction: {
    minHeight: 88,
    borderRadius: 6,
    borderWidth: 2,
    borderColor: Colors.text,
    backgroundColor: Colors.secondary,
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
  donateText: { marginTop: 4, color: Colors.text, fontSize: 12, lineHeight: 17 },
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
  group: { gap: 10 },
  groupTitle: { color: Colors.text, fontSize: 18, fontWeight: "900" },
  requestCard: {
    borderRadius: 6,
    borderWidth: 2,
    borderColor: Colors.text,
    backgroundColor: Colors.surface,
    padding: 14,
    gap: 8,
  },
  requestTop: { flexDirection: "row", justifyContent: "space-between", alignItems: "center", gap: 8 },
  pendingBadge: {
    flexDirection: "row",
    alignItems: "center",
    gap: 5,
    borderWidth: 1.5,
    borderColor: Colors.text,
    backgroundColor: Colors.softAmber,
    borderRadius: 4,
    paddingHorizontal: 8,
    paddingVertical: 3,
  },
  statusBadge: {
    borderWidth: 1.5,
    borderColor: Colors.text,
    backgroundColor: Colors.softAmber,
    borderRadius: 4,
    paddingHorizontal: 8,
    paddingVertical: 2,
  },
  statusAvailable: { backgroundColor: Colors.secondary },
  statusDone: { backgroundColor: Colors.lightSage },
  badgeText: { color: Colors.text, fontSize: 11, fontWeight: "900" },
  timeText: { color: Colors.textSecondary, fontSize: 11, fontWeight: "700" },
  cardTitle: { color: Colors.text, fontSize: 16, fontWeight: "900" },
  metaRow: { flexDirection: "row", alignItems: "center", gap: 6 },
  metaText: { color: Colors.textSecondary, fontSize: 12, fontWeight: "600" },
  actionsRow: { flexDirection: "row", gap: 8, marginTop: 4 },
  secondaryBtn: {
    minHeight: 44,
    paddingHorizontal: 14,
    borderRadius: 5,
    borderWidth: 2,
    borderColor: Colors.text,
    backgroundColor: Colors.surface,
    alignItems: "center",
    justifyContent: "center",
  },
  secondaryBtnText: { color: Colors.text, fontSize: 13, fontWeight: "900" },
  primaryBtn: {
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
  primaryBtnText: { color: Colors.surface, fontSize: 13, fontWeight: "900" },
  disabledBtn: { opacity: 0.55 },
  foodRow: {
    minHeight: 78,
    borderRadius: 6,
    borderWidth: 2,
    borderColor: Colors.text,
    backgroundColor: Colors.surface,
    padding: 14,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    gap: 10,
  },
  foodRowLeft: { flex: 1, minWidth: 0, gap: 5 },
  foodRowTop: { flexDirection: "row", alignItems: "center", gap: 8 },
  emptyBox: {
    padding: 20,
    borderRadius: 6,
    borderWidth: 2,
    borderColor: Colors.text,
    backgroundColor: Colors.surface,
    alignItems: "center",
  },
  emptyTitle: { marginTop: 10, color: Colors.text, fontSize: 16, fontWeight: "900", textAlign: "center" },
  emptyText: { marginTop: 6, color: Colors.textSecondary, fontSize: 13, lineHeight: 19, textAlign: "center" },
  pressed: { opacity: 0.86, transform: [{ translateY: 1 }] },
});
