import { useMemo, useState } from "react";
import { Alert, Pressable, ScrollView, StyleSheet, Text, TextInput, View } from "react-native";
import { Image } from "expo-image";
import { router, useLocalSearchParams } from "expo-router";
import { SafeAreaView } from "react-native-safe-area-context";
import {
  AlertTriangle,
  ArrowUpRight,
  Calendar,
  CheckCircle2,
  ChevronLeft,
  Clock,
  Flag,
  MapPin,
  Minus,
  Navigation,
  Package,
  Plus,
} from "lucide-react-native";
import { Colors } from "@/constants/colors";
import { CategoryIcon } from "@/components/CategoryIcon";
import { PrimaryButton } from "@/components/PrimaryButton";
import { EmptyBasketAsset } from "@/components/VisualAssets";
import { submitModerationReportInBackend } from "@/services/backend";
import { useAppStore } from "@/stores/appStore";

const reportReasons = [
  "Makanan tidak layak",
  "Lokasi / info tidak sesuai",
  "Sudah habis / fiktif",
  "Lainnya",
];

export default function FoodDetailScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const foods = useAppStore((state) => state.foods);
  const requests = useAppStore((state) => state.requests);
  const role = useAppStore((state) => state.role);
  const verificationStatus = useAppStore((state) => state.verificationStatus);
  const isActive = useAppStore((state) => state.isActive);
  const userId = useAppStore((state) => state.userId);
  const loading = useAppStore((state) => state.loading);
  const requestDonation = useAppStore((state) => state.requestDonation);
  const transitionRequest = useAppStore((state) => state.transitionRequest);
  const deleteDonation = useAppStore((state) => state.deleteDonation);
  const [requested, setRequested] = useState(false);
  const [requestedPortions, setRequestedPortions] = useState(1);
  const [reportOpen, setReportOpen] = useState(false);
  const [reportReason, setReportReason] = useState(reportReasons[0]);
  const [reportNote, setReportNote] = useState("");
  const [reportSubmitting, setReportSubmitting] = useState(false);
  const [reportSent, setReportSent] = useState(false);

  const goBack = () => {
    if (router.canGoBack()) {
      router.back();
      return;
    }
    router.replace("/(tabs)/map");
  };

  const food = useMemo(() => foods.find((item) => item.id === id), [foods, id]);
  const currentUserId = userId ?? "local-user";
  const activeRequest = useMemo(
    () =>
      requests.find(
        (req) => req.foodId === id && req.status !== "cancelled" && req.status !== "completed"
      ),
    [requests, id]
  );
  const ownActiveRequest = useMemo(
    () =>
      requests.find(
        (req) =>
          req.foodId === id &&
          req.requesterId === currentUserId &&
          req.status !== "cancelled" &&
          req.status !== "completed"
      ),
    [requests, id, currentUserId]
  );
  const isOwner = Boolean(food?.donorId && currentUserId === food.donorId);
  const hasActiveRequest = requested || Boolean(ownActiveRequest);
  if (!food) {
    return (
      <SafeAreaView style={styles.safe}>
        <View style={styles.empty}>
          <EmptyBasketAsset width={124} height={104} />
          <Text style={styles.emptyTitle}>Donasi tidak ditemukan</Text>
          <Text style={styles.emptyText}>Mungkin donasi sudah tidak tersedia.</Text>
          <PrimaryButton label="Kembali ke peta" onPress={goBack} style={styles.emptyCta} />
        </View>
      </SafeAreaView>
    );
  }

  const requestFood = async () => {
    if (hasActiveRequest || loading) return;
    try {
      await requestDonation(
        food.id,
        food.name,
        Math.min(requestedPortions, food.portions)
      );
      setRequested(true);
    } catch (err) {
      Alert.alert(
        "Permintaan gagal",
        err instanceof Error ? err.message : "Periksa koneksi Anda lalu coba lagi."
      );
    }
  };

  const cancelRequest = async () => {
    if (!ownActiveRequest || loading) return;
    try {
      await transitionRequest(ownActiveRequest.id, "cancelled");
      setRequested(false);
    } catch (err) {
      Alert.alert(
        "Pembatalan gagal",
        err instanceof Error ? err.message : "Periksa koneksi Anda lalu coba lagi."
      );
    }
  };

  const handleSubmitReport = async () => {
    if (reportSubmitting || reportSent) return;
    const trimmedNote = reportNote.trim();
    const fullReason = trimmedNote ? `${reportReason}: ${trimmedNote}` : reportReason;
    setReportSubmitting(true);
    try {
      await submitModerationReportInBackend(food.id, fullReason);
      setReportSent(true);
      setReportOpen(false);
    } catch (err) {
      Alert.alert(
        "Gagal mengirim laporan",
        err instanceof Error ? err.message : "Periksa koneksi Anda lalu coba lagi."
      );
    } finally {
      setReportSubmitting(false);
    }
  };

  return (
    <SafeAreaView style={styles.safe} edges={["top"]}>
      <ScrollView contentContainerStyle={styles.container} showsVerticalScrollIndicator={false}>
        <View style={styles.imageWrap}>
          <Image
            source={{ uri: food.image }}
            style={styles.image}
            contentFit="cover"
            accessible={false}
          />
          <Pressable
            accessibilityRole="button"
            accessibilityLabel="Kembali"
            onPress={goBack}
            style={({ pressed }) => [styles.back, pressed && styles.pressed]}
          >
            <ChevronLeft size={24} color={Colors.text} strokeWidth={2.5} />
          </Pressable>
        </View>
        <View style={styles.body}>
          <View style={styles.statusRow}>
            <View style={styles.categoryBadge}>
              <CategoryIcon category={food.category} size={13} color={Colors.text} />
              <Text style={styles.category}>{food.category}</Text>
            </View>
            <View style={[styles.statusBadge, requested && styles.statusBadgeRequested]}>
              <Text style={styles.status}>{requested ? "Sudah diminta" : food.status}</Text>
            </View>
          </View>

          <Text style={styles.name}>{food.name}</Text>
          <Text style={styles.donor}>Dibagikan oleh {food.donor}</Text>
          <Text style={styles.description}>{food.description}</Text>

          <View style={styles.infoGrid}>
            <View style={styles.infoCard}>
              <View style={styles.infoTop}>
                <Package size={15} color={Colors.textSecondary} strokeWidth={2.25} />
                <Text style={styles.infoLabel}>Sisa porsi</Text>
              </View>
              <Text style={styles.infoValue}>{food.portions} porsi</Text>
            </View>
            <View style={styles.infoCard}>
              <View style={styles.infoTop}>
                <Navigation size={15} color={Colors.textSecondary} strokeWidth={2.25} />
                <Text style={styles.infoLabel}>Jarak</Text>
              </View>
              <Text style={styles.infoValue}>{food.distanceKm.toFixed(1)} km</Text>
            </View>
          </View>

          <Text style={styles.sectionTitle}>Info penjemputan</Text>
          <View style={styles.detailRow}>
            <View style={styles.detailLeft}>
              <Calendar size={15} color={Colors.textSecondary} strokeWidth={2.25} />
              <Text style={styles.detailLabel}>Tersedia</Text>
            </View>
            <Text style={styles.detailValue}>{food.availableAt}</Text>
          </View>
          <View style={styles.detailRow}>
            <View style={styles.detailLeft}>
              <Clock size={15} color={Colors.textSecondary} strokeWidth={2.25} />
              <Text style={styles.detailLabel}>Batas pengambilan</Text>
            </View>
            <Text style={styles.detailValue}>{food.pickupDeadline}</Text>
          </View>
          <View style={styles.detailRow}>
            <View style={styles.detailLeft}>
              <MapPin size={15} color={Colors.textSecondary} strokeWidth={2.25} />
              <Text style={styles.detailLabel}>Lokasi</Text>
            </View>
            <Text style={styles.detailValue}>{food.location}</Text>
          </View>
          <View style={styles.detailRow}>
            <View style={styles.detailLeft}>
              <AlertTriangle size={15} color={Colors.textSecondary} strokeWidth={2.25} />
              <Text style={styles.detailLabel}>Alergen</Text>
            </View>
            <Text style={styles.detailValue}>
              {food.allergens.length ? food.allergens.join(", ") : "Tidak dicantumkan"}
            </Text>
          </View>

          <Pressable
            accessibilityRole="button"
            accessibilityLabel={`Lihat titik peta dan rute ke ${food.name}`}
            onPress={() =>
              router.push({ pathname: "/(tabs)/map", params: { foodId: food.id } })
            }
            style={({ pressed }) => [styles.mapButton, pressed && styles.pressed]}
          >
            <View style={styles.mapButtonLeft}>
              <MapPin size={18} color={Colors.text} strokeWidth={2.5} />
              <Text style={styles.mapButtonText}>Lihat titik dan rute</Text>
            </View>
            <ArrowUpRight size={19} color={Colors.text} strokeWidth={2.5} />
          </Pressable>

          {role === "Penerima" &&
            !isOwner &&
            !hasActiveRequest &&
            food.status === "Tersedia" &&
            food.portions > 0 && (
              <View style={styles.portionSelector}>
                <View style={styles.portionCopy}>
                  <Text style={styles.portionTitle}>Jumlah yang diminta</Text>
                  <Text style={styles.portionAvailability}>
                    {food.portions} porsi masih tersedia
                  </Text>
                </View>
                <View style={styles.portionControls}>
                  <Pressable
                    accessibilityRole="button"
                    accessibilityLabel="Kurangi jumlah porsi"
                    accessibilityState={{ disabled: requestedPortions <= 1 }}
                    disabled={requestedPortions <= 1}
                    onPress={() =>
                      setRequestedPortions((current) =>
                        Math.max(1, Math.min(current, food.portions) - 1)
                      )
                    }
                    style={({ pressed }) => [
                      styles.portionButton,
                      requestedPortions <= 1 && styles.portionButtonDisabled,
                      pressed && styles.pressed,
                    ]}
                  >
                    <Minus size={18} color={Colors.text} strokeWidth={2.5} />
                  </Pressable>
                  <Text
                    accessibilityLabel={`${Math.min(requestedPortions, food.portions)} porsi dipilih`}
                    style={styles.portionCount}
                  >
                    {Math.min(requestedPortions, food.portions)}
                  </Text>
                  <Pressable
                    accessibilityRole="button"
                    accessibilityLabel="Tambah jumlah porsi"
                    accessibilityState={{
                      disabled: requestedPortions >= food.portions,
                    }}
                    disabled={requestedPortions >= food.portions}
                    onPress={() =>
                      setRequestedPortions((current) =>
                        Math.min(food.portions, Math.min(current, food.portions) + 1)
                      )
                    }
                    style={({ pressed }) => [
                      styles.portionButton,
                      requestedPortions >= food.portions && styles.portionButtonDisabled,
                      pressed && styles.pressed,
                    ]}
                  >
                    <Plus size={18} color={Colors.text} strokeWidth={2.5} />
                  </Pressable>
                </View>
              </View>
            )}

          {role === "Penerima" && !isOwner && (
            <PrimaryButton
              label={
                !isActive
                  ? "Akun dinonaktifkan"
                  : verificationStatus !== "verified"
                    ? "Menunggu verifikasi Admin"
                    : hasActiveRequest
                      ? ownActiveRequest?.status === "approved"
                        ? "Permintaan disetujui"
                        : "Menunggu persetujuan donatur"
                      : food.status !== "Tersedia" || food.portions < 1
                        ? "Stok habis"
                        : loading
                          ? "Mengirim..."
                          : "Minta donasi ini"
              }
              onPress={() => void requestFood()}
              disabled={
                !isActive ||
                verificationStatus !== "verified" ||
                hasActiveRequest ||
                loading ||
                food.status !== "Tersedia" ||
                food.portions < 1
              }
              icon={
                requested || food.status !== "Tersedia" || food.portions < 1 ? (
                  <CheckCircle2 size={19} color={Colors.surface} strokeWidth={2.5} />
                ) : undefined
              }
              style={styles.requestButton}
            />
          )}

          {ownActiveRequest &&
            (ownActiveRequest.status === "pending" ||
              ownActiveRequest.status === "approved") && (
              <PrimaryButton
                label={loading ? "Membatalkan..." : "Batalkan permintaan"}
                onPress={() => void cancelRequest()}
                disabled={loading}
                variant="secondary"
                style={styles.requestButton}
              />
            )}

          {isOwner && activeRequest?.status === "pending" && (
            <PrimaryButton
              label={loading ? "Memproses..." : `Setujui permintaan (${activeRequest.requesterName})`}
              onPress={() => void transitionRequest(activeRequest.id, "approved")}
              disabled={loading}
              variant="secondary"
              style={styles.requestButton}
            />
          )}

          {role === "Kurir" && activeRequest?.status === "approved" && (
            <PrimaryButton
              label={
                verificationStatus !== "verified"
                  ? "Menunggu verifikasi Admin"
                  : loading
                    ? "Memproses..."
                    : "Ambil pesanan (Kurir)"
              }
              onPress={() => void transitionRequest(activeRequest.id, "pickup")}
              disabled={loading || verificationStatus !== "verified"}
              style={styles.requestButton}
            />
          )}

          {role === "Kurir" && activeRequest?.status === "pickup" && (
            <PrimaryButton
              label={loading ? "Memproses..." : "Mulai antar pesanan"}
              onPress={() => void transitionRequest(activeRequest.id, "delivery")}
              disabled={loading}
              style={styles.requestButton}
            />
          )}

          {activeRequest &&
            (activeRequest.status === "delivery" || activeRequest.status === "pickup") && (
              <PrimaryButton
                label={loading ? "Menyelesaikan..." : "Tandai donasi selesai"}
                onPress={() => void transitionRequest(activeRequest.id, "completed")}
                disabled={loading}
                variant="secondary"
                style={styles.requestButton}
              />
            )}

          {isOwner && food.status === "Tersedia" && !activeRequest && (
            <PrimaryButton
              label={loading ? "Menghapus..." : "Hapus donasi ini"}
              onPress={() => {
                void deleteDonation(food.id).then(() => goBack());
              }}
              disabled={loading}
              variant="secondary"
              style={styles.requestButton}
            />
          )}

          {Boolean(userId) && !isOwner && (
            <View style={styles.reportSection}>
              {reportSent ? (
                <View style={styles.reportSentBox}>
                  <CheckCircle2 size={16} color={Colors.text} strokeWidth={2.5} />
                  <Text style={styles.reportSentText}>
                    Laporan terkirim dan akan ditinjau oleh Admin.
                  </Text>
                </View>
              ) : (
                <>
                  <Pressable
                    accessibilityRole="button"
                    onPress={() => setReportOpen((prev) => !prev)}
                    style={({ pressed }) => [styles.reportToggle, pressed && styles.pressed]}
                  >
                    <Flag size={15} color={Colors.error} strokeWidth={2.5} />
                    <Text style={styles.reportToggleText}>
                      {reportOpen ? "Tutup form laporan" : "Laporkan donasi ini"}
                    </Text>
                  </Pressable>

                  {reportOpen && (
                    <View style={styles.reportCard}>
                      <Text style={styles.reportTitle}>Alasan laporan</Text>
                      <View style={styles.reportChips}>
                        {reportReasons.map((reason) => {
                          const selected = reportReason === reason;
                          return (
                            <Pressable
                              key={reason}
                              accessibilityRole="radio"
                              accessibilityState={{ checked: selected }}
                              onPress={() => setReportReason(reason)}
                              style={[styles.reportChip, selected && styles.reportChipSelected]}
                            >
                              <Text style={styles.reportChipText}>{reason}</Text>
                            </Pressable>
                          );
                        })}
                      </View>
                      <TextInput
                        value={reportNote}
                        onChangeText={setReportNote}
                        placeholder="Catatan tambahan (opsional)"
                        placeholderTextColor={Colors.textSecondary}
                        multiline
                        style={styles.reportInput}
                      />
                      <PrimaryButton
                        label={reportSubmitting ? "Mengirim laporan..." : "Kirim Laporan"}
                        onPress={() => void handleSubmitReport()}
                        disabled={reportSubmitting}
                        variant="secondary"
                      />
                    </View>
                  )}
                </>
              )}
            </View>
          )}
        </View>
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safe: { flex: 1, backgroundColor: Colors.background },
  container: { paddingBottom: 32 },
  imageWrap: { height: 256, borderBottomWidth: 3, borderBottomColor: Colors.text },
  image: { width: "100%", height: "100%" },
  back: {
    position: "absolute",
    left: 16,
    top: 12,
    width: 46,
    height: 46,
    borderRadius: 6,
    borderWidth: 2,
    borderColor: Colors.text,
    backgroundColor: Colors.surface,
    alignItems: "center",
    justifyContent: "center",
    shadowColor: Colors.text,
    shadowOffset: { width: 2, height: 2 },
    shadowOpacity: 1,
    shadowRadius: 0,
    elevation: 3,
  },
  body: { paddingHorizontal: 20, paddingTop: 18 },
  statusRow: { flexDirection: "row", justifyContent: "space-between", alignItems: "center", gap: 8 },
  categoryBadge: {
    flexDirection: "row",
    alignItems: "center",
    gap: 5,
    backgroundColor: Colors.secondary,
    borderWidth: 1.5,
    borderColor: Colors.text,
    borderRadius: 4,
    paddingHorizontal: 9,
    paddingVertical: 5,
  },
  category: { color: Colors.text, fontSize: 12, fontWeight: "900" },
  statusBadge: {
    backgroundColor: Colors.surface,
    borderWidth: 1.5,
    borderColor: Colors.text,
    borderRadius: 4,
    paddingHorizontal: 9,
    paddingVertical: 5,
  },
  statusBadgeRequested: {
    backgroundColor: Colors.softAmber,
  },
  status: { color: Colors.text, fontSize: 12, fontWeight: "900" },
  name: { marginTop: 14, color: Colors.text, fontSize: 27, fontWeight: "900" },
  donor: { marginTop: 5, color: Colors.textSecondary, fontSize: 14, fontWeight: "600" },
  description: { marginTop: 12, color: Colors.text, lineHeight: 22, fontSize: 14 },
  infoGrid: { marginTop: 18, flexDirection: "row", gap: 10 },
  infoCard: {
    flex: 1,
    minHeight: 78,
    borderRadius: 6,
    backgroundColor: Colors.surface,
    borderWidth: 2,
    borderColor: Colors.text,
    padding: 12,
    justifyContent: "center",
  },
  infoTop: { flexDirection: "row", alignItems: "center", gap: 6 },
  infoLabel: { color: Colors.textSecondary, fontSize: 12, fontWeight: "700" },
  infoValue: { marginTop: 6, color: Colors.text, fontSize: 18, fontWeight: "900" },
  portionSelector: {
    minHeight: 76,
    marginTop: 14,
    padding: 12,
    borderRadius: 6,
    borderWidth: 2,
    borderColor: Colors.text,
    backgroundColor: Colors.surface,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    gap: 12,
  },
  portionCopy: { flex: 1, minWidth: 0 },
  portionTitle: { color: Colors.text, fontSize: 14, fontWeight: "900" },
  portionAvailability: { marginTop: 4, color: Colors.textSecondary, fontSize: 12 },
  portionControls: { flexDirection: "row", alignItems: "center", gap: 8 },
  portionButton: {
    width: 44,
    height: 44,
    borderRadius: 5,
    borderWidth: 2,
    borderColor: Colors.text,
    backgroundColor: Colors.secondary,
    alignItems: "center",
    justifyContent: "center",
  },
  portionButtonDisabled: { opacity: 0.45 },
  portionCount: {
    minWidth: 28,
    color: Colors.text,
    fontSize: 18,
    fontWeight: "900",
    textAlign: "center",
  },
  sectionTitle: { marginTop: 24, marginBottom: 4, color: Colors.text, fontSize: 17, fontWeight: "900" },
  detailRow: {
    minHeight: 52,
    borderBottomWidth: 1,
    borderBottomColor: "#D8D0B8",
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    gap: 12,
  },
  detailLeft: { flexDirection: "row", alignItems: "center", gap: 8 },
  detailLabel: { color: Colors.textSecondary, fontSize: 13, fontWeight: "600" },
  detailValue: {
    flexShrink: 1,
    color: Colors.text,
    fontSize: 13,
    textAlign: "right",
    fontWeight: "800",
  },
  mapButton: {
    minHeight: 52,
    marginTop: 22,
    borderRadius: 6,
    borderWidth: 2,
    borderColor: Colors.text,
    backgroundColor: Colors.secondary,
    paddingHorizontal: 14,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
  },
  mapButtonLeft: { flexDirection: "row", alignItems: "center", gap: 8 },
  mapButtonText: { color: Colors.text, fontWeight: "900", fontSize: 14 },
  requestButton: { marginTop: 14 },
  reportSection: { marginTop: 18 },
  reportToggle: {
    minHeight: 44,
    borderRadius: 6,
    borderWidth: 1.5,
    borderColor: Colors.text,
    backgroundColor: Colors.surface,
    paddingHorizontal: 14,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: 8,
  },
  reportToggleText: { color: Colors.error, fontSize: 13, fontWeight: "900" },
  reportCard: {
    marginTop: 10,
    padding: 14,
    borderRadius: 6,
    borderWidth: 2,
    borderColor: Colors.text,
    backgroundColor: Colors.surface,
    gap: 10,
  },
  reportTitle: { color: Colors.text, fontSize: 13, fontWeight: "900" },
  reportChips: { flexDirection: "row", flexWrap: "wrap", gap: 8 },
  reportChip: {
    minHeight: 38,
    paddingHorizontal: 10,
    borderRadius: 5,
    borderWidth: 1.5,
    borderColor: Colors.text,
    backgroundColor: Colors.background,
    justifyContent: "center",
  },
  reportChipSelected: { backgroundColor: Colors.softAmber },
  reportChipText: { color: Colors.text, fontSize: 12, fontWeight: "800" },
  reportInput: {
    minHeight: 74,
    borderRadius: 5,
    borderWidth: 1.5,
    borderColor: Colors.text,
    backgroundColor: Colors.background,
    paddingHorizontal: 12,
    paddingTop: 10,
    color: Colors.text,
    fontSize: 13,
    textAlignVertical: "top",
  },
  reportSentBox: {
    minHeight: 46,
    paddingHorizontal: 14,
    paddingVertical: 10,
    borderRadius: 6,
    borderWidth: 2,
    borderColor: Colors.text,
    backgroundColor: Colors.secondary,
    flexDirection: "row",
    alignItems: "center",
    gap: 8,
  },
  reportSentText: { flex: 1, color: Colors.text, fontSize: 13, fontWeight: "800" },
  pressed: { opacity: 0.84, transform: [{ translateY: 1 }] },
  empty: { flex: 1, padding: 24, alignItems: "center", justifyContent: "center" },
  emptyTitle: { marginTop: 12, marginBottom: 6, color: Colors.text, fontSize: 20, fontWeight: "900" },
  emptyText: { marginBottom: 20, color: Colors.textSecondary, lineHeight: 20, textAlign: "center" },
  emptyCta: { alignSelf: "stretch" },
});
