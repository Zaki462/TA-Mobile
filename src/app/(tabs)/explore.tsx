import { useEffect, useMemo, useState } from "react";
import { FlatList, RefreshControl, StyleSheet, Text, TextInput, View } from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { debounceTime, distinctUntilChanged, map, of, Subject, switchMap } from "rxjs";
import { Colors } from "@/constants/colors";
import { FoodCard } from "@/components/FoodCard";
import { useAppStore } from "@/stores/appStore";

export default function ExploreScreen() {
  const foods = useAppStore((state) => state.foods);
  const [query, setQuery] = useState("");
  const [searched, setSearched] = useState(foods);
  const [refreshing, setRefreshing] = useState(false);

  const search$ = useMemo(() => new Subject<string>(), []);

  useEffect(() => {
    const subscription = search$
      .pipe(
        debounceTime(280),
        distinctUntilChanged(),
        map((value) => value.trim().toLowerCase()),
        switchMap((value) => {
          if (!value) return of(foods);
          return of(
            foods.filter((food) =>
              `${food.name} ${food.donor} ${food.category}`
                .toLowerCase()
                .includes(value)
            )
          );
        })
      )
      .subscribe(setSearched);
    search$.next(query);
    return () => subscription.unsubscribe();
  }, [foods, query, search$]);

  const onRefresh = () => {
    setRefreshing(true);
    setTimeout(() => setRefreshing(false), 700);
  };

  return (
    <SafeAreaView style={styles.safe} edges={["top"]}>
      <View style={styles.container}>
        <Text style={styles.title}>Temukan Makanan</Text>
        <Text style={styles.subtitle}>Cari berdasarkan nama, donatur, atau kategori.</Text>
        <TextInput
          value={query}
          onChangeText={(value) => {
            setQuery(value);
            search$.next(value);
          }}
          placeholder="Cari makanan..."
          placeholderTextColor={Colors.textSecondary}
          style={styles.search}
        />
        {searched.length > 0 ? (
          <FlatList
            data={searched}
            keyExtractor={(item) => item.id}
            numColumns={2}
            columnWrapperStyle={styles.row}
            renderItem={({ item }) => (
              <View style={styles.cardWrap}>
                <FoodCard item={item} />
              </View>
            )}
            refreshControl={<RefreshControl refreshing={refreshing} onRefresh={onRefresh} />}
            contentContainerStyle={styles.list}
          />
        ) : (
          <View style={styles.empty}>
            <Text style={styles.emptyTitle}>Tidak ada hasil</Text>
            <Text style={styles.emptyText}>Coba kata kunci atau kategori lain.</Text>
          </View>
        )}
      </View>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safe: { flex: 1, backgroundColor: Colors.background },
  container: { flex: 1, paddingHorizontal: 20, paddingTop: 12 },
  title: { color: Colors.text, fontSize: 25, fontWeight: "900" },
  subtitle: { marginTop: 5, color: Colors.textSecondary, fontSize: 13 },
  search: {
    height: 52,
    marginTop: 18,
    marginBottom: 12,
    borderRadius: 16,
    borderWidth: 1,
    borderColor: Colors.border,
    backgroundColor: Colors.surface,
    paddingHorizontal: 16,
    color: Colors.text,
  },
  list: { paddingBottom: 24 },
  row: { justifyContent: "space-between" },
  cardWrap: { width: "48%", marginBottom: 12 },
  empty: { flex: 1, alignItems: "center", justifyContent: "center" },
  emptyTitle: { color: Colors.text, fontSize: 18, fontWeight: "800" },
  emptyText: { marginTop: 6, color: Colors.textSecondary },
});
