import { StyleSheet, Text, View } from "react-native";
import { Colors } from "@/constants/colors";
import type { FoodMapCanvasProps } from "@/components/FoodMapCanvas";

export default function FoodMapCanvas(_props: FoodMapCanvasProps) {
  return (
    <View style={styles.fallback}>
      <Text style={styles.title}>Peta tersedia di Android dan iOS.</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  fallback: {
    flex: 1,
    margin: 20,
    padding: 18,
    borderWidth: 2,
    borderColor: Colors.text,
    backgroundColor: Colors.surface,
    justifyContent: "center",
  },
  title: { color: Colors.text, fontWeight: "800" },
});
