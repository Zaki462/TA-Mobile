import { useState } from "react";
import {
  Alert,
  KeyboardAvoidingView,
  Platform,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  View,
} from "react-native";
import { Image } from "expo-image";
import * as ImagePicker from "expo-image-picker";
import { router } from "expo-router";
import { SafeAreaView } from "react-native-safe-area-context";
import { Colors } from "@/constants/colors";
import { PrimaryButton } from "@/components/PrimaryButton";
import { useAppStore } from "@/stores/appStore";
import type { FoodCategory, FoodItem } from "@/types";

const categories: FoodCategory[] = [
  "Nasi",
  "Roti",
  "Buah",
  "Sayuran",
  "Siap Saji",
  "Snack",
  "Minuman",
];

export default function DonateScreen() {
  const addFood = useAppStore((state) => state.addFood);
  const [name, setName] = useState("");
  const [description, setDescription] = useState("");
  const [portions, setPortions] = useState("5");
  const [category, setCategory] = useState<FoodCategory>("Nasi");
  const [image, setImage] = useState<string | null>(null);

  const pickImage = async () => {
    const permission = await ImagePicker.requestMediaLibraryPermissionsAsync();
    if (!permission.granted) {
      Alert.alert("Izin diperlukan", "Izin galeri diperlukan untuk memilih foto makanan.");
      return;
    }
    const result = await ImagePicker.launchImageLibraryAsync({
      mediaTypes: ["images"],
      allowsEditing: true,
      aspect: [4, 3],
      quality: 0.72,
    });
    if (!result.canceled) setImage(result.assets[0].uri);
  };

  const submit = () => {
    if (!name.trim() || !description.trim()) {
      Alert.alert("Form belum lengkap", "Lengkapi nama dan deskripsi makanan.");
      return;
    }
    const portionCount = Number(portions);
    if (!Number.isFinite(portionCount) || portionCount < 1) {
      Alert.alert("Jumlah porsi tidak valid", "Masukkan angka porsi yang lebih dari 0.");
      return;
    }

    const food: FoodItem = {
      id: `donasi-${Date.now()}`,
      name: name.trim(),
      donor: "Pengguna ZeroWaste",
      category,
      description: description.trim(),
      portions: portionCount,
      image:
        image ??
        "https://images.unsplash.com/photo-1547592180-85f173990554",
      location: "Lokasi pengambilan demo, Malang",
      coordinates: { latitude: -7.9826, longitude: 112.6308 },
      availableAt: "Hari ini",
      pickupDeadline: "Hari ini, 18.00",
      allergens: [],
      status: "Tersedia",
      distanceKm: 0,
    };
    addFood(food);
    Alert.alert("Donasi ditambahkan", "Makanan tersedia untuk penerima.", [
      { text: "OK", onPress: () => router.replace("/(tabs)/home") },
    ]);
  };

  return (
    <SafeAreaView style={styles.safe} edges={["top"]}>
      <KeyboardAvoidingView
        style={{ flex: 1 }}
        behavior={Platform.OS === "ios" ? "padding" : undefined}
      >
        <View style={styles.header}>
          <Pressable onPress={() => router.back()} style={styles.back}>
            <Text style={styles.backText}>‹</Text>
          </Pressable>
          <Text style={styles.title}>Tambah Donasi</Text>
        </View>
        <ScrollView contentContainerStyle={styles.container} keyboardShouldPersistTaps="handled">
          <Pressable onPress={pickImage} style={styles.photo}>
            {image ? (
              <Image source={{ uri: image }} style={styles.photoImage} contentFit="cover" />
            ) : (
              <>
                <Text style={styles.photoIcon}>+</Text>
                <Text style={styles.photoText}>Tambah foto makanan</Text>
              </>
            )}
          </Pressable>

          <Text style={styles.label}>Nama makanan</Text>
          <TextInput
            value={name}
            onChangeText={setName}
            placeholder="Contoh: Nasi kotak ayam"
            placeholderTextColor={Colors.textSecondary}
            style={styles.input}
          />

          <Text style={styles.label}>Kategori</Text>
          <View style={styles.chips}>
            {categories.map((item) => (
              <Pressable
                key={item}
                onPress={() => setCategory(item)}
                style={[styles.chip, category === item && styles.chipSelected]}
              >
                <Text style={[styles.chipText, category === item && styles.chipTextSelected]}>
                  {item}
                </Text>
              </Pressable>
            ))}
          </View>

          <Text style={styles.label}>Deskripsi</Text>
          <TextInput
            value={description}
            onChangeText={setDescription}
            placeholder="Ceritakan kondisi dan isi makanan"
            placeholderTextColor={Colors.textSecondary}
            multiline
            style={[styles.input, styles.textArea]}
          />

          <Text style={styles.label}>Jumlah porsi</Text>
          <TextInput
            value={portions}
            onChangeText={setPortions}
            keyboardType="number-pad"
            style={styles.input}
          />

          <PrimaryButton label="Tambahkan Donasi" onPress={submit} style={styles.submit} />
        </ScrollView>
      </KeyboardAvoidingView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safe: { flex: 1, backgroundColor: Colors.background },
  header: { height: 64, paddingHorizontal: 20, flexDirection: "row", alignItems: "center" },
  back: {
    width: 40,
    height: 40,
    marginRight: 10,
    borderRadius: 20,
    backgroundColor: Colors.surface,
    alignItems: "center",
    justifyContent: "center",
  },
  backText: { color: Colors.text, fontSize: 30, lineHeight: 34 },
  title: { color: Colors.text, fontSize: 20, fontWeight: "900" },
  container: { paddingHorizontal: 20, paddingBottom: 40 },
  photo: {
    height: 180,
    marginBottom: 18,
    borderRadius: 18,
    borderWidth: 1,
    borderColor: Colors.border,
    backgroundColor: Colors.lightSage,
    alignItems: "center",
    justifyContent: "center",
    overflow: "hidden",
  },
  photoImage: { width: "100%", height: "100%" },
  photoIcon: { color: Colors.primary, fontSize: 34, fontWeight: "500" },
  photoText: { marginTop: 8, color: Colors.primary, fontWeight: "800" },
  label: { marginTop: 10, marginBottom: 8, color: Colors.text, fontSize: 13, fontWeight: "800" },
  input: {
    minHeight: 52,
    borderRadius: 14,
    borderWidth: 1,
    borderColor: Colors.border,
    backgroundColor: Colors.surface,
    paddingHorizontal: 14,
    color: Colors.text,
  },
  textArea: { minHeight: 100, paddingTop: 14, textAlignVertical: "top" },
  chips: { flexDirection: "row", flexWrap: "wrap", gap: 8 },
  chip: {
    borderRadius: 12,
    borderWidth: 1,
    borderColor: Colors.border,
    backgroundColor: Colors.surface,
    paddingHorizontal: 11,
    paddingVertical: 9,
  },
  chipSelected: { borderColor: Colors.primary, backgroundColor: Colors.lightSage },
  chipText: { color: Colors.textSecondary, fontSize: 12, fontWeight: "700" },
  chipTextSelected: { color: Colors.primary },
  submit: { marginTop: 22 },
});
