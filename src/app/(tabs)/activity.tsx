import { FlatList, Pressable, RefreshControl, StyleSheet, Text, View } from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { router } from "expo-router";
import {
  Check,
  CheckCircle2,
  Package,
  Plus,
  Search,
  Truck,
  XCircle,
} from "lucide-react-native";
import { Colors } from "@/constants/colors";
import { EmptyBasketAsset } from "@/components/VisualAssets";
import { useAppStore } from "@/stores/appStore";
import type { ActivityItem } from "@/types";

const statusConfig: Record<
  ActivityItem["status"],
  { label: string; bg: string; icon: typeof Plus }
> = {
  created: { label: "Dibuat", bg: Colors.secondary, icon: Plus },
  approved: { label: "Disetujui", bg: Colors.lightSage, icon: Check },
  pickup: { label: "Penjemputan", bg: Colors.softAmber, icon: Package },
  delivery: { label: "Diantar", bg: Colors.softAmber, icon: Truck },
  completed: { label: "Selesai", bg: Colors.secondary, icon: CheckCircle2 },
  cancelled: { label: "Dibatalkan", bg: Colors.amber, icon: XCircle },
};

export default function ActivityScreen() {
  const activities = useAppStore((state) => state.activities);
  const syncing = useAppStore((state) => state.syncing);
  const hydrateFromBackend = useAppStore((state) => state.hydrateFromBackend);

  return (
    <SafeAreaView style={styles.safe} edges={["top"]}>
      <View style={styles.container}>
        <Text style={styles.kicker}>PERJALANAN / RIWAYAT</Text>
        <Text style={styles.title}>Aktivitas</Text>
        <Text style={styles.subtitle}>
          Riwayat donasi, permintaan, dan pengantaran akun Anda.
        </Text>
        <FlatList
          data={activities}
          keyExtractor={(item) => item.id}
          showsVerticalScrollIndicator={false}
          contentContainerStyle={styles.list}
          refreshControl={
            <RefreshControl
              refreshing={syncing}
              onRefresh={() => void hydrateFromBackend()}
              tintColor={Colors.text}
            />
          }
          ListEmptyComponent={
            <View style={styles.empty}>
              <EmptyBasketAsset width={116} height={96} />
              <Text style={styles.emptyTitle}>Belum ada aktivitas</Text>
              <Text style={styles.emptyText}>
                Aktivitas donasi dan penjemputan akan tercatat di sini.
              </Text>
              <Pressable
                accessibilityRole="button"
                onPress={() => router.push("/(tabs)/explore")}
                style={styles.emptyButton}
              >
                <Search size={15} color={Colors.text} strokeWidth={2.5} />
                <Text style={styles.emptyButtonText}>Cari donasi</Text>
              </Pressable>
            </View>
          }
          renderItem={({ item, index }) => {
            const config = statusConfig[item.status];
            const StatusIcon = config.icon;
            return (
              <View style={styles.timelineRow}>
                <View style={styles.timelineColumn}>
                  <View style={[styles.dot, { backgroundColor: config.bg }]}>
                    <StatusIcon size={12} color={Colors.text} strokeWidth={2.75} />
                  </View>
                  {index < activities.length - 1 && <View style={styles.line} />}
                </View>
                <View style={styles.card}>
                  <View style={styles.cardTop}>
                    <View style={[styles.badge, { backgroundColor: config.bg }]}>
                      <Text style={styles.badgeText}>{config.label}</Text>
                    </View>
                    <Text style={styles.cardTime}>{item.time}</Text>
                  </View>
                  <Text style={styles.cardTitle}>{item.title}</Text>
                  <Text style={styles.cardDetail}>{item.detail}</Text>
                </View>
              </View>
            );
          }}
        />
      </View>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safe: { flex: 1, backgroundColor: Colors.background },
  container: { flex: 1, paddingHorizontal: 20, paddingTop: 14 },
  kicker: { color: Colors.textSecondary, fontSize: 10, fontWeight: "900", letterSpacing: 1 },
  title: { marginTop: 5, color: Colors.text, fontSize: 27, fontWeight: "900" },
  subtitle: { marginTop: 5, color: Colors.textSecondary, fontSize: 13, lineHeight: 19 },
  list: { paddingTop: 20, paddingBottom: 32, flexGrow: 1 },
  timelineRow: { flexDirection: "row", minHeight: 112 },
  timelineColumn: { width: 32, alignItems: "center" },
  dot: {
    width: 24,
    height: 24,
    marginTop: 14,
    borderRadius: 5,
    borderWidth: 2,
    borderColor: Colors.text,
    alignItems: "center",
    justifyContent: "center",
  },
  line: { flex: 1, width: 2, backgroundColor: Colors.text, marginTop: 4 },
  card: {
    flex: 1,
    minHeight: 94,
    marginLeft: 8,
    marginBottom: 12,
    borderRadius: 6,
    backgroundColor: Colors.surface,
    borderWidth: 2,
    borderColor: Colors.text,
    padding: 14,
  },
  cardTop: { flexDirection: "row", justifyContent: "space-between", alignItems: "center", gap: 8 },
  badge: {
    borderWidth: 1.5,
    borderColor: Colors.text,
    borderRadius: 4,
    paddingHorizontal: 8,
    paddingVertical: 3,
  },
  badgeText: {
    color: Colors.text,
    fontSize: 10,
    fontWeight: "900",
  },
  cardTitle: { marginTop: 9, color: Colors.text, fontSize: 15, fontWeight: "900" },
  cardDetail: { marginTop: 4, color: Colors.textSecondary, fontSize: 12, lineHeight: 18 },
  cardTime: { color: Colors.textSecondary, fontSize: 11, fontWeight: "700" },
  empty: {
    marginTop: 12,
    padding: 22,
    borderRadius: 6,
    borderWidth: 2,
    borderColor: Colors.text,
    backgroundColor: Colors.surface,
    alignItems: "center",
  },
  emptyTitle: { marginTop: 10, color: Colors.text, fontSize: 18, fontWeight: "900" },
  emptyText: { marginTop: 6, color: Colors.textSecondary, lineHeight: 20, textAlign: "center" },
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
});
