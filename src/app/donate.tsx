import { useCallback, useEffect, useState } from "react";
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
import * as Location from "expo-location";
import { router } from "expo-router";
import { SafeAreaView } from "react-native-safe-area-context";
import {
  AlertCircle,
  Camera,
  CheckCircle2,
  ChevronLeft,
  Image as ImageIcon,
  LocateFixed,
  MapPin,
} from "lucide-react-native";
import { Colors } from "@/constants/colors";
import { CategoryIcon } from "@/components/CategoryIcon";
import LocationPickerMap from "@/components/LocationPickerMap";
import { PrimaryButton } from "@/components/PrimaryButton";
import { ShareFoodAsset } from "@/components/VisualAssets";
import { demoLocation } from "@/data/foods";
import { useAppStore } from "@/stores/appStore";
import type { Coordinates, FoodCategory } from "@/types";

const categories: FoodCategory[] = [
  "Nasi",
  "Roti",
  "Buah",
  "Sayuran",
  "Siap Saji",
  "Snack",
  "Minuman",
];

const allergenOptions = ["Kacang", "Sambal", "Gluten", "Susu", "Telur", "Seafood", "Kedelai"];

export default function DonateScreen() {
  const createDonation = useAppStore((state) => state.createDonation);
  const loading = useAppStore((state) => state.loading);
  const role = useAppStore((state) => state.role);
  const verificationStatus = useAppStore((state) => state.verificationStatus);
  const isActive = useAppStore((state) => state.isActive);
  const storeLocation = useAppStore((state) => state.currentLocation);
  const setStoreLocation = useAppStore((state) => state.setLocation);
  const [name, setName] = useState("");
  const [description, setDescription] = useState("");
  const [portions, setPortions] = useState("5");
  const [category, setCategory] = useState<FoodCategory>("Nasi");
  const [selectedAllergens, setSelectedAllergens] = useState<string[]>([]);
  const [image, setImage] = useState<string | null>(null);
  const [coordinates, setCoordinates] = useState<Coordinates>(storeLocation ?? demoLocation);
  const [locationLabel, setLocationLabel] = useState("Titik Ambil");
  const [locationAddress, setLocationAddress] = useState("");
  const [locating, setLocating] = useState(false);
  const [showMapPicker, setShowMapPicker] = useState(false);
  const [feedback, setFeedback] = useState<{
    type: "error" | "success";
    title: string;
    message: string;
  } | null>(null);

  const fillAddressFromCoords = useCallback(async (coords: Coordinates) => {
    if (Platform.OS === "web") return;
    try {
      const [place] = await Location.reverseGeocodeAsync(coords);
      if (!place) return;
      const parts = [
        place.street ?? place.name,
        place.district ?? place.subregion,
        place.city ?? place.region,
      ].filter((part): part is string => Boolean(part && part.trim()));
      if (parts.length > 0) {
        setLocationAddress(parts.join(", "));
      }
    } catch {
      // Abaikan jika reverse geocode tidak tersedia
    }
  }, []);

  const fetchCurrentLocation = useCallback(async () => {
    setLocating(true);
    try {
      const permission = await Location.requestForegroundPermissionsAsync();
      if (permission.status !== "granted") {
        Alert.alert(
          "Izin lokasi diperlukan",
          "Izinkan akses lokasi atau pilih titik pengambilan langsung di peta."
        );
        return;
      }
      const pos = await Location.getCurrentPositionAsync({
        accuracy: Location.Accuracy.High,
      });
      const nextCoords: Coordinates = {
        latitude: pos.coords.latitude,
        longitude: pos.coords.longitude,
      };
      setCoordinates(nextCoords);
      setStoreLocation(nextCoords);
      await fillAddressFromCoords(nextCoords);
    } catch {
      Alert.alert(
        "Lokasi belum terbaca",
        "Pastikan GPS aktif atau tentukan titik pengambilan langsung di peta."
      );
    } finally {
      setLocating(false);
    }
  }, [fillAddressFromCoords, setStoreLocation]);

  useEffect(() => {
    let active = true;
    void (async () => {
      try {
        const permission = await Location.requestForegroundPermissionsAsync();
        if (!active || permission.status !== "granted") return;
        const pos = await Location.getCurrentPositionAsync({
          accuracy: Location.Accuracy.High,
        });
        if (!active) return;
        const nextCoords: Coordinates = {
          latitude: pos.coords.latitude,
          longitude: pos.coords.longitude,
        };
        setCoordinates(nextCoords);
        setStoreLocation(nextCoords);
        await fillAddressFromCoords(nextCoords);
      } catch {
        // Biarkan pengguna memilih lokasi secara manual jika GPS belum tersedia
      }
    })();
    return () => {
      active = false;
    };
  }, [fillAddressFromCoords, setStoreLocation]);

  const goBack = () => {
    if (router.canGoBack()) {
      router.back();
      return;
    }
    router.replace("/(tabs)/home");
  };

  const pickImage = async () => {
    try {
      const permission = await ImagePicker.requestMediaLibraryPermissionsAsync();
      if (!permission.granted) {
        Alert.alert("Izin galeri diperlukan", "Izinkan akses galeri untuk memilih foto makanan.");
        return;
      }
      const result = await ImagePicker.launchImageLibraryAsync({
        mediaTypes: ["images"],
        allowsEditing: true,
        aspect: [4, 3],
        quality: 0.72,
      });
      if (!result.canceled) setImage(result.assets[0].uri);
    } catch {
      Alert.alert("Foto tidak terbuka", "Coba pilih foto dari galeri sekali lagi.");
    }
  };

  const takePhoto = async () => {
    try {
      const permission = await ImagePicker.requestCameraPermissionsAsync();
      if (!permission.granted) {
        Alert.alert("Izin kamera diperlukan", "Izinkan akses kamera untuk mengambil foto makanan.");
        return;
      }
      const result = await ImagePicker.launchCameraAsync({
        mediaTypes: ["images"],
        allowsEditing: true,
        aspect: [4, 3],
        quality: 0.72,
      });
      if (!result.canceled) setImage(result.assets[0].uri);
    } catch {
      Alert.alert("Kamera tidak terbuka", "Pastikan perangkat memiliki kamera yang aktif lalu coba lagi.");
    }
  };

  const choosePhotoSource = () => {
    if (Platform.OS === "web") {
      void pickImage();
      return;
    }
    Alert.alert("Foto makanan", "Pilih sumber foto untuk donasi Anda.", [
      { text: "Ambil Foto", onPress: () => void takePhoto() },
      { text: "Pilih dari Galeri", onPress: () => void pickImage() },
      { text: "Batal", style: "cancel" },
    ]);
  };

  const submit = async () => {
    setFeedback(null);
    if (!name.trim() || !description.trim()) {
      setFeedback({
        type: "error",
        title: "Form belum lengkap",
        message: "Isi nama dan deskripsi makanan terlebih dahulu.",
      });
      return;
    }
    const portionCount = Number(portions);
    if (!Number.isFinite(portionCount) || portionCount < 1) {
      setFeedback({
        type: "error",
        title: "Jumlah porsi tidak valid",
        message: "Masukkan jumlah porsi minimal 1.",
      });
      return;
    }

    try {
      await createDonation({
        name: name.trim(),
        category,
        description: description.trim(),
        portions: portionCount,
        imageUri: image ?? "https://images.unsplash.com/photo-1547592180-85f173990554",
        locationLabel: locationLabel.trim() || "Titik Ambil",
        locationAddress: locationAddress.trim() || "Malang, Jawa Timur",
        coordinates,
        allergens: selectedAllergens,
      });
      if (Platform.OS === "web") {
        setFeedback({
          type: "success",
          title: "Donasi ditambahkan",
          message: "Donasi berhasil disimpan dan tersedia di daftar.",
        });
        return;
      }
      Alert.alert("Donasi ditambahkan", "Donasi berhasil disimpan dan tersedia di daftar.", [
        { text: "Lihat donasi", onPress: () => router.replace("/(tabs)/home") },
      ]);
    } catch (err) {
      setFeedback({
        type: "error",
        title: "Gagal menyimpan donasi",
        message: err instanceof Error ? err.message : "Periksa koneksi Anda lalu coba lagi.",
      });
    }
  };

  const canDonate =
    isActive && verificationStatus === "verified" && (role === "Donatur" || role === "Admin");

  if (!canDonate) {
    return (
      <SafeAreaView style={styles.safe} edges={["top"]}>
        <View style={styles.header}>
          <Pressable
            accessibilityRole="button"
            accessibilityLabel="Kembali"
            onPress={goBack}
            style={({ pressed }) => [styles.back, pressed && styles.pressed]}
          >
            <ChevronLeft size={24} color={Colors.text} strokeWidth={2.5} />
          </Pressable>
          <View>
            <Text style={styles.kicker}>BAGIKAN / MALANG</Text>
            <Text style={styles.title}>Tambah donasi</Text>
          </View>
        </View>
        <View style={styles.container}>
          <View style={[styles.feedback, styles.feedbackError]}>
            <View style={styles.feedbackHeader}>
              <AlertCircle size={18} color={Colors.error} strokeWidth={2.5} />
              <Text style={styles.feedbackTitle}>Akses donasi dibatasi</Text>
            </View>
            <Text style={styles.feedbackMessage}>
              {!isActive
                ? "Akun Anda sedang dinonaktifkan oleh Admin."
                : verificationStatus !== "verified"
                  ? "Akun Anda masih menunggu verifikasi Admin sebelum dapat menambahkan donasi."
                  : "Hanya akun Donatur terverifikasi yang dapat menambahkan donasi."}
            </Text>
          </View>
        </View>
      </SafeAreaView>
    );
  }

  return (
    <SafeAreaView style={styles.safe} edges={["top"]}>
      <KeyboardAvoidingView
        style={styles.keyboard}
        behavior={Platform.OS === "ios" ? "padding" : undefined}
      >
        <View style={styles.header}>
          <Pressable
            accessibilityRole="button"
            accessibilityLabel="Kembali"
            onPress={goBack}
            style={({ pressed }) => [styles.back, pressed && styles.pressed]}
          >
            <ChevronLeft size={24} color={Colors.text} strokeWidth={2.5} />
          </Pressable>
          <View>
            <Text style={styles.kicker}>BAGIKAN / MALANG</Text>
            <Text style={styles.title}>Tambah donasi</Text>
          </View>
        </View>
        <ScrollView
          contentContainerStyle={styles.container}
          keyboardShouldPersistTaps="handled"
          showsVerticalScrollIndicator={false}
        >
          <Pressable
            accessibilityRole="button"
            accessibilityLabel={image ? "Ganti foto makanan" : "Tambah foto makanan"}
            onPress={choosePhotoSource}
            style={({ pressed }) => [styles.photo, pressed && styles.pressed]}
          >
            {image ? (
              <>
                <Image
                  source={{ uri: image }}
                  style={styles.photoImage}
                  contentFit="cover"
                  accessible={false}
                />
                <View style={styles.changePhotoBadge}>
                  <Camera size={14} color={Colors.text} strokeWidth={2.5} />
                  <Text style={styles.changePhotoText}>Ganti foto</Text>
                </View>
              </>
            ) : (
              <View style={styles.photoPlaceholder}>
                <ShareFoodAsset width={68} height={68} />
                <View style={styles.photoCopy}>
                  <View style={styles.photoTitleRow}>
                    <Camera size={16} color={Colors.text} strokeWidth={2.5} />
                    <Text style={styles.photoText}>Tambah foto makanan</Text>
                  </View>
                  <Text style={styles.photoHint}>
                    Ambil langsung dengan kamera atau pilih dari galeri
                  </Text>
                </View>
              </View>
            )}
          </Pressable>

          <View style={styles.photoActions}>
            <Pressable
              accessibilityRole="button"
              onPress={() => void takePhoto()}
              style={({ pressed }) => [styles.photoActionBtn, pressed && styles.pressed]}
            >
              <Camera size={16} color={Colors.text} strokeWidth={2.5} />
              <Text style={styles.photoActionText}>Ambil Foto</Text>
            </Pressable>
            <Pressable
              accessibilityRole="button"
              onPress={() => void pickImage()}
              style={({ pressed }) => [styles.photoActionBtn, pressed && styles.pressed]}
            >
              <ImageIcon size={16} color={Colors.text} strokeWidth={2.5} />
              <Text style={styles.photoActionText}>Pilih Galeri</Text>
            </Pressable>
          </View>

          <Text style={styles.label}>Nama makanan</Text>
          <TextInput
            value={name}
            onChangeText={(value) => {
              setName(value);
              setFeedback(null);
            }}
            placeholder="Contoh: Nasi kotak ayam"
            placeholderTextColor={Colors.textSecondary}
            accessibilityLabel="Nama makanan"
            returnKeyType="next"
            style={styles.input}
          />

          <Text style={styles.label}>Kategori</Text>
          <View style={styles.chips}>
            {categories.map((item) => {
              const selected = category === item;
              return (
                <Pressable
                  key={item}
                  accessibilityRole="radio"
                  accessibilityState={{ checked: selected }}
                  onPress={() => {
                    setCategory(item);
                    setFeedback(null);
                  }}
                  style={[styles.chip, selected && styles.chipSelected]}
                >
                  <CategoryIcon category={item} size={14} color={Colors.text} />
                  <Text style={[styles.chipText, selected && styles.chipTextSelected]}>
                    {item}
                  </Text>
                </Pressable>
              );
            })}
          </View>

          <Text style={styles.label}>Deskripsi</Text>
          <TextInput
            value={description}
            onChangeText={(value) => {
              setDescription(value);
              setFeedback(null);
            }}
            placeholder="Ceritakan kondisi dan isi makanan"
            placeholderTextColor={Colors.textSecondary}
            accessibilityLabel="Deskripsi makanan"
            multiline
            style={[styles.input, styles.textArea]}
          />

          <Text style={styles.label}>Alergen (opsional)</Text>
          <View style={styles.chips}>
            {allergenOptions.map((item) => {
              const selected = selectedAllergens.includes(item);
              return (
                <Pressable
                  key={item}
                  accessibilityRole="checkbox"
                  accessibilityState={{ checked: selected }}
                  onPress={() => {
                    setSelectedAllergens((prev) =>
                      prev.includes(item) ? prev.filter((a) => a !== item) : [...prev, item]
                    );
                  }}
                  style={[styles.chip, selected && styles.chipSelected]}
                >
                  <Text style={[styles.chipText, selected && styles.chipTextSelected]}>
                    {item}
                  </Text>
                </Pressable>
              );
            })}
          </View>

          <Text style={styles.label}>Jumlah porsi</Text>
          <TextInput
            value={portions}
            onChangeText={(value) => {
              setPortions(value);
              setFeedback(null);
            }}
            accessibilityLabel="Jumlah porsi"
            keyboardType="number-pad"
            style={styles.input}
          />

          <Text style={styles.label}>Lokasi penjemputan</Text>
          <View style={styles.locationActions}>
            <Pressable
              accessibilityRole="button"
              disabled={locating}
              onPress={() => void fetchCurrentLocation()}
              style={({ pressed }) => [styles.locationBtn, pressed && styles.pressed]}
            >
              <LocateFixed size={15} color={Colors.text} strokeWidth={2.5} />
              <Text style={styles.locationBtnText}>
                {locating ? "Mencari GPS..." : "Lokasi Sekarang"}
              </Text>
            </Pressable>
            <Pressable
              accessibilityRole="button"
              onPress={() => setShowMapPicker((prev) => !prev)}
              style={({ pressed }) => [
                styles.locationBtn,
                showMapPicker && styles.locationBtnActive,
                pressed && styles.pressed,
              ]}
            >
              <MapPin size={15} color={Colors.text} strokeWidth={2.5} />
              <Text style={styles.locationBtnText}>
                {showMapPicker ? "Tutup Peta" : "Pilih di Peta"}
              </Text>
            </Pressable>
          </View>

          {showMapPicker && (
            <View style={styles.mapPickerWrap}>
              <LocationPickerMap
                value={coordinates}
                onChange={(next) => {
                  setCoordinates(next);
                  setStoreLocation(next);
                  void fillAddressFromCoords(next);
                }}
              />
              <Text style={styles.coordsText}>
                Ketuk peta atau geser pin · {coordinates.latitude.toFixed(5)},{" "}
                {coordinates.longitude.toFixed(5)}
              </Text>
            </View>
          )}

          <TextInput
            value={locationLabel}
            onChangeText={setLocationLabel}
            placeholder="Label lokasi (mis. Depan Toko / Rumah)"
            placeholderTextColor={Colors.textSecondary}
            accessibilityLabel="Label lokasi penjemputan"
            style={styles.input}
          />
          <TextInput
            value={locationAddress}
            onChangeText={setLocationAddress}
            placeholder="Alamat penjemputan"
            placeholderTextColor={Colors.textSecondary}
            accessibilityLabel="Alamat penjemputan"
            style={[styles.input, styles.addressInput]}
          />
          {!showMapPicker && (
            <Text style={styles.demoNote}>
              Titik koordinat: {coordinates.latitude.toFixed(5)}, {coordinates.longitude.toFixed(5)}
            </Text>
          )}

          {feedback && (
            <View
              style={[
                styles.feedback,
                feedback.type === "error" ? styles.feedbackError : styles.feedbackSuccess,
              ]}
            >
              <View style={styles.feedbackHeader}>
                {feedback.type === "error" ? (
                  <AlertCircle size={18} color={Colors.error} strokeWidth={2.5} />
                ) : (
                  <CheckCircle2 size={18} color={Colors.text} strokeWidth={2.5} />
                )}
                <Text style={styles.feedbackTitle} accessibilityLiveRegion="polite">
                  {feedback.title}
                </Text>
              </View>
              <Text style={styles.feedbackMessage}>{feedback.message}</Text>
              {feedback.type === "success" && (
                <Pressable
                  accessibilityRole="button"
                  onPress={() => router.replace("/(tabs)/home")}
                  style={styles.feedbackAction}
                >
                  <Text style={styles.feedbackActionText}>Lihat donasi</Text>
                </Pressable>
              )}
            </View>
          )}
          {feedback?.type !== "success" && (
            <PrimaryButton
              label={loading ? "Menyimpan donasi..." : "Bagikan donasi"}
              onPress={() => void submit()}
              disabled={loading}
              style={styles.submit}
            />
          )}
        </ScrollView>
      </KeyboardAvoidingView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safe: { flex: 1, backgroundColor: Colors.background },
  keyboard: { flex: 1 },
  header: {
    minHeight: 70,
    paddingHorizontal: 20,
    flexDirection: "row",
    alignItems: "center",
  },
  back: {
    width: 46,
    height: 46,
    marginRight: 12,
    borderRadius: 6,
    borderWidth: 2,
    borderColor: Colors.text,
    backgroundColor: Colors.surface,
    alignItems: "center",
    justifyContent: "center",
  },
  kicker: { color: Colors.textSecondary, fontSize: 10, fontWeight: "900", letterSpacing: 1 },
  title: { marginTop: 3, color: Colors.text, fontSize: 21, fontWeight: "900" },
  container: { paddingHorizontal: 20, paddingBottom: 40 },
  photo: {
    height: 156,
    marginTop: 6,
    marginBottom: 14,
    borderRadius: 6,
    borderWidth: 2,
    borderColor: Colors.text,
    backgroundColor: Colors.secondary,
    alignItems: "center",
    justifyContent: "center",
    overflow: "hidden",
  },
  photoImage: { width: "100%", height: "100%" },
  changePhotoBadge: {
    position: "absolute",
    right: 10,
    bottom: 10,
    flexDirection: "row",
    alignItems: "center",
    gap: 5,
    backgroundColor: Colors.surface,
    borderWidth: 2,
    borderColor: Colors.text,
    borderRadius: 5,
    paddingHorizontal: 10,
    paddingVertical: 6,
  },
  changePhotoText: { color: Colors.text, fontSize: 12, fontWeight: "900" },
  photoPlaceholder: {
    flexDirection: "row",
    alignItems: "center",
    paddingHorizontal: 18,
    gap: 14,
  },
  photoCopy: { flex: 1, minWidth: 0 },
  photoTitleRow: { flexDirection: "row", alignItems: "center", gap: 6 },
  photoText: { color: Colors.text, fontWeight: "900", fontSize: 15 },
  photoHint: { marginTop: 4, color: Colors.textSecondary, fontSize: 12, lineHeight: 17 },
  photoActions: { flexDirection: "row", gap: 10, marginBottom: 8 },
  photoActionBtn: {
    flex: 1,
    minHeight: 44,
    borderRadius: 6,
    borderWidth: 2,
    borderColor: Colors.text,
    backgroundColor: Colors.surface,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: 7,
  },
  photoActionText: { color: Colors.text, fontSize: 13, fontWeight: "900" },
  label: { marginTop: 12, marginBottom: 7, color: Colors.text, fontSize: 13, fontWeight: "900" },
  input: {
    minHeight: 52,
    borderRadius: 6,
    borderWidth: 2,
    borderColor: Colors.text,
    backgroundColor: Colors.surface,
    paddingHorizontal: 14,
    color: Colors.text,
    fontSize: 14,
  },
  textArea: { minHeight: 100, paddingTop: 14, textAlignVertical: "top" },
  chips: { flexDirection: "row", flexWrap: "wrap", gap: 8 },
  chip: {
    minHeight: 42,
    borderRadius: 5,
    borderWidth: 2,
    borderColor: Colors.text,
    backgroundColor: Colors.surface,
    paddingHorizontal: 11,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: 6,
  },
  chipSelected: { backgroundColor: Colors.secondary },
  chipText: { color: Colors.text, fontSize: 12, fontWeight: "700" },
  chipTextSelected: { fontWeight: "900" },
  demoNote: { marginTop: 8, color: Colors.textSecondary, fontSize: 12, lineHeight: 18 },
  locationActions: { flexDirection: "row", gap: 10, marginBottom: 10 },
  locationBtn: {
    flex: 1,
    minHeight: 44,
    borderRadius: 6,
    borderWidth: 2,
    borderColor: Colors.text,
    backgroundColor: Colors.surface,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: 6,
  },
  locationBtnActive: { backgroundColor: Colors.secondary },
  locationBtnText: { color: Colors.text, fontSize: 12, fontWeight: "900" },
  mapPickerWrap: { marginBottom: 10, gap: 6 },
  coordsText: { color: Colors.textSecondary, fontSize: 11, fontWeight: "700" },
  addressInput: { marginTop: 8 },
  feedback: {
    marginTop: 16,
    padding: 14,
    borderRadius: 6,
    borderWidth: 2,
    borderColor: Colors.text,
    backgroundColor: Colors.surface,
  },
  feedbackError: { borderColor: Colors.error },
  feedbackSuccess: { backgroundColor: Colors.secondary },
  feedbackHeader: { flexDirection: "row", alignItems: "center", gap: 8 },
  feedbackTitle: { color: Colors.text, fontSize: 14, fontWeight: "900" },
  feedbackMessage: { marginTop: 5, color: Colors.text, fontSize: 13, lineHeight: 19 },
  feedbackAction: {
    minHeight: 44,
    alignSelf: "flex-start",
    justifyContent: "center",
    marginTop: 10,
    paddingHorizontal: 12,
    borderRadius: 5,
    borderWidth: 2,
    borderColor: Colors.text,
    backgroundColor: Colors.surface,
  },
  feedbackActionText: { color: Colors.text, fontWeight: "900" },
  submit: { marginTop: 18 },
  pressed: { opacity: 0.86, transform: [{ translateY: 1 }] },
});
