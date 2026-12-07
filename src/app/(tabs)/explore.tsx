import { useMemo, useState } from "react";
import {
  FlatList,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  View,
} from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { RotateCcw, Search, X } from "lucide-react-native";
import { Colors } from "@/constants/colors";
import { FoodCard } from "@/components/FoodCard";
import { CategoryIcon } from "@/components/CategoryIcon";
import { EmptyBasketAsset } from "@/components/VisualAssets";
import { useAppStore } from "@/stores/appStore";
import type { FoodCategory } from "@/types";

const categories: (FoodCategory | "Semua")[] = [
  "Semua",
  "Nasi",
  "Roti",
  "Buah",
  "Sayuran",
  "Siap Saji",
  "Snack",
  "Minuman",
];

export default function ExploreScreen() {
  const foods = useAppStore((state) => state.foods);
  const [query, setQuery] = useState("");
  const [category, setCategory] = useState<FoodCategory | "Semua">("Semua");
  const availableFoods = foods.filter((food) => food.status === "Tersedia");

  const results = useMemo(() => {
    const normalizedQuery = query.trim().toLowerCase();
    return availableFoods.filter((food) => {
      const matchesCategory = category === "Semua" || food.category === category;
      const searchableText = `${food.name} ${food.donor} ${food.category}`.toLowerCase();
      return matchesCategory && searchableText.includes(normalizedQuery);
    });
  }, [availableFoods, category, query]);

  const hasFilters = query.trim().length > 0 || category !== "Semua";
  const resetFilters = () => {
    setQuery("");
    setCategory("Semua");
  };

  return (
    <SafeAreaView style={styles.safe} edges={["top"]}>
      <View style={styles.container}>
        <Text style={styles.kicker}>JELAJAHI / MALANG</Text>
        <Text style={styles.title}>Cari makanan dekatmu.</Text>
        <Text style={styles.subtitle}>Pilih donasi, cek detail, lalu lihat rute penjemputan.</Text>

        <View style={styles.searchWrap}>
          <View style={styles.searchIcon}>
            <Search size={18} color={Colors.textSecondary} strokeWidth={2.25} />
          </View>
          <TextInput
            value={query}
            onChangeText={setQuery}
            placeholder="Nama makanan atau donatur"
            placeholderTextColor={Colors.textSecondary}
            accessibilityLabel="Cari nama makanan, donatur, atau kategori"
            returnKeyType="search"
            style={styles.search}
          />
          {query.length > 0 && (
            <Pressable
              accessibilityRole="button"
              accessibilityLabel="Hapus pencarian"
              onPress={() => setQuery("")}
              style={styles.clearButton}
            >
              <X size={18} color={Colors.text} strokeWidth={2.5} />
            </Pressable>
          )}
        </View>

        <ScrollView
          horizontal
          showsHorizontalScrollIndicator={false}
          contentContainerStyle={styles.categories}
          keyboardShouldPersistTaps="handled"
        >
          {categories.map((item) => {
            const selected = category === item;
            return (
              <Pressable
                key={item}
                accessibilityRole="radio"
                accessibilityState={{ checked: selected }}
                onPress={() => setCategory(item)}
                style={[styles.categoryChip, selected && styles.categorySelected]}
              >
                <CategoryIcon category={item} size={14} color={Colors.text} />
                <Text style={[styles.categoryText, selected && styles.categoryTextSelected]}>
                  {item}
                </Text>
              </Pressable>
            );
          })}
        </ScrollView>

        <Text style={styles.resultCount}>{results.length} donasi ditemukan</Text>
        <FlatList
          data={results}
          keyExtractor={(item) => item.id}
          renderItem={({ item }) => (
            <View style={styles.cardWrap}>
              <FoodCard item={item} variant="list" />
            </View>
          )}
          showsVerticalScrollIndicator={false}
          keyboardShouldPersistTaps="handled"
          contentContainerStyle={styles.list}
          ListEmptyComponent={
            <View style={styles.empty}>
              <EmptyBasketAsset width={116} height={96} />
              <Text style={styles.emptyTitle}>
                {availableFoods.length === 0 ? "Belum ada donasi" : "Belum ada hasil"}
              </Text>
              <Text style={styles.emptyText}>
                {availableFoods.length === 0
                  ? "Donasi yang dibagikan akan muncul di sini."
                  : "Ubah kata pencarian atau pilih kategori lain."}
              </Text>
              {hasFilters && availableFoods.length > 0 && (
                <Pressable
                  accessibilityRole="button"
                  onPress={resetFilters}
                  style={styles.resetButton}
                >
                  <RotateCcw size={15} color={Colors.text} strokeWidth={2.5} />
                  <Text style={styles.resetText}>Reset filter</Text>
                </Pressable>
              )}
            </View>
          }
        />
      </View>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safe: { flex: 1, backgroundColor: Colors.background },
  container: { flex: 1, paddingHorizontal: 20, paddingTop: 14 },
  kicker: { color: Colors.textSecondary, fontSize: 11, fontWeight: "900", letterSpacing: 1 },
  title: { marginTop: 6, color: Colors.text, fontSize: 27, fontWeight: "900" },
  subtitle: { marginTop: 6, color: Colors.textSecondary, fontSize: 13, lineHeight: 19 },
  searchWrap: {
    minHeight: 52,
    marginTop: 16,
    marginBottom: 12,
    borderRadius: 6,
    borderWidth: 2,
    borderColor: Colors.text,
    backgroundColor: Colors.surface,
    flexDirection: "row",
    alignItems: "center",
  },
  searchIcon: {
    paddingLeft: 14,
    paddingRight: 4,
    justifyContent: "center",
    alignItems: "center",
  },
  search: { flex: 1, minWidth: 0, height: 48, paddingHorizontal: 8, color: Colors.text, fontSize: 14 },
  clearButton: {
    width: 46,
    height: 46,
    alignItems: "center",
    justifyContent: "center",
  },
  categories: { gap: 8, paddingVertical: 4, paddingRight: 20 },
  categoryChip: {
    minHeight: 42,
    paddingHorizontal: 12,
    borderRadius: 5,
    borderWidth: 2,
    borderColor: Colors.text,
    backgroundColor: Colors.surface,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: 6,
  },
  categorySelected: { backgroundColor: Colors.secondary },
  categoryText: { color: Colors.text, fontSize: 12, fontWeight: "700" },
  categoryTextSelected: { fontWeight: "900" },
  resultCount: {
    marginTop: 14,
    marginBottom: 10,
    color: Colors.textSecondary,
    fontSize: 12,
    fontWeight: "800",
  },
  list: { paddingBottom: 28 },
  cardWrap: { marginBottom: 14 },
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
  resetButton: {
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
  resetText: { color: Colors.text, fontSize: 13, fontWeight: "900" },
});
