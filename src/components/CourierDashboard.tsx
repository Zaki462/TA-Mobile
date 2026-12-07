import { useState } from "react";
import { Alert, Pressable, StyleSheet, Text, View } from "react-native";
import { router } from "expo-router";
import {
  Bike,
  CheckCircle2,
  Clock,
  MapPin,
  Navigation,
  Package,
  RefreshCw,
  ShieldAlert,
  Truck,
  User,
} from "lucide-react-native";
import { Colors } from "@/constants/colors";
import { EmptyBasketAsset } from "@/components/VisualAssets";
import type { FoodRequestItem, FoodRequestStatus, VerificationStatus } from "@/types";

type CourierDashboardProps = {
  userId: string | null;
  verificationStatus: VerificationStatus;
  isActive: boolean;
  requests: FoodRequestItem[];
  syncing: boolean;
  loading: boolean;
  onRefresh: () => Promise<void>;
  onTransitionRequest: (requestId: string, nextStatus: FoodRequestStatus) => Promise<void>;
};

export function CourierDashboard({
  userId,
  verificationStatus,
  isActive,
  requests,
  syncing,
  loading,
  onRefresh,
  onTransitionRequest,
}: CourierDashboardProps) {
  const [busyId, setBusyId] = useState<string | null>(null);
  const currentUserId = userId ?? "local-user";

  const handleTransition = async (requestId: string, nextStatus: FoodRequestStatus) => {
    if (busyId || loading) return;
    setBusyId(requestId);
    try {
      await onTransitionRequest(requestId, nextStatus);
    } catch (err) {
      Alert.alert(
        "Gagal memperbarui pesanan",
        err instanceof Error ? err.message : "Periksa koneksi Anda lalu coba lagi."
      );
    } finally {
      setBusyId(null);
    }
  };

  if (!isActive || verificationStatus !== "verified") {
    const isRejected = verificationStatus === "rejected";
    const isInactive = !isActive;
    const title = isInactive
      ? "Akun Kurir Dinonaktifkan"
      : isRejected
        ? "Verifikasi Kurir Ditolak"
        : "Menunggu Verifikasi Admin";
    const description = isInactive
      ? "Akun kurir Anda sedang dinonaktifkan oleh Admin. Hubungi Admin untuk informasi lebih lanjut."
      : isRejected
        ? "Pengajuan akun kurir Anda belum dapat disetujui oleh Admin."
        : "Akun kurir Anda sudah terdaftar. Setelah Admin memverifikasi akun Anda, daftar pesanan siap jemput akan muncul di sini.";

    return (
      <View style={styles.section}>
        <View style={[styles.statusCard, isRejected || isInactive ? styles.statusCardWarn : styles.statusCardPending]}>
          <View style={styles.statusIconBox}>
            {isRejected || isInactive ? (
              <ShieldAlert size={24} color={Colors.text} strokeWidth={2.5} />
            ) : (
              <Clock size={24} color={Colors.text} strokeWidth={2.5} />
            )}
          </View>
          <Text style={styles.statusTitle}>{title}</Text>
          <Text style={styles.statusDescription}>{description}</Text>
          <Pressable
            accessibilityRole="button"
            accessibilityLabel="Periksa status verifikasi"
            onPress={() => void onRefresh()}
            disabled={syncing}
            style={({ pressed }) => [styles.refreshCta, pressed && styles.pressed]}
          >
            <RefreshCw size={16} color={Colors.text} strokeWidth={2.5} />
            <Text style={styles.refreshCtaText}>
              {syncing ? "Memeriksa..." : "Periksa Status Verifikasi"}
            </Text>
          </Pressable>
        </View>
      </View>
    );
  }

  const activeDeliveries = requests.filter(
    (req) =>
      req.courierId === currentUserId &&
      (req.status === "pickup" || req.status === "delivery")
  );
  const availablePickups = requests.filter(
    (req) => req.status === "approved" && !req.courierId
  );

  return (
    <View style={styles.section}>
      <View style={styles.summaryRow}>
        <View style={[styles.summaryCard, styles.summaryPrimary]}>
          <Text style={styles.summaryLabel}>TUGAS AKTIF</Text>
          <Text style={styles.summaryValue}>{activeDeliveries.length}</Text>
        </View>
        <View style={styles.summaryCard}>
          <Text style={styles.summaryLabel}>SIAP DIJEMPUT</Text>
          <Text style={styles.summaryValue}>{availablePickups.length}</Text>
        </View>
        <Pressable
          accessibilityRole="button"
          accessibilityLabel="Muat ulang daftar pesanan"
          onPress={() => void onRefresh()}
          disabled={syncing}
          style={({ pressed }) => [styles.iconRefreshBtn, pressed && styles.pressed]}
        >
          <RefreshCw size={19} color={Colors.text} strokeWidth={2.5} />
        </Pressable>
      </View>

      {activeDeliveries.length > 0 && (
        <View style={styles.group}>
          <Text style={styles.groupTitle}>Pengantaran Aktif</Text>
          {activeDeliveries.map((item) => {
            const isBusy = busyId === item.id;
            const isPickup = item.status === "pickup";
            return (
              <View key={item.id} style={[styles.orderCard, styles.activeOrderCard]}>
                <View style={styles.orderHeader}>
                  <View style={[styles.badge, isPickup ? styles.badgePickup : styles.badgeDelivery]}>
                    {isPickup ? (
                      <Package size={12} color={Colors.text} strokeWidth={2.5} />
                    ) : (
                      <Truck size={12} color={Colors.text} strokeWidth={2.5} />
                    )}
                    <Text style={styles.badgeText}>
                      {isPickup ? "Menuju Lokasi Ambil" : "Dalam Pengantaran"}
                    </Text>
                  </View>
                  <Text style={styles.portionText}>{item.portionsRequested} porsi</Text>
                </View>

                <Text style={styles.foodTitle}>{item.foodName}</Text>

                <View style={styles.metaList}>
                  <View style={styles.metaRow}>
                    <MapPin size={14} color={Colors.textSecondary} strokeWidth={2.25} />
                    <Text style={styles.metaText} numberOfLines={2}>
                      {item.pickupLocation ?? "Lokasi penjemputan"}
                    </Text>
                  </View>
                  <View style={styles.metaRow}>
                    <User size={14} color={Colors.textSecondary} strokeWidth={2.25} />
                    <Text style={styles.metaText} numberOfLines={1}>
                      Donatur: {item.donorName ?? "Donatur"} · Penerima: {item.requesterName}
                    </Text>
                  </View>
                  {item.pickupDeadline ? (
                    <View style={styles.metaRow}>
                      <Clock size={14} color={Colors.textSecondary} strokeWidth={2.25} />
                      <Text style={styles.metaText}>Batas: {item.pickupDeadline}</Text>
                    </View>
                  ) : null}
                </View>

                <View style={styles.actionsRow}>
                  <Pressable
                    accessibilityRole="button"
                    onPress={() =>
                      router.push({ pathname: "/(tabs)/map", params: { foodId: item.foodId } })
                    }
                    style={({ pressed }) => [styles.secondaryAction, pressed && styles.pressed]}
                  >
                    <Navigation size={15} color={Colors.text} strokeWidth={2.5} />
                    <Text style={styles.secondaryActionText}>Peta</Text>
                  </Pressable>
                  <Pressable
                    accessibilityRole="button"
                    disabled={isBusy || loading}
                    onPress={() =>
                      void handleTransition(item.id, isPickup ? "delivery" : "completed")
                    }
                    style={({ pressed }) => [
                      styles.primaryAction,
                      (isBusy || loading) && styles.disabledAction,
                      pressed && styles.pressed,
                    ]}
                  >
                    {isPickup ? (
                      <Truck size={15} color={Colors.surface} strokeWidth={2.5} />
                    ) : (
                      <CheckCircle2 size={15} color={Colors.surface} strokeWidth={2.5} />
                    )}
                    <Text style={styles.primaryActionText}>
                      {isBusy
                        ? "Memproses..."
                        : isPickup
                          ? "Mulai Antar"
                          : "Selesaikan"}
                    </Text>
                  </Pressable>
                </View>
              </View>
            );
          })}
        </View>
      )}

      <View style={styles.group}>
        <Text style={styles.groupTitle}>Pesanan Siap Dijemput</Text>
        {availablePickups.length > 0 ? (
          availablePickups.map((item) => {
            const isBusy = busyId === item.id;
            return (
              <View key={item.id} style={styles.orderCard}>
                <View style={styles.orderHeader}>
                  <View style={[styles.badge, styles.badgeApproved]}>
                    <Bike size={12} color={Colors.text} strokeWidth={2.5} />
                    <Text style={styles.badgeText}>Siap Dijemput</Text>
                  </View>
                  <Text style={styles.portionText}>{item.portionsRequested} porsi</Text>
                </View>

                <Text style={styles.foodTitle}>{item.foodName}</Text>

                <View style={styles.metaList}>
                  <View style={styles.metaRow}>
                    <MapPin size={14} color={Colors.textSecondary} strokeWidth={2.25} />
                    <Text style={styles.metaText} numberOfLines={2}>
                      {item.pickupLocation ?? "Lokasi penjemputan"}
                    </Text>
                  </View>
                  <View style={styles.metaRow}>
                    <User size={14} color={Colors.textSecondary} strokeWidth={2.25} />
                    <Text style={styles.metaText} numberOfLines={1}>
                      Donatur: {item.donorName ?? "Donatur"} · Penerima: {item.requesterName}
                    </Text>
                  </View>
                  {item.pickupDeadline ? (
                    <View style={styles.metaRow}>
                      <Clock size={14} color={Colors.textSecondary} strokeWidth={2.25} />
                      <Text style={styles.metaText}>Batas: {item.pickupDeadline}</Text>
                    </View>
                  ) : null}
                </View>

                <View style={styles.actionsRow}>
                  <Pressable
                    accessibilityRole="button"
                    onPress={() => router.push(`/food/${item.foodId}`)}
                    style={({ pressed }) => [styles.secondaryAction, pressed && styles.pressed]}
                  >
                    <Text style={styles.secondaryActionText}>Detail</Text>
                  </Pressable>
                  <Pressable
                    accessibilityRole="button"
                    disabled={isBusy || loading}
                    onPress={() => void handleTransition(item.id, "pickup")}
                    style={({ pressed }) => [
                      styles.primaryAction,
                      (isBusy || loading) && styles.disabledAction,
                      pressed && styles.pressed,
                    ]}
                  >
                    <Package size={15} color={Colors.surface} strokeWidth={2.5} />
                    <Text style={styles.primaryActionText}>
                      {isBusy ? "Mengambil..." : "Ambil Pesanan"}
                    </Text>
                  </Pressable>
                </View>
              </View>
            );
          })
        ) : (
          <View style={styles.emptyBox}>
            <EmptyBasketAsset width={104} height={88} />
            <Text style={styles.emptyTitle}>Belum ada pesanan siap jemput</Text>
            <Text style={styles.emptyText}>
              Pesanan yang sudah disetujui donatur akan muncul di sini untuk Anda jemput.
            </Text>
          </View>
        )}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  section: { marginTop: 18, paddingHorizontal: 20, gap: 18 },
  statusCard: {
    borderRadius: 6,
    borderWidth: 2,
    borderColor: Colors.text,
    padding: 18,
    alignItems: "flex-start",
    shadowColor: Colors.text,
    shadowOffset: { width: 4, height: 4 },
    shadowOpacity: 1,
    shadowRadius: 0,
    elevation: 4,
  },
  statusCardPending: { backgroundColor: Colors.softAmber },
  statusCardWarn: { backgroundColor: Colors.amber },
  statusIconBox: {
    width: 44,
    height: 44,
    borderRadius: 5,
    borderWidth: 2,
    borderColor: Colors.text,
    backgroundColor: Colors.surface,
    alignItems: "center",
    justifyContent: "center",
  },
  statusTitle: { marginTop: 14, color: Colors.text, fontSize: 19, fontWeight: "900" },
  statusDescription: { marginTop: 6, color: Colors.text, fontSize: 13, lineHeight: 19 },
  refreshCta: {
    minHeight: 44,
    marginTop: 16,
    paddingHorizontal: 14,
    borderRadius: 5,
    borderWidth: 2,
    borderColor: Colors.text,
    backgroundColor: Colors.surface,
    flexDirection: "row",
    alignItems: "center",
    gap: 8,
  },
  refreshCtaText: { color: Colors.text, fontSize: 13, fontWeight: "900" },
  summaryRow: { flexDirection: "row", alignItems: "stretch", gap: 10 },
  summaryCard: {
    flex: 1,
    borderRadius: 6,
    borderWidth: 2,
    borderColor: Colors.text,
    backgroundColor: Colors.surface,
    padding: 12,
  },
  summaryPrimary: { backgroundColor: Colors.secondary },
  summaryLabel: { color: Colors.textSecondary, fontSize: 10, fontWeight: "900", letterSpacing: 0.8 },
  summaryValue: { marginTop: 4, color: Colors.text, fontSize: 22, fontWeight: "900" },
  iconRefreshBtn: {
    width: 48,
    borderRadius: 6,
    borderWidth: 2,
    borderColor: Colors.text,
    backgroundColor: Colors.surface,
    alignItems: "center",
    justifyContent: "center",
  },
  group: { gap: 10 },
  groupTitle: { color: Colors.text, fontSize: 18, fontWeight: "900" },
  orderCard: {
    borderRadius: 6,
    borderWidth: 2,
    borderColor: Colors.text,
    backgroundColor: Colors.surface,
    padding: 14,
    gap: 10,
  },
  activeOrderCard: {
    backgroundColor: Colors.lightSage,
    shadowColor: Colors.text,
    shadowOffset: { width: 4, height: 4 },
    shadowOpacity: 1,
    shadowRadius: 0,
    elevation: 4,
  },
  orderHeader: { flexDirection: "row", alignItems: "center", justifyContent: "space-between", gap: 8 },
  badge: {
    flexDirection: "row",
    alignItems: "center",
    gap: 5,
    borderWidth: 1.5,
    borderColor: Colors.text,
    borderRadius: 4,
    paddingHorizontal: 8,
    paddingVertical: 3,
  },
  badgeApproved: { backgroundColor: Colors.secondary },
  badgePickup: { backgroundColor: Colors.softAmber },
  badgeDelivery: { backgroundColor: Colors.secondary },
  badgeText: { color: Colors.text, fontSize: 11, fontWeight: "900" },
  portionText: { color: Colors.text, fontSize: 12, fontWeight: "900" },
  foodTitle: { color: Colors.text, fontSize: 17, fontWeight: "900" },
  metaList: { gap: 5 },
  metaRow: { flexDirection: "row", alignItems: "center", gap: 6 },
  metaText: { flex: 1, color: Colors.textSecondary, fontSize: 12, fontWeight: "600" },
  actionsRow: { flexDirection: "row", gap: 8, marginTop: 2 },
  secondaryAction: {
    minHeight: 44,
    paddingHorizontal: 14,
    borderRadius: 5,
    borderWidth: 2,
    borderColor: Colors.text,
    backgroundColor: Colors.surface,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: 6,
  },
  secondaryActionText: { color: Colors.text, fontSize: 13, fontWeight: "900" },
  primaryAction: {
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
  primaryActionText: { color: Colors.surface, fontSize: 13, fontWeight: "900" },
  disabledAction: { opacity: 0.55 },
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
