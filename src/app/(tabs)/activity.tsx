import { FlatList, StyleSheet, Text, View } from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { Colors } from "@/constants/colors";
import { useAppStore } from "@/stores/appStore";

export default function ActivityScreen() {
  const activities = useAppStore((state) => state.activities);

  return (
    <SafeAreaView style={styles.safe} edges={["top"]}>
      <View style={styles.container}>
        <Text style={styles.title}>Aktivitas</Text>
        <Text style={styles.subtitle}>Riwayat distribusi makanan Anda.</Text>
        <FlatList
          data={activities}
          keyExtractor={(item) => item.id}
          contentContainerStyle={styles.list}
          renderItem={({ item, index }) => (
            <View style={styles.timelineRow}>
              <View style={styles.timelineColumn}>
                <View style={styles.dot} />
                {index < activities.length - 1 && <View style={styles.line} />}
              </View>
              <View style={styles.card}>
                <View style={styles.badge}>
                  <Text style={styles.badgeText}>{item.status}</Text>
                </View>
                <Text style={styles.cardTitle}>{item.title}</Text>
                <Text style={styles.cardDetail}>{item.detail}</Text>
                <Text style={styles.cardTime}>{item.time}</Text>
              </View>
            </View>
          )}
        />
      </View>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safe: { flex: 1, backgroundColor: Colors.background },
  container: { flex: 1, paddingHorizontal: 20, paddingTop: 12 },
  title: { color: Colors.text, fontSize: 25, fontWeight: "900" },
  subtitle: { marginTop: 5, color: Colors.textSecondary, fontSize: 13 },
  list: { paddingTop: 18, paddingBottom: 32 },
  timelineRow: { flexDirection: "row", minHeight: 112 },
  timelineColumn: { width: 24, alignItems: "center" },
  dot: {
    width: 12,
    height: 12,
    marginTop: 20,
    borderRadius: 6,
    backgroundColor: Colors.amber,
  },
  line: { flex: 1, width: 2, backgroundColor: Colors.border },
  card: {
    flex: 1,
    minHeight: 96,
    marginBottom: 12,
    borderRadius: 16,
    backgroundColor: Colors.surface,
    borderWidth: 1,
    borderColor: Colors.border,
    padding: 14,
  },
  badge: {
    alignSelf: "flex-start",
    borderRadius: 7,
    backgroundColor: Colors.lightSage,
    paddingHorizontal: 8,
    paddingVertical: 3,
  },
  badgeText: { color: Colors.primary, fontSize: 9, fontWeight: "800", textTransform: "uppercase" },
  cardTitle: { marginTop: 8, color: Colors.text, fontSize: 15, fontWeight: "800" },
  cardDetail: { marginTop: 4, color: Colors.textSecondary, fontSize: 12 },
  cardTime: { marginTop: 6, color: Colors.textSecondary, fontSize: 11 },
});
