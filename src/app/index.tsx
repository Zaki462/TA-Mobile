import { PrimaryButton } from "@/components/PrimaryButton";
import { WelcomeHeroAsset } from "@/components/VisualAssets";
import { Colors } from "@/constants/colors";
import { useAppStore } from "@/stores/appStore";
import type { SignupRole } from "@/types";
import { router } from "expo-router";
import {
  AlertCircle,
  ArrowRight,
  Bike,
  Info,
  ShoppingBag,
  UtensilsCrossed,
} from "lucide-react-native";
import { useEffect, useState } from "react";
import {
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  View,
} from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";

const roleOptions: {
  role: SignupRole;
  subtitle: string;
  icon: typeof UtensilsCrossed;
}[] = [
  { role: "Donatur", subtitle: "Bagikan surplus", icon: UtensilsCrossed },
  { role: "Penerima", subtitle: "Ambil terdekat", icon: ShoppingBag },
  { role: "Kurir", subtitle: "Antar donasi", icon: Bike },
];

export default function Index() {
  const backendConnected = useAppStore((state) => state.backendConnected);
  const isAuthenticated = useAppStore((state) => state.isAuthenticated);
  const loading = useAppStore((state) => state.loading);
  const signIn = useAppStore((state) => state.signIn);
  const signUp = useAppStore((state) => state.signUp);

  const [selectedRole, setSelectedRole] = useState<SignupRole>("Penerima");
  const [authMode, setAuthMode] = useState<"login" | "register">("login");
  const [fullName, setFullName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [formMessage, setFormMessage] = useState<{
    type: "error" | "info";
    text: string;
  } | null>(null);

  const routeAfterAuth = () => {
    const currentRole = useAppStore.getState().role;
    if (currentRole === "Admin") {
      router.replace("/admin");
      return;
    }
    router.replace("/(tabs)/home");
  };

  useEffect(() => {
    if (backendConnected && isAuthenticated) {
      routeAfterAuth();
    }
  }, [backendConnected, isAuthenticated]);

  const handleAuthSubmit = async () => {
    setFormMessage(null);
    if (!email.trim() || !password.trim()) {
      setFormMessage({
        type: "error",
        text: "Email dan kata sandi wajib diisi.",
      });
      return;
    }
    if (authMode === "register" && !fullName.trim()) {
      setFormMessage({ type: "error", text: "Masukkan nama lengkap Anda." });
      return;
    }

    try {
      if (authMode === "login") {
        await signIn(email.trim(), password);
        routeAfterAuth();
      } else {
        const result = await signUp(
          email.trim(),
          password,
          fullName.trim(),
          selectedRole,
        );
        if (result.needsConfirmation) {
          setFormMessage({
            type: "info",
            text: "Pendaftaran berhasil. Periksa email Anda untuk konfirmasi akun sebelum masuk.",
          });
          setAuthMode("login");
        } else {
          routeAfterAuth();
        }
      }
    } catch (err) {
      setFormMessage({
        type: "error",
        text:
          err instanceof Error ? err.message : "Autentikasi gagal. Coba lagi.",
      });
    }
  };

  const showRolePicker = authMode === "register";

  return (
    <SafeAreaView style={styles.safe}>
      <ScrollView
        contentContainerStyle={styles.container}
        keyboardShouldPersistTaps="handled"
        showsVerticalScrollIndicator={false}
      >
        <View style={styles.heroWrap}>
          <WelcomeHeroAsset width={168} height={148} />
        </View>
        <Text style={styles.eyebrow}>ZEROWASTE / MALANG</Text>
        <Text style={styles.title}>Makanan baik, jangan terbuang.</Text>
        <Text style={styles.subtitle}>
          Temukan donasi di sekitar, lalu atur penjemputannya langsung dari
          peta.
        </Text>
        {backendConnected ? (
          <View style={styles.authCard}>
            <View style={styles.authTabs}>
              <Pressable
                accessibilityRole="tab"
                accessibilityState={{ selected: authMode === "login" }}
                onPress={() => {
                  setAuthMode("login");
                  setFormMessage(null);
                }}
                style={[
                  styles.authTab,
                  authMode === "login" && styles.authTabActive,
                ]}
              >
                <Text style={styles.authTabText}>Masuk</Text>
              </Pressable>
              <Pressable
                accessibilityRole="tab"
                accessibilityState={{ selected: authMode === "register" }}
                onPress={() => {
                  setAuthMode("register");
                  setFormMessage(null);
                }}
                style={[
                  styles.authTab,
                  authMode === "register" && styles.authTabActive,
                ]}
              >
                <Text style={styles.authTabText}>Daftar</Text>
              </Pressable>
            </View>

            {showRolePicker && (
              <>
                <Text style={styles.roleTitle}>Pilih peran akun Anda</Text>
                <View style={styles.roles}>
                  {roleOptions.map(({ role, subtitle, icon: Icon }) => {
                    const selected = selectedRole === role;
                    return (
                      <Pressable
                        key={role}
                        accessibilityRole="radio"
                        accessibilityState={{ checked: selected }}
                        onPress={() => setSelectedRole(role)}
                        style={({ pressed }) => [
                          styles.role,
                          selected && styles.roleSelected,
                          pressed && styles.pressed,
                        ]}
                      >
                        <View
                          style={[
                            styles.roleIconBox,
                            selected && styles.roleIconBoxSelected,
                          ]}
                        >
                          <Icon
                            size={18}
                            color={Colors.text}
                            strokeWidth={2.25}
                          />
                        </View>
                        <Text
                          style={[
                            styles.roleText,
                            selected && styles.roleTextSelected,
                          ]}
                        >
                          {role}
                        </Text>
                        <Text numberOfLines={1} style={styles.roleSubtext}>
                          {subtitle}
                        </Text>
                      </Pressable>
                    );
                  })}
                </View>

                {selectedRole === "Kurir" && (
                  <View style={styles.courierNote}>
                    <Info size={14} color={Colors.text} strokeWidth={2.5} />
                    <Text style={styles.courierNoteText}>
                      Akun Kurir memerlukan verifikasi Admin sebelum dapat
                      mengambil pesanan.
                    </Text>
                  </View>
                )}
              </>
            )}

            {authMode === "register" && (
              <TextInput
                value={fullName}
                onChangeText={setFullName}
                placeholder="Nama lengkap"
                placeholderTextColor={Colors.textSecondary}
                accessibilityLabel="Nama lengkap"
                style={styles.input}
              />
            )}
            <TextInput
              value={email}
              onChangeText={setEmail}
              placeholder="email@contoh.com"
              placeholderTextColor={Colors.textSecondary}
              accessibilityLabel="Email"
              autoCapitalize="none"
              keyboardType="email-address"
              style={styles.input}
            />
            <TextInput
              value={password}
              onChangeText={setPassword}
              placeholder="Kata sandi"
              placeholderTextColor={Colors.textSecondary}
              accessibilityLabel="Kata sandi"
              secureTextEntry
              style={styles.input}
            />

            {formMessage && (
              <View
                style={[
                  styles.messageBox,
                  formMessage.type === "error"
                    ? styles.messageError
                    : styles.messageInfo,
                ]}
              >
                <AlertCircle
                  size={16}
                  color={
                    formMessage.type === "error" ? Colors.error : Colors.text
                  }
                  strokeWidth={2.5}
                />
                <Text style={styles.messageText}>{formMessage.text}</Text>
              </View>
            )}

            <PrimaryButton
              label={
                loading
                  ? "Memproses..."
                  : authMode === "login"
                    ? "Masuk ke ZeroWaste"
                    : "Daftar akun baru"
              }
              onPress={() => void handleAuthSubmit()}
              disabled={loading}
              icon={
                <ArrowRight
                  size={19}
                  color={Colors.surface}
                  strokeWidth={2.5}
                />
              }
            />
          </View>
        ) : (
          <View style={styles.authCard}>
            <Text style={styles.roleTitle}>Layanan belum terhubung</Text>
            <Text style={styles.subtitle}>
              Konfigurasi server aplikasi belum tersedia. Silakan periksa pengaturan environment aplikasi.
            </Text>
          </View>
        )}
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safe: { flex: 1, backgroundColor: Colors.background },
  container: {
    flexGrow: 1,
    justifyContent: "center",
    padding: 22,
    paddingVertical: 24,
  },
  heroWrap: {
    alignItems: "center",
    justifyContent: "center",
    marginBottom: 6,
  },
  eyebrow: {
    marginTop: 10,
    color: Colors.textSecondary,
    textAlign: "center",
    fontSize: 12,
    fontWeight: "900",
    letterSpacing: 1,
  },
  title: {
    marginTop: 6,
    color: Colors.text,
    fontSize: 30,
    lineHeight: 35,
    textAlign: "center",
    fontWeight: "900",
  },
  subtitle: {
    marginTop: 8,
    marginBottom: 16,
    color: Colors.textSecondary,
    fontSize: 14,
    lineHeight: 21,
    textAlign: "center",
  },
  statusPill: {
    marginTop: 14,
    marginBottom: 16,
    alignSelf: "center",
    flexDirection: "row",
    alignItems: "center",
    gap: 6,
    backgroundColor: Colors.surface,
    borderWidth: 1.5,
    borderColor: Colors.text,
    borderRadius: 4,
    paddingHorizontal: 10,
    paddingVertical: 5,
  },
  statusPillLive: {
    backgroundColor: Colors.secondary,
  },
  statusText: { color: Colors.text, fontSize: 11, fontWeight: "800" },
  roleTitle: {
    marginTop: 6,
    marginBottom: 8,
    color: Colors.text,
    fontSize: 13,
    fontWeight: "800",
  },
  roles: { flexDirection: "row", gap: 8, marginBottom: 10 },
  role: {
    flex: 1,
    minHeight: 84,
    paddingVertical: 9,
    paddingHorizontal: 5,
    borderRadius: 6,
    borderWidth: 2,
    borderColor: Colors.border,
    backgroundColor: Colors.surface,
    alignItems: "center",
    justifyContent: "center",
  },
  roleSelected: {
    backgroundColor: Colors.secondary,
    shadowColor: Colors.text,
    shadowOffset: { width: 3, height: 3 },
    shadowOpacity: 1,
    shadowRadius: 0,
    elevation: 3,
  },
  pressed: { opacity: 0.88, transform: [{ translateY: 1 }] },
  roleIconBox: {
    width: 32,
    height: 32,
    borderRadius: 5,
    borderWidth: 1.5,
    borderColor: Colors.text,
    backgroundColor: Colors.background,
    alignItems: "center",
    justifyContent: "center",
    marginBottom: 5,
  },
  roleIconBoxSelected: { backgroundColor: Colors.surface },
  roleText: { color: Colors.text, fontSize: 12, fontWeight: "800" },
  roleTextSelected: { color: Colors.text, fontWeight: "900" },
  roleSubtext: {
    marginTop: 2,
    color: Colors.textSecondary,
    fontSize: 10,
    fontWeight: "600",
    textAlign: "center",
  },
  courierNote: {
    flexDirection: "row",
    alignItems: "center",
    gap: 8,
    padding: 9,
    borderRadius: 5,
    borderWidth: 1.5,
    borderColor: Colors.text,
    backgroundColor: Colors.softAmber,
  },
  courierNoteText: {
    flex: 1,
    color: Colors.text,
    fontSize: 11,
    fontWeight: "700",
    lineHeight: 16,
  },
  authCard: {
    padding: 14,
    borderRadius: 6,
    borderWidth: 2,
    borderColor: Colors.text,
    backgroundColor: Colors.surface,
    gap: 10,
  },
  authTabs: {
    flexDirection: "row",
    gap: 8,
    marginBottom: 2,
  },
  authTab: {
    flex: 1,
    minHeight: 42,
    borderRadius: 5,
    borderWidth: 2,
    borderColor: Colors.text,
    backgroundColor: Colors.background,
    alignItems: "center",
    justifyContent: "center",
  },
  authTabActive: {
    backgroundColor: Colors.secondary,
  },
  authTabText: { color: Colors.text, fontSize: 13, fontWeight: "900" },
  input: {
    minHeight: 48,
    borderRadius: 5,
    borderWidth: 2,
    borderColor: Colors.text,
    backgroundColor: Colors.background,
    paddingHorizontal: 12,
    color: Colors.text,
    fontSize: 14,
  },
  messageBox: {
    padding: 10,
    borderRadius: 5,
    borderWidth: 2,
    flexDirection: "row",
    alignItems: "center",
    gap: 8,
  },
  messageError: { borderColor: Colors.error, backgroundColor: Colors.surface },
  messageInfo: { borderColor: Colors.text, backgroundColor: Colors.softAmber },
  messageText: {
    flex: 1,
    color: Colors.text,
    fontSize: 12,
    fontWeight: "700",
    lineHeight: 17,
  },
  skipButton: {
    minHeight: 44,
    alignItems: "center",
    justifyContent: "center",
  },
  skipText: {
    color: Colors.textSecondary,
    fontSize: 13,
    fontWeight: "800",
    textDecorationLine: "underline",
  },
});
