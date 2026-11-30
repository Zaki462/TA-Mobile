import { FlatList, Pressable, ScrollView, StyleSheet, Text, View } from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { router } from "expo-router";
import { Colors } from "@/constants/colors";
import { FoodCard } from "@/components/FoodCard";
import { useAppStore } from "@/stores/appStore";

export default function HomeScreen() {
  const foods = useAppStore((state) => state.foods);
  const role = useAppStore((state) => state.role);
  const userName = useAppStore((state) => state.userName);

  return (
    <SafeAreaView style={styles.safe} edges={["top"]}>
      <ScrollView contentContainerStyle={styles.container} showsVerticalScrollIndicator={false}>
        <View style={styles.header}>
          <View>
            <Text style={styles.greeting}>Selamat datang,</Text>
            <Text style={styles.name}>{userName}</Text>
          </View>
          <Pressable onPress={() => router.push("/(tabs)/profile")} style={styles.avatar}>
            <Text style={styles.avatarText}>{userName.charAt(0).toUpperCase()}</Text>
          </Pressable>
        </View>

        <View style={styles.hero}>
          <View>
            <Text style={styles.heroLabel}>Makanan tersedia</Text>
            <Text style={styles.heroValue}>{foods.length}</Text>
          </View>
          <View style={styles.heroDivider} />
          <View>
            <Text style={styles.heroLabel}>Terselamatkan</Text>
            <Text style={styles.heroValue}>48 porsi</Text>
          </View>
        </View>

        <View style={styles.sectionTitleRow}>
          <View>
            <Text style={styles.sectionTitle}>Tersedia di Sekitar</Text>
            <Text style={styles.sectionSubtitle}>Lokasi demo: Malang</Text>
          </View>
          <Pressable onPress={() => router.push("/(tabs)/explore")}>
            <Text style={styles.seeAll}>Lihat semua</Text>
          </Pressable>
        </View>

        <FlatList
          horizontal
          data={foods}
          keyExtractor={(item) => item.id}
          renderItem={({ item }) => <FoodCard item={item} />}
          showsHorizontalScrollIndicator={false}
          contentContainerStyle={styles.foodList}
        />

        {role === "Donatur" && (
          <Pressable onPress={() => router.push("/donate")} style={styles.quickAction}>
            <View>
              <Text style={styles.quickTitle}>Bagikan makanan surplus</Text>
              <Text style={styles.quickText}>Tambahkan donasi baru</Text>
            </View>
            <Text style={styles.quickPlus}>+</Text>
          </Pressable>
        )}

        <Text style={styles.sectionTitle}>Dampak ZeroWaste</Text>
        <View style={styles.stats}>
          <View style={styles.statCard}>
            <Text style={styles.statValue}>48</Text>
            <Text style={styles.statLabel}>Porsi dibagikan</Text>
          </View>
          <View style={styles.statCard}>
            <Text style={styles.statValue}>12 kg</Text>
            <Text style={styles.statLabel}>Waste dicegah</Text>
          </View>
          <View style={styles.statCard}>
            <Text style={styles.statValue}>19</Text>
            <Text style={styles.statLabel}>Penerima</Text>
          </View>
        </View>
        <Text style={styles.demoNote}>Data statistik ini bersifat simulasi demo.</Text>
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safe: { flex: 1, backgroundColor: Colors.background },
  container: { paddingBottom: 32 },
  header: {
    paddingHorizontal: 20,
    paddingTop: 12,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
  },
  greeting: { color: Colors.textSecondary, fontSize: 14 },
  name: { marginTop: 3, color: Colors.text, fontSize: 21, fontWeight: "800" },
  avatar: {
    width: 46,
    height: 46,
    borderRadius: 23,
    backgroundColor: Colors.primary,
    alignItems: "center",
    justifyContent: "center",
  },
  avatarText: { color: Colors.surface, fontSize: 18, fontWeight: "800" },
  hero: {
    marginHorizontal: 20,
    marginTop: 20,
    padding: 20,
    borderRadius: 22,
    backgroundColor: Colors.primary,
    flexDirection: "row",
    alignItems: "center",
  },
  heroLabel: { color: Colors.lightSage, fontSize: 12 },
  heroValue: { marginTop: 5, color: Colors.surface, fontSize: 23, fontWeight: "900" },
  heroDivider: {
    width: 1,
    height: 48,
    marginHorizontal: 24,
    backgroundColor: "rgba(255,255,255,0.28)",
  },
  sectionTitleRow: {
    marginTop: 24,
    marginHorizontal: 20,
    marginBottom: 12,
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "flex-end",
  },
  sectionTitle: {
    marginHorizontal: 20,
    color: Colors.text,
    fontSize: 19,
    fontWeight: "800",
  },
  sectionSubtitle: { marginTop: 3, color: Colors.textSecondary, fontSize: 12 },
  seeAll: { color: Colors.primary, fontWeight: "700" },
  foodList: { paddingLeft: 20, paddingRight: 8, paddingBottom: 4 },
  quickAction: {
    marginHorizontal: 20,
    marginTop: 20,
    marginBottom: 24,
    minHeight: 76,
    borderRadius: 18,
    backgroundColor: Colors.softAmber,
    paddingHorizontal: 18,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
  },
  quickTitle: { color: Colors.text, fontSize: 16, fontWeight: "800" },
  quickText: { marginTop: 4, color: Colors.textSecondary, fontSize: 12 },
  quickPlus: { color: Colors.text, fontSize: 30, fontWeight: "500" },
  stats: {
    marginHorizontal: 20,
    marginTop: 12,
    flexDirection: "row",
    gap: 8,
  },
  statCard: {
    flex: 1,
    minHeight: 92,
    borderRadius: 16,
    backgroundColor: Colors.surface,
    borderWidth: 1,
    borderColor: Colors.border,
    alignItems: "center",
    justifyContent: "center",
  },
  statValue: { color: Colors.primary, fontSize: 17, fontWeight: "900" },
  statLabel: {
    marginTop: 6,
    color: Colors.textSecondary,
    fontSize: 10,
    textAlign: "center",
  },
  demoNote: {
    marginHorizontal: 20,
    marginTop: 10,
    color: Colors.textSecondary,
    fontSize: 11,
  },
});
