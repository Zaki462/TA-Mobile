import { useState } from "react";
import { Pressable, ScrollView, StyleSheet, Text, View } from "react-native";
import { router } from "expo-router";
import { SafeAreaView } from "react-native-safe-area-context";
import { Colors } from "@/constants/colors";
import { PrimaryButton } from "@/components/PrimaryButton";
import { useAppStore } from "@/stores/appStore";
import type { UserRole } from "@/types";

const roles: UserRole[] = ["Donatur", "Penerima", "Kurir"];

export default function Index() {
  const [selectedRole, setSelectedRole] = useState<UserRole>("Penerima");
  const setRole = useAppStore((state) => state.setRole);

  const continueToApp = () => {
    setRole(selectedRole);
    router.replace("/(tabs)/home");
  };

  return (
    <SafeAreaView style={styles.safe}>
      <ScrollView contentContainerStyle={styles.container}>
        <View style={styles.visual}>
          <Text style={styles.visualIcon}>ZW</Text>
        </View>
        <Text style={styles.eyebrow}>ZeroWaste</Text>
        <Text style={styles.title}>Satu aksi kecil, dampak besar.</Text>
        <Text style={styles.subtitle}>
          Hubungkan kelebihan makanan dengan orang dan komunitas yang membutuhkannya.
        </Text>

        <Text style={styles.roleTitle}>Saya ingin bergabung sebagai</Text>
        <View style={styles.roles}>
          {roles.map((role) => (
            <Pressable
              key={role}
              onPress={() => setSelectedRole(role)}
              style={[
                styles.role,
                selectedRole === role && styles.roleSelected,
              ]}
            >
              <Text
                style={[
                  styles.roleText,
                  selectedRole === role && styles.roleTextSelected,
                ]}
              >
                {role}
              </Text>
            </Pressable>
          ))}
        </View>

        <PrimaryButton label="Mulai Sekarang" onPress={continueToApp} />
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safe: { flex: 1, backgroundColor: Colors.background },
  container: { flexGrow: 1, justifyContent: "center", padding: 24 },
  visual: {
    width: 150,
    height: 150,
    borderRadius: 75,
    alignSelf: "center",
    alignItems: "center",
    justifyContent: "center",
    backgroundColor: Colors.lightSage,
    borderWidth: 12,
    borderColor: Colors.surface,
  },
  visualIcon: { color: Colors.primary, fontSize: 38, fontWeight: "900" },
  eyebrow: {
    marginTop: 24,
    color: Colors.primary,
    textAlign: "center",
    fontWeight: "800",
  },
  title: {
    marginTop: 8,
    color: Colors.text,
    fontSize: 32,
    lineHeight: 40,
    textAlign: "center",
    fontWeight: "900",
  },
  subtitle: {
    marginTop: 12,
    color: Colors.textSecondary,
    fontSize: 16,
    lineHeight: 24,
    textAlign: "center",
  },
  roleTitle: {
    marginTop: 28,
    marginBottom: 10,
    color: Colors.text,
    fontWeight: "700",
  },
  roles: { flexDirection: "row", gap: 8, marginBottom: 18 },
  role: {
    flex: 1,
    minHeight: 48,
    borderRadius: 14,
    borderWidth: 1,
    borderColor: Colors.border,
    backgroundColor: Colors.surface,
    alignItems: "center",
    justifyContent: "center",
  },
  roleSelected: { borderColor: Colors.primary, backgroundColor: Colors.lightSage },
  roleText: { color: Colors.textSecondary, fontSize: 13, fontWeight: "700" },
  roleTextSelected: { color: Colors.primary },
});
