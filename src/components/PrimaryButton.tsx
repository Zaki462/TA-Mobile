import { Pressable, StyleSheet, Text, ViewStyle } from "react-native";
import { Colors } from "@/constants/colors";

type Props = {
  label: string;
  onPress: () => void;
  variant?: "primary" | "secondary";
  style?: ViewStyle;
};

export function PrimaryButton({
  label,
  onPress,
  variant = "primary",
  style,
}: Props) {
  return (
    <Pressable
      accessibilityRole="button"
      onPress={onPress}
      style={({ pressed }) => [
        styles.button,
        variant === "secondary" && styles.secondary,
        pressed && styles.pressed,
        style,
      ]}
    >
      <Text style={[styles.label, variant === "secondary" && styles.secondaryLabel]}>
        {label}
      </Text>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  button: {
    minHeight: 52,
    borderRadius: 16,
    backgroundColor: Colors.primary,
    alignItems: "center",
    justifyContent: "center",
  },
  secondary: {
    backgroundColor: Colors.softAmber,
  },
  pressed: {
    opacity: 0.82,
  },
  label: {
    color: Colors.surface,
    fontSize: 16,
    fontWeight: "700",
  },
  secondaryLabel: {
    color: Colors.text,
  },
});
