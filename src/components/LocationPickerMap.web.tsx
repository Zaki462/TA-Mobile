import { StyleSheet, Text, TextInput, View } from "react-native";
import { Colors } from "@/constants/colors";
import type { LocationPickerMapProps } from "@/components/LocationPickerMap";

export default function LocationPickerMap({ value, onChange }: LocationPickerMapProps) {
  const updateCoord = (key: "latitude" | "longitude", raw: string) => {
    const parsed = Number(raw);
    if (Number.isFinite(parsed)) {
      onChange({ ...value, [key]: parsed });
    }
  };

  return (
    <View style={styles.wrap}>
      <Text style={styles.hint}>
        Peta interaktif berjalan di Android & iOS. Anda dapat menyesuaikan koordinat secara manual di bawah:
      </Text>
      <View style={styles.row}>
        <View style={styles.col}>
          <Text style={styles.label}>Latitude</Text>
          <TextInput
            defaultValue={String(value.latitude)}
            onChangeText={(text) => updateCoord("latitude", text)}
            keyboardType="numeric"
            style={styles.input}
          />
        </View>
        <View style={styles.col}>
          <Text style={styles.label}>Longitude</Text>
          <TextInput
            defaultValue={String(value.longitude)}
            onChangeText={(text) => updateCoord("longitude", text)}
            keyboardType="numeric"
            style={styles.input}
          />
        </View>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  wrap: {
    padding: 12,
    borderRadius: 6,
    borderWidth: 2,
    borderColor: Colors.text,
    backgroundColor: Colors.surface,
    gap: 10,
  },
  hint: { color: Colors.textSecondary, fontSize: 12, lineHeight: 17 },
  row: { flexDirection: "row", gap: 10 },
  col: { flex: 1, gap: 4 },
  label: { color: Colors.text, fontSize: 11, fontWeight: "800" },
  input: {
    minHeight: 42,
    borderRadius: 5,
    borderWidth: 1.5,
    borderColor: Colors.text,
    backgroundColor: Colors.background,
    paddingHorizontal: 10,
    color: Colors.text,
    fontSize: 13,
  },
});
