import { Pressable, StyleSheet, Text, View } from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { router } from "expo-router";
import { Colors } from "@/constants/colors";
import { useAppStore } from "@/stores/appStore";

export default function ProfileScreen() {
  const role = useAppStore((state) => state.role);
  const userName = useAppStore((state) => state.userName);
  const logout = useAppStore((state) => state.logout);

  const signOut = () => {
    logout();
    router.replace("/");
  };

  return (
    <SafeAreaView style={styles.safe} edges={["top"]}>
      <View style={styles.container}>
        <Text style={styles.title}>Profil</Text>
        <View style={styles.profileCard}>
          <View style={styles.avatar}>
            <Text style={styles.avatarText}>{userName.charAt(0).toUpperCase()}</Text>
          </View>
          <View>
            <Text style={styles.name}>{userName}</Text>
            <Text style={styles.role}>{role}</Text>
          </View>
        </View>

        {role === "Donatur" && (
          <Pressable onPress={() => router.push("/donate")} style={styles.menu}>
            <Text style={styles.menuText}>Kelola Donasi</Text>
            <Text style={styles.menuArrow}>›</Text>
          </Pressable>
        )}
        <View style={styles.menu}>
          <Text style={styles.menuText}>Pengaturan</Text>
          <Text style={styles.menuArrow}>›</Text>
        </View>
        <View style={styles.menu}>
          <Text style={styles.menuText}>Dokumen</Text>
          <Text style={styles.menuArrow}>›</Text>
        </View>
        <Pressable onPress={signOut} style={styles.logout}>
          <Text style={styles.logoutText}>Keluar</Text>
        </Pressable>
      </View>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safe: { flex: 1, backgroundColor: Colors.background },
  container: { flex: 1, paddingHorizontal: 20, paddingTop: 12 },
  title: { color: Colors.text, fontSize: 25, fontWeight: "900" },
  profileCard: {
    marginTop: 20,
    minHeight: 100,
    borderRadius: 20,
    backgroundColor: Colors.surface,
    borderWidth: 1,
    borderColor: Colors.border,
    padding: 16,
    flexDirection: "row",
    alignItems: "center",
  },
  avatar: {
    width: 64,
    height: 64,
    marginRight: 14,
    borderRadius: 32,
    backgroundColor: Colors.primary,
    alignItems: "center",
    justifyContent: "center",
  },
  avatarText: { color: Colors.surface, fontSize: 24, fontWeight: "900" },
  name: { color: Colors.text, fontSize: 18, fontWeight: "800" },
  role: { marginTop: 5, color: Colors.primary, fontSize: 13, fontWeight: "700" },
  menu: {
    minHeight: 58,
    marginTop: 12,
    borderRadius: 14,
    backgroundColor: Colors.surface,
    borderWidth: 1,
    borderColor: Colors.border,
    paddingHorizontal: 16,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
  },
  menuText: { color: Colors.text, fontSize: 15, fontWeight: "700" },
  menuArrow: { color: Colors.textSecondary, fontSize: 24 },
  logout: {
    height: 52,
    marginTop: 24,
    borderRadius: 14,
    backgroundColor: "#FFF0EE",
    alignItems: "center",
    justifyContent: "center",
  },
  logoutText: { color: Colors.error, fontWeight: "800" },
});
