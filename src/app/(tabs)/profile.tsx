import { Pressable, ScrollView, StyleSheet, Text, View } from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { router } from "expo-router";
import {
  Bike,
  CheckCircle2,
  ChevronRight,
  Clock,
  LogOut,
  PlusCircle,
  Search,
  ShieldCheck,
  ShoppingBag,
  UtensilsCrossed,
} from "lucide-react-native";
import { Colors } from "@/constants/colors";
import { useAppStore } from "@/stores/appStore";
import type { UserRole } from "@/types";

const roleMeta: Record<UserRole, { icon: typeof UtensilsCrossed; label: string }> = {
  Donatur: { icon: UtensilsCrossed, label: "Donatur" },
  Penerima: { icon: ShoppingBag, label: "Penerima" },
  Kurir: { icon: Bike, label: "Kurir" },
  Admin: { icon: ShieldCheck, label: "Admin" },
};

export default function ProfileScreen() {
  const role = useAppStore((state) => state.role);
  const verificationStatus = useAppStore((state) => state.verificationStatus);
  const userId = useAppStore((state) => state.userId);
  const userName = useAppStore((state) => state.userName);
  const userEmail = useAppStore((state) => state.userEmail);
  const logout = useAppStore((state) => state.logout);
  const RoleIcon = roleMeta[role].icon;

  const signOut = async () => {
    await logout();
    router.replace("/");
  };

  return (
    <SafeAreaView style={styles.safe} edges={["top"]}>
      <ScrollView
        contentContainerStyle={styles.container}
        showsVerticalScrollIndicator={false}
      >
        <Text style={styles.kicker}>AKUN / ZEROWASTE</Text>
        <Text style={styles.title}>Profil</Text>

        <View style={styles.profileCard}>
          <View style={styles.avatar}>
            <Text style={styles.avatarText}>{userName.charAt(0).toUpperCase()}</Text>
          </View>
          <View style={styles.profileCopy}>
            <Text numberOfLines={1} style={styles.name}>
              {userName}
            </Text>
            {userEmail ? (
              <Text numberOfLines={1} style={styles.emailText}>
                {userEmail}
              </Text>
            ) : null}
            <View style={styles.roleBadge}>
              <RoleIcon size={13} color={Colors.text} strokeWidth={2.5} />
              <Text style={styles.role}>{role}</Text>
            </View>
          </View>
        </View>

        {Boolean(userId) && (
          <View style={styles.statusRow}>
            <View
              style={[
                styles.backendStatus,
                verificationStatus === "verified" && styles.verifiedBadge,
                verificationStatus === "pending" && styles.pendingBadge,
              ]}
            >
              <CheckCircle2 size={12} color={Colors.text} strokeWidth={2.5} />
              <Text style={styles.backendStatusText}>
                {verificationStatus === "verified"
                  ? "Terverifikasi"
                  : verificationStatus === "pending"
                    ? "Menunggu verifikasi Admin"
                    : "Verifikasi ditolak"}
              </Text>
            </View>
          </View>
        )}

        <Text style={styles.sectionLabel}>Pintasan</Text>
        {role === "Donatur" && (
          <Pressable
            accessibilityRole="button"
            onPress={() => router.push("/donate")}
            style={({ pressed }) => [styles.menu, pressed && styles.pressed]}
          >
            <View style={styles.menuLeft}>
              <PlusCircle size={19} color={Colors.text} strokeWidth={2.25} />
              <Text style={styles.menuText}>Kelola donasi</Text>
            </View>
            <ChevronRight size={19} color={Colors.text} strokeWidth={2.5} />
          </Pressable>
        )}

        {role === "Kurir" && (
          <Pressable
            accessibilityRole="button"
            onPress={() => router.push("/(tabs)/home")}
            style={({ pressed }) => [styles.menu, pressed && styles.pressed]}
          >
            <View style={styles.menuLeft}>
              <Bike size={19} color={Colors.text} strokeWidth={2.25} />
              <Text style={styles.menuText}>Dasbor pengantaran kurir</Text>
            </View>
            <ChevronRight size={19} color={Colors.text} strokeWidth={2.5} />
          </Pressable>
        )}

        {role === "Admin" && (
          <Pressable
            accessibilityRole="button"
            onPress={() => router.replace("/admin")}
            style={({ pressed }) => [styles.menu, pressed && styles.pressed]}
          >
            <View style={styles.menuLeft}>
              <ShieldCheck size={19} color={Colors.text} strokeWidth={2.25} />
              <Text style={styles.menuText}>Buka Portal Admin</Text>
            </View>
            <ChevronRight size={19} color={Colors.text} strokeWidth={2.5} />
          </Pressable>
        )}

        <Pressable
          accessibilityRole="button"
          onPress={() => router.push("/(tabs)/explore")}
          style={({ pressed }) => [styles.menu, pressed && styles.pressed]}
        >
          <View style={styles.menuLeft}>
            <Search size={19} color={Colors.text} strokeWidth={2.25} />
            <Text style={styles.menuText}>Cari makanan sekitar</Text>
          </View>
          <ChevronRight size={19} color={Colors.text} strokeWidth={2.5} />
        </Pressable>

        <Pressable
          accessibilityRole="button"
          onPress={() => router.push("/(tabs)/activity")}
          style={({ pressed }) => [styles.menu, pressed && styles.pressed]}
        >
          <View style={styles.menuLeft}>
            <Clock size={19} color={Colors.text} strokeWidth={2.25} />
            <Text style={styles.menuText}>Riwayat aktivitas</Text>
          </View>
          <ChevronRight size={19} color={Colors.text} strokeWidth={2.5} />
        </Pressable>

        <Pressable
          accessibilityRole="button"
          onPress={() => void signOut()}
          style={({ pressed }) => [styles.logout, pressed && styles.pressed]}
        >
          <LogOut size={18} color={Colors.text} strokeWidth={2.5} />
          <Text style={styles.logoutText}>Keluar dari akun</Text>
        </Pressable>
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safe: { flex: 1, backgroundColor: Colors.background },
  container: { flexGrow: 1, paddingHorizontal: 20, paddingTop: 14, paddingBottom: 32 },
  kicker: { color: Colors.textSecondary, fontSize: 10, fontWeight: "900", letterSpacing: 1 },
  title: { marginTop: 5, color: Colors.text, fontSize: 27, fontWeight: "900" },
  profileCard: {
    marginTop: 18,
    minHeight: 100,
    borderRadius: 6,
    backgroundColor: Colors.secondary,
    borderWidth: 2,
    borderColor: Colors.text,
    padding: 16,
    flexDirection: "row",
    alignItems: "center",
    shadowColor: Colors.text,
    shadowOffset: { width: 4, height: 4 },
    shadowOpacity: 1,
    shadowRadius: 0,
    elevation: 4,
  },
  avatar: {
    width: 58,
    height: 58,
    marginRight: 14,
    borderRadius: 6,
    borderWidth: 2,
    borderColor: Colors.text,
    backgroundColor: Colors.surface,
    alignItems: "center",
    justifyContent: "center",
  },
  avatarText: { color: Colors.text, fontSize: 24, fontWeight: "900" },
  profileCopy: { flex: 1, minWidth: 0 },
  name: { color: Colors.text, fontSize: 18, fontWeight: "900" },
  emailText: { marginTop: 2, color: Colors.textSecondary, fontSize: 12, fontWeight: "600" },
  statusRow: {
    marginTop: 10,
    flexDirection: "row",
    flexWrap: "wrap",
    gap: 8,
  },
  backendStatus: {
    flexDirection: "row",
    alignItems: "center",
    gap: 5,
    borderWidth: 1.5,
    borderColor: Colors.text,
    backgroundColor: Colors.surface,
    borderRadius: 4,
    paddingHorizontal: 9,
    paddingVertical: 4,
  },
  verifiedBadge: { backgroundColor: Colors.secondary },
  pendingBadge: { backgroundColor: Colors.softAmber },
  backendStatusText: { color: Colors.text, fontSize: 11, fontWeight: "800" },
  roleBadge: {
    marginTop: 6,
    alignSelf: "flex-start",
    flexDirection: "row",
    alignItems: "center",
    gap: 5,
    backgroundColor: Colors.surface,
    borderWidth: 1.5,
    borderColor: Colors.text,
    borderRadius: 4,
    paddingHorizontal: 8,
    paddingVertical: 3,
  },
  role: { color: Colors.text, fontSize: 12, fontWeight: "800" },
  sectionLabel: {
    marginTop: 24,
    marginBottom: 10,
    color: Colors.textSecondary,
    fontSize: 12,
    fontWeight: "900",
    letterSpacing: 0.5,
  },
  roleSwitcher: {
    flexDirection: "row",
    gap: 8,
  },
  roleChip: {
    flex: 1,
    minHeight: 44,
    borderRadius: 5,
    borderWidth: 2,
    borderColor: Colors.text,
    backgroundColor: Colors.surface,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: 5,
  },
  roleChipSelected: {
    backgroundColor: Colors.secondary,
  },
  roleChipText: { color: Colors.text, fontSize: 12, fontWeight: "700" },
  roleChipTextSelected: { fontWeight: "900" },
  menu: {
    minHeight: 56,
    marginBottom: 10,
    borderRadius: 6,
    backgroundColor: Colors.surface,
    borderWidth: 2,
    borderColor: Colors.text,
    paddingHorizontal: 14,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
  },
  menuLeft: { flexDirection: "row", alignItems: "center", gap: 10 },
  menuText: { color: Colors.text, fontSize: 15, fontWeight: "800" },
  logout: {
    minHeight: 52,
    marginTop: 18,
    borderRadius: 6,
    borderWidth: 2,
    borderColor: Colors.text,
    backgroundColor: Colors.amber,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: 8,
  },
  logoutText: { color: Colors.text, fontWeight: "900", fontSize: 14 },
  pressed: { opacity: 0.86, transform: [{ translateY: 1 }] },
});
