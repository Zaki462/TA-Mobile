import { useCallback, useEffect, useMemo, useState } from "react";
import {
  ActivityIndicator,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  View,
} from "react-native";
import { router } from "expo-router";
import {
  AlertCircle,
  ArrowUpRight,
  Ban,
  Bike,
  Check,
  CheckCircle2,
  FileText,
  Flag,
  LogOut,
  Package,
  RefreshCw,
  ShieldAlert,
  Trash2,
  UserCheck,
  Users,
  X,
} from "lucide-react-native";
import { Colors } from "@/constants/colors";
import { PrimaryButton } from "@/components/PrimaryButton";
import { AdminShieldAsset, EmptyBasketAsset } from "@/components/VisualAssets";
import {
  type AdminAuditLogRow,
  type AdminDashboardStats,
  type AdminProfileRow,
  type AdminReportRow,
  adminResolveReport,
  adminVerifyUser,
  deleteFoodDonationInBackend,
  fetchAdminAuditLogs,
  fetchAdminDashboardStats,
  fetchAdminModerationReports,
  fetchAdminProfiles,
} from "@/services/backend";
import { useAppStore } from "@/stores/appStore";
import type { VerificationStatus } from "@/types";

type AdminTab = "users" | "foods" | "reports" | "logs";
type UserFilter = "all" | "pending_couriers" | "verified" | "inactive";

export default function AdminDashboardScreen() {
  const backendConnected = useAppStore((state) => state.backendConnected);
  const isAuthenticated = useAppStore((state) => state.isAuthenticated);
  const role = useAppStore((state) => state.role);
  const userName = useAppStore((state) => state.userName);
  const userEmail = useAppStore((state) => state.userEmail);
  const foods = useAppStore((state) => state.foods);
  const hydrateFromBackend = useAppStore((state) => state.hydrateFromBackend);
  const signIn = useAppStore((state) => state.signIn);
  const logout = useAppStore((state) => state.logout);
  const authLoading = useAppStore((state) => state.loading);

  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [loginError, setLoginError] = useState<string | null>(null);

  const [activeTab, setActiveTab] = useState<AdminTab>("users");
  const [userFilter, setUserFilter] = useState<UserFilter>("all");

  const [stats, setStats] = useState<AdminDashboardStats | null>(null);
  const [profiles, setProfiles] = useState<AdminProfileRow[]>([]);
  const [reports, setReports] = useState<AdminReportRow[]>([]);
  const [auditLogs, setAuditLogs] = useState<AdminAuditLogRow[]>([]);
  const [loadingData, setLoadingData] = useState(false);
  const [actionBusyId, setActionBusyId] = useState<string | null>(null);
  const [dataError, setDataError] = useState<string | null>(null);
  const [reportNotes, setReportNotes] = useState<Record<string, string>>({});

  const syncAdminState = useCallback(async () => {
    const [nextStats, nextProfiles, nextReports, nextLogs] = await Promise.all([
      fetchAdminDashboardStats(),
      fetchAdminProfiles(),
      fetchAdminModerationReports(),
      fetchAdminAuditLogs(),
    ]);
    setStats(nextStats);
    setProfiles(nextProfiles);
    setReports(nextReports);
    setAuditLogs(nextLogs);
    await hydrateFromBackend();
  }, [hydrateFromBackend]);

  const loadAdminData = useCallback(async () => {
    if (!backendConnected || !isAuthenticated || role !== "Admin") return;
    setLoadingData(true);
    setDataError(null);
    try {
      await syncAdminState();
    } catch (err) {
      setDataError(
        err instanceof Error ? err.message : "Gagal memuat data Admin dari Supabase."
      );
    } finally {
      setLoadingData(false);
    }
  }, [backendConnected, isAuthenticated, role, syncAdminState]);

  useEffect(() => {
    if (!backendConnected || !isAuthenticated || role !== "Admin") return;
    let active = true;
    void Promise.all([
      fetchAdminDashboardStats(),
      fetchAdminProfiles(),
      fetchAdminModerationReports(),
      fetchAdminAuditLogs(),
    ])
      .then(([nextStats, nextProfiles, nextReports, nextLogs]) => {
        if (!active) return;
        setStats(nextStats);
        setProfiles(nextProfiles);
        setReports(nextReports);
        setAuditLogs(nextLogs);
        return hydrateFromBackend();
      })
      .catch((err) => {
        if (!active) return;
        setDataError(
          err instanceof Error ? err.message : "Gagal memuat data Admin dari Supabase."
        );
      });
    return () => {
      active = false;
    };
  }, [backendConnected, isAuthenticated, role, hydrateFromBackend]);

  const handleAdminLogin = async () => {
    setLoginError(null);
    if (!email.trim() || !password.trim()) {
      setLoginError("Email dan kata sandi Admin wajib diisi.");
      return;
    }
    try {
      await signIn(email.trim(), password);
    } catch (err) {
      setLoginError(err instanceof Error ? err.message : "Gagal masuk ke akun Admin.");
    }
  };

  const handleVerifyUser = async (
    target: AdminProfileRow,
    verificationStatus: VerificationStatus,
    isActive: boolean
  ) => {
    if (!isActive && target.role !== "Kurir") {
      setDataError("Hanya akun Kurir yang dapat dinonaktifkan.");
      return;
    }
    setActionBusyId(target.id);
    setDataError(null);
    try {
      await adminVerifyUser({
        userId: target.id,
        verificationStatus,
        isActive,
        notes: `${verificationStatus} oleh Admin melalui web portal`,
      });
      await loadAdminData();
    } catch (err) {
      setDataError(err instanceof Error ? err.message : "Gagal memperbarui status pengguna.");
    } finally {
      setActionBusyId(null);
    }
  };

  const handleDeleteFood = async (foodId: string) => {
    setActionBusyId(foodId);
    setDataError(null);
    try {
      await deleteFoodDonationInBackend(foodId);
      await loadAdminData();
    } catch (err) {
      setDataError(err instanceof Error ? err.message : "Gagal menghapus donasi.");
    } finally {
      setActionBusyId(null);
    }
  };

  const handleResolveReport = async (
    reportId: string,
    status: "resolved" | "dismissed",
    options?: { deleteFood?: boolean; foodId?: string | null }
  ) => {
    setActionBusyId(reportId);
    setDataError(null);
    const customNote = reportNotes[reportId]?.trim();
    const defaultNote = options?.deleteFood
      ? "Donasi dihapus dan laporan diselesaikan oleh Admin"
      : status === "resolved"
        ? "Ditindaklanjuti oleh Admin"
        : "Laporan diabaikan";
    try {
      await adminResolveReport({
        reportId,
        status,
        notes: customNote || defaultNote,
        deleteFood: options?.deleteFood,
        foodId: options?.foodId,
      });
      await loadAdminData();
    } catch (err) {
      setDataError(err instanceof Error ? err.message : "Gagal memproses laporan.");
    } finally {
      setActionBusyId(null);
    }
  };

  const filteredProfiles = useMemo(() => {
    return profiles.filter((p) => {
      if (userFilter === "pending_couriers") {
        return p.role === "Kurir" && p.verificationStatus === "pending";
      }
      if (userFilter === "verified") {
        return p.verificationStatus === "verified" && p.isActive;
      }
      if (userFilter === "inactive") {
        return !p.isActive || p.verificationStatus === "rejected";
      }
      return true;
    });
  }, [profiles, userFilter]);

  if (!backendConnected) {
    return (
      <View style={styles.authScreen}>
        <View style={styles.authCard}>
          <AdminShieldAsset width={84} height={84} />
          <Text style={styles.authTitle}>Portal Admin ZeroWaste</Text>
          <Text style={styles.authSubtitle}>
            Konfigurasi `.env` Supabase belum terdeteksi. Isi `EXPO_PUBLIC_SUPABASE_URL` dan
            `EXPO_PUBLIC_SUPABASE_ANON_KEY` untuk mengaktifkan dashboard Admin.
          </Text>
          <PrimaryButton
            label="Kembali ke Aplikasi"
            onPress={() => router.replace("/")}
            variant="secondary"
          />
        </View>
      </View>
    );
  }

  if (!isAuthenticated) {
    return (
      <View style={styles.authScreen}>
        <View style={styles.authCard}>
          <AdminShieldAsset width={84} height={84} />
          <Text style={styles.kicker}>KHUSUS WEB / ZEROWASTE</Text>
          <Text style={styles.authTitle}>Masuk Portal Admin</Text>
          <Text style={styles.authSubtitle}>
            Kelola verifikasi kurir, moderasi donasi, dan laporan komunitas dalam satu panel.
          </Text>

          <TextInput
            value={email}
            onChangeText={setEmail}
            placeholder="admin@zerowaste.id"
            placeholderTextColor={Colors.textSecondary}
            autoCapitalize="none"
            keyboardType="email-address"
            accessibilityLabel="Email Admin"
            style={styles.input}
          />
          <TextInput
            value={password}
            onChangeText={setPassword}
            placeholder="Kata sandi"
            placeholderTextColor={Colors.textSecondary}
            secureTextEntry
            accessibilityLabel="Kata sandi Admin"
            style={styles.input}
          />

          {loginError && (
            <View style={styles.errorBanner}>
              <AlertCircle size={16} color={Colors.error} strokeWidth={2.5} />
              <Text style={styles.errorText}>{loginError}</Text>
            </View>
          )}

          <PrimaryButton
            label={authLoading ? "Memeriksa..." : "Masuk sebagai Admin"}
            onPress={() => void handleAdminLogin()}
            disabled={authLoading}
            style={styles.fullWidthBtn}
          />

          <Pressable
            accessibilityRole="button"
            onPress={() => router.replace("/")}
            style={styles.linkButton}
          >
            <Text style={styles.linkText}>Kembali ke aplikasi pengguna</Text>
          </Pressable>
        </View>
      </View>
    );
  }

  if (role !== "Admin") {
    return (
      <View style={styles.authScreen}>
        <View style={styles.authCard}>
          <ShieldAlert size={48} color={Colors.error} strokeWidth={2.25} />
          <Text style={styles.authTitle}>Akses Khusus Admin</Text>
          <Text style={styles.authSubtitle}>
            Akun Anda saat ini ({userEmail ?? userName}) terdaftar sebagai peran {role}. Portal ini
            hanya dapat dibuka oleh akun dengan peran Admin.
          </Text>
          <PrimaryButton
            label="Keluar & Ganti Akun"
            onPress={() => void logout()}
            style={styles.fullWidthBtn}
          />
          <Pressable
            accessibilityRole="button"
            onPress={() => router.replace("/(tabs)/home")}
            style={styles.linkButton}
          >
            <Text style={styles.linkText}>Kembali ke Beranda</Text>
          </Pressable>
        </View>
      </View>
    );
  }

  return (
    <ScrollView style={styles.page} contentContainerStyle={styles.pageContent}>
      <View style={styles.shell}>
        {/* Header */}
        <View style={styles.header}>
          <View style={styles.headerBrand}>
            <AdminShieldAsset width={56} height={56} />
            <View>
              <Text style={styles.kicker}>ZEROWASTE / ADMIN WEB PORTAL</Text>
              <Text style={styles.headerTitle}>Dashboard Moderasi & Verifikasi</Text>
              <Text style={styles.headerMeta}>
                Masuk sebagai {userName} ({userEmail ?? "Admin"})
              </Text>
            </View>
          </View>
          <View style={styles.headerActions}>
            <Pressable
              accessibilityRole="button"
              onPress={() => void loadAdminData()}
              style={({ pressed }) => [styles.iconBtn, pressed && styles.pressed]}
            >
              <RefreshCw size={17} color={Colors.text} strokeWidth={2.5} />
              <Text style={styles.iconBtnText}>Muat ulang</Text>
            </Pressable>
            <Pressable
              accessibilityRole="button"
              onPress={() => void logout()}
              style={({ pressed }) => [styles.logoutBtn, pressed && styles.pressed]}
            >
              <LogOut size={17} color={Colors.text} strokeWidth={2.5} />
              <Text style={styles.iconBtnText}>Keluar</Text>
            </Pressable>
          </View>
        </View>

        {dataError && (
          <View style={styles.errorBanner}>
            <AlertCircle size={18} color={Colors.error} strokeWidth={2.5} />
            <Text style={styles.errorText}>{dataError}</Text>
          </View>
        )}

        {/* Real Metrics Strip */}
        <View style={styles.statsGrid}>
          <View style={styles.statCard}>
            <Users size={18} color={Colors.text} strokeWidth={2.5} />
            <Text style={styles.statValue}>{stats?.totalUsers ?? 0}</Text>
            <Text style={styles.statLabel}>Total Pengguna</Text>
          </View>
          <View style={[styles.statCard, styles.statCardHighlight]}>
            <Bike size={18} color={Colors.text} strokeWidth={2.5} />
            <Text style={styles.statValue}>{stats?.pendingCouriers ?? 0}</Text>
            <Text style={styles.statLabel}>Kurir Pending</Text>
          </View>
          <View style={styles.statCard}>
            <Package size={18} color={Colors.text} strokeWidth={2.5} />
            <Text style={styles.statValue}>{stats?.availableFoods ?? 0}</Text>
            <Text style={styles.statLabel}>Donasi Tersedia</Text>
          </View>
          <View style={styles.statCard}>
            <CheckCircle2 size={18} color={Colors.text} strokeWidth={2.5} />
            <Text style={styles.statValue}>{stats?.completedDonations ?? 0}</Text>
            <Text style={styles.statLabel}>Donasi Selesai</Text>
          </View>
          <View style={[styles.statCard, (stats?.openReports ?? 0) > 0 && styles.statCardAlert]}>
            <Flag size={18} color={Colors.text} strokeWidth={2.5} />
            <Text style={styles.statValue}>{stats?.openReports ?? 0}</Text>
            <Text style={styles.statLabel}>Laporan Terbuka</Text>
          </View>
        </View>

        {/* Navigation Tabs */}
        <View style={styles.tabs}>
          {(
            [
              { id: "users", label: "Pengguna & Kurir", icon: Users },
              { id: "foods", label: "Moderasi Donasi", icon: Package },
              { id: "reports", label: "Laporan", icon: Flag },
              { id: "logs", label: "Audit Log", icon: FileText },
            ] as const
          ).map(({ id, label, icon: Icon }) => {
            const active = activeTab === id;
            return (
              <Pressable
                key={id}
                accessibilityRole="tab"
                accessibilityState={{ selected: active }}
                onPress={() => setActiveTab(id)}
                style={[styles.tab, active && styles.tabActive]}
              >
                <Icon size={16} color={Colors.text} strokeWidth={2.5} />
                <Text style={[styles.tabText, active && styles.tabTextActive]}>{label}</Text>
              </Pressable>
            );
          })}
        </View>

        {/* Main Content Panel */}
        <View style={styles.panel}>
          {loadingData && (
            <View style={styles.loadingRow}>
              <ActivityIndicator size="small" color={Colors.text} />
              <Text style={styles.loadingText}>Memuat data...</Text>
            </View>
          )}

          {activeTab === "users" && (
            <View>
              <View style={styles.filterRow}>
                {(
                  [
                    { id: "all", label: "Semua" },
                    { id: "pending_couriers", label: "Kurir Pending" },
                    { id: "verified", label: "Terverifikasi" },
                    { id: "inactive", label: "Nonaktif / Ditolak" },
                  ] as const
                ).map((chip) => {
                  const selected = userFilter === chip.id;
                  return (
                    <Pressable
                      key={chip.id}
                      onPress={() => setUserFilter(chip.id)}
                      style={[styles.filterChip, selected && styles.filterChipSelected]}
                    >
                      <Text style={styles.filterChipText}>{chip.label}</Text>
                    </Pressable>
                  );
                })}
              </View>

              {filteredProfiles.length === 0 ? (
                <View style={styles.emptyBox}>
                  <EmptyBasketAsset width={110} height={92} />
                  <Text style={styles.emptyTitle}>Tidak ada pengguna pada filter ini</Text>
                </View>
              ) : (
                filteredProfiles.map((item) => {
                  const busy = actionBusyId === item.id;
                  return (
                    <View key={item.id} style={styles.rowCard}>
                      <View style={styles.rowMain}>
                        <View style={styles.rowTitleGroup}>
                          <Text style={styles.rowTitle}>{item.fullName}</Text>
                          <View style={styles.badge}>
                            <Text style={styles.badgeText}>{item.role}</Text>
                          </View>
                          <View
                            style={[
                              styles.badge,
                              item.verificationStatus === "verified" && styles.badgeLime,
                              item.verificationStatus === "pending" && styles.badgeAmber,
                              item.verificationStatus === "rejected" && styles.badgeCoral,
                            ]}
                          >
                            <Text style={styles.badgeText}>{item.verificationStatus}</Text>
                          </View>
                          {!item.isActive && (
                            <View style={[styles.badge, styles.badgeCoral]}>
                              <Text style={styles.badgeText}>Nonaktif</Text>
                            </View>
                          )}
                        </View>
                        <Text style={styles.rowMeta}>
                          Terdaftar: {item.createdAt}
                          {item.phone ? ` · ${item.phone}` : ""}
                        </Text>
                      </View>

                      {item.role !== "Admin" &&
                        (item.verificationStatus !== "verified" || item.role === "Kurir") && (
                          <View style={styles.rowActions}>
                            {item.verificationStatus !== "verified" && (
                              <Pressable
                                disabled={busy}
                                onPress={() => void handleVerifyUser(item, "verified", true)}
                                style={[styles.actionBtn, styles.actionBtnApprove]}
                              >
                                <UserCheck size={14} color={Colors.text} strokeWidth={2.5} />
                                <Text style={styles.actionBtnText}>Setujui</Text>
                              </Pressable>
                            )}
                            {item.verificationStatus === "pending" && (
                              <Pressable
                                disabled={busy}
                                onPress={() =>
                                  void handleVerifyUser(
                                    item,
                                    "rejected",
                                    item.role === "Kurir" ? false : item.isActive
                                  )
                                }
                                style={[styles.actionBtn, styles.actionBtnDanger]}
                              >
                                <X size={14} color={Colors.text} strokeWidth={2.5} />
                                <Text style={styles.actionBtnText}>Tolak</Text>
                              </Pressable>
                            )}
                            {item.role === "Kurir" && (
                              <Pressable
                                disabled={busy}
                                onPress={() =>
                                  void handleVerifyUser(
                                    item,
                                    item.verificationStatus,
                                    !item.isActive
                                  )
                                }
                                style={styles.actionBtn}
                              >
                                <Ban size={14} color={Colors.text} strokeWidth={2.5} />
                                <Text style={styles.actionBtnText}>
                                  {item.isActive ? "Nonaktifkan" : "Aktifkan"}
                                </Text>
                              </Pressable>
                            )}
                          </View>
                        )}
                    </View>
                  );
                })
              )}
            </View>
          )}

          {activeTab === "foods" && (
            <View>
              {foods.length === 0 ? (
                <View style={styles.emptyBox}>
                  <EmptyBasketAsset width={110} height={92} />
                  <Text style={styles.emptyTitle}>Belum ada donasi makanan</Text>
                </View>
              ) : (
                foods.map((food) => {
                  const busy = actionBusyId === food.id;
                  return (
                    <View key={food.id} style={styles.rowCard}>
                      <View style={styles.rowMain}>
                        <View style={styles.rowTitleGroup}>
                          <Text style={styles.rowTitle}>{food.name}</Text>
                          <View style={[styles.badge, styles.badgeLime]}>
                            <Text style={styles.badgeText}>{food.category}</Text>
                          </View>
                          <View style={styles.badge}>
                            <Text style={styles.badgeText}>{food.status}</Text>
                          </View>
                        </View>
                        <Text style={styles.rowMeta}>
                          Donatur: {food.donor} · {food.portions} porsi · {food.location}
                        </Text>
                      </View>
                      <View style={styles.rowActions}>
                        <Pressable
                          disabled={busy}
                          onPress={() => void handleDeleteFood(food.id)}
                          style={[styles.actionBtn, styles.actionBtnDanger]}
                        >
                          <Trash2 size={14} color={Colors.text} strokeWidth={2.5} />
                          <Text style={styles.actionBtnText}>Hapus</Text>
                        </Pressable>
                      </View>
                    </View>
                  );
                })
              )}
            </View>
          )}

          {activeTab === "reports" && (
            <View>
              {reports.length === 0 ? (
                <View style={styles.emptyBox}>
                  <EmptyBasketAsset width={110} height={92} />
                  <Text style={styles.emptyTitle}>Belum ada laporan moderasi</Text>
                </View>
              ) : (
                reports.map((report) => {
                  const busy = actionBusyId === report.id;
                  return (
                    <View key={report.id} style={styles.rowCard}>
                      <View style={styles.rowMain}>
                        <View style={styles.rowTitleGroup}>
                          <Text style={styles.rowTitle}>{report.foodName}</Text>
                          <View
                            style={[
                              styles.badge,
                              report.status === "open" ? styles.badgeCoral : styles.badgeLime,
                            ]}
                          >
                            <Text style={styles.badgeText}>{report.status}</Text>
                          </View>
                        </View>
                        <Text style={styles.rowReason}>{report.reason}</Text>
                        <Text style={styles.rowMeta}>
                          Pelapor: {report.reporterName} · {report.createdAt}
                        </Text>
                        {report.resolutionNotes ? (
                          <Text style={styles.rowResolution}>
                            Catatan Admin: {report.resolutionNotes}
                          </Text>
                        ) : null}
                        {report.status === "open" && (
                          <TextInput
                            value={reportNotes[report.id] ?? ""}
                            onChangeText={(text) =>
                              setReportNotes((prev) => ({ ...prev, [report.id]: text }))
                            }
                            placeholder="Catatan tindakan Admin (opsional)"
                            placeholderTextColor={Colors.textSecondary}
                            style={styles.reportNoteInput}
                          />
                        )}
                      </View>
                      {report.status === "open" && (
                        <View style={styles.rowActions}>
                          {report.foodId ? (
                            <Pressable
                              disabled={busy}
                              onPress={() => router.push(`/food/${report.foodId}`)}
                              style={styles.actionBtn}
                            >
                              <ArrowUpRight size={14} color={Colors.text} strokeWidth={2.5} />
                              <Text style={styles.actionBtnText}>Lihat Donasi</Text>
                            </Pressable>
                          ) : null}
                          {report.foodId ? (
                            <Pressable
                              disabled={busy}
                              onPress={() =>
                                void handleResolveReport(report.id, "resolved", {
                                  deleteFood: true,
                                  foodId: report.foodId,
                                })
                              }
                              style={[styles.actionBtn, styles.actionBtnDanger]}
                            >
                              <Trash2 size={14} color={Colors.text} strokeWidth={2.5} />
                              <Text style={styles.actionBtnText}>Hapus Donasi & Selesaikan</Text>
                            </Pressable>
                          ) : null}
                          <Pressable
                            disabled={busy}
                            onPress={() => void handleResolveReport(report.id, "resolved")}
                            style={[styles.actionBtn, styles.actionBtnApprove]}
                          >
                            <Check size={14} color={Colors.text} strokeWidth={2.5} />
                            <Text style={styles.actionBtnText}>Selesaikan</Text>
                          </Pressable>
                          <Pressable
                            disabled={busy}
                            onPress={() => void handleResolveReport(report.id, "dismissed")}
                            style={styles.actionBtn}
                          >
                            <X size={14} color={Colors.text} strokeWidth={2.5} />
                            <Text style={styles.actionBtnText}>Abaikan</Text>
                          </Pressable>
                        </View>
                      )}
                    </View>
                  );
                })
              )}
            </View>
          )}

          {activeTab === "logs" && (
            <View>
              {auditLogs.length === 0 ? (
                <View style={styles.emptyBox}>
                  <EmptyBasketAsset width={110} height={92} />
                  <Text style={styles.emptyTitle}>Belum ada aktivitas Admin</Text>
                </View>
              ) : (
                auditLogs.map((log) => (
                  <View key={log.id} style={styles.rowCard}>
                    <View style={styles.rowMain}>
                      <View style={styles.rowTitleGroup}>
                        <Text style={styles.rowTitle}>{log.action}</Text>
                        <View style={styles.badge}>
                          <Text style={styles.badgeText}>{log.targetTable}</Text>
                        </View>
                      </View>
                      {log.notes ? <Text style={styles.rowReason}>{log.notes}</Text> : null}
                      <Text style={styles.rowMeta}>
                        Oleh {log.adminName} · {log.createdAt}
                      </Text>
                    </View>
                  </View>
                ))
              )}
            </View>
          )}
        </View>
      </View>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  authScreen: {
    flex: 1,
    backgroundColor: Colors.background,
    alignItems: "center",
    justifyContent: "center",
    padding: 24,
  },
  authCard: {
    width: "100%",
    maxWidth: 440,
    padding: 26,
    borderRadius: 8,
    borderWidth: 2,
    borderColor: Colors.text,
    backgroundColor: Colors.surface,
    alignItems: "center",
    gap: 12,
    shadowColor: Colors.text,
    shadowOffset: { width: 6, height: 6 },
    shadowOpacity: 1,
    shadowRadius: 0,
  },
  kicker: { color: Colors.textSecondary, fontSize: 11, fontWeight: "900", letterSpacing: 1 },
  authTitle: { color: Colors.text, fontSize: 24, fontWeight: "900", textAlign: "center" },
  authSubtitle: {
    color: Colors.textSecondary,
    fontSize: 13,
    lineHeight: 20,
    textAlign: "center",
    marginBottom: 4,
  },
  input: {
    width: "100%",
    minHeight: 48,
    borderRadius: 6,
    borderWidth: 2,
    borderColor: Colors.text,
    backgroundColor: Colors.background,
    paddingHorizontal: 14,
    color: Colors.text,
    fontSize: 14,
  },
  fullWidthBtn: { width: "100%", marginTop: 4 },
  linkButton: { minHeight: 40, justifyContent: "center", paddingHorizontal: 10 },
  linkText: {
    color: Colors.textSecondary,
    fontSize: 13,
    fontWeight: "800",
    textDecorationLine: "underline",
  },
  page: { flex: 1, backgroundColor: Colors.background },
  pageContent: { padding: 24, paddingBottom: 48, alignItems: "center" },
  shell: { width: "100%", maxWidth: 1120, gap: 18 },
  header: {
    padding: 20,
    borderRadius: 8,
    borderWidth: 2,
    borderColor: Colors.text,
    backgroundColor: Colors.surface,
    flexDirection: "row",
    flexWrap: "wrap",
    alignItems: "center",
    justifyContent: "space-between",
    gap: 16,
    shadowColor: Colors.text,
    shadowOffset: { width: 5, height: 5 },
    shadowOpacity: 1,
    shadowRadius: 0,
  },
  headerBrand: { flexDirection: "row", alignItems: "center", gap: 16 },
  headerTitle: { marginTop: 2, color: Colors.text, fontSize: 22, fontWeight: "900" },
  headerMeta: { marginTop: 3, color: Colors.textSecondary, fontSize: 12, fontWeight: "600" },
  headerActions: { flexDirection: "row", gap: 10 },
  iconBtn: {
    minHeight: 44,
    paddingHorizontal: 14,
    borderRadius: 6,
    borderWidth: 2,
    borderColor: Colors.text,
    backgroundColor: Colors.secondary,
    flexDirection: "row",
    alignItems: "center",
    gap: 7,
  },
  logoutBtn: {
    minHeight: 44,
    paddingHorizontal: 14,
    borderRadius: 6,
    borderWidth: 2,
    borderColor: Colors.text,
    backgroundColor: Colors.amber,
    flexDirection: "row",
    alignItems: "center",
    gap: 7,
  },
  iconBtnText: { color: Colors.text, fontSize: 13, fontWeight: "900" },
  errorBanner: {
    width: "100%",
    padding: 12,
    borderRadius: 6,
    borderWidth: 2,
    borderColor: Colors.error,
    backgroundColor: Colors.surface,
    flexDirection: "row",
    alignItems: "center",
    gap: 8,
  },
  errorText: { flex: 1, color: Colors.error, fontSize: 13, fontWeight: "700" },
  statsGrid: {
    flexDirection: "row",
    flexWrap: "wrap",
    gap: 12,
  },
  statCard: {
    flex: 1,
    minWidth: 160,
    padding: 16,
    borderRadius: 6,
    borderWidth: 2,
    borderColor: Colors.text,
    backgroundColor: Colors.surface,
    gap: 6,
  },
  statCardHighlight: { backgroundColor: Colors.secondary },
  statCardAlert: { backgroundColor: Colors.softAmber },
  statValue: { color: Colors.text, fontSize: 28, fontWeight: "900" },
  statLabel: { color: Colors.textSecondary, fontSize: 12, fontWeight: "800" },
  tabs: {
    flexDirection: "row",
    flexWrap: "wrap",
    gap: 10,
  },
  tab: {
    minHeight: 46,
    paddingHorizontal: 16,
    borderRadius: 6,
    borderWidth: 2,
    borderColor: Colors.text,
    backgroundColor: Colors.surface,
    flexDirection: "row",
    alignItems: "center",
    gap: 8,
  },
  tabActive: { backgroundColor: Colors.secondary },
  tabText: { color: Colors.text, fontSize: 13, fontWeight: "800" },
  tabTextActive: { fontWeight: "900" },
  panel: {
    padding: 18,
    borderRadius: 8,
    borderWidth: 2,
    borderColor: Colors.text,
    backgroundColor: Colors.surface,
    gap: 12,
  },
  loadingRow: { flexDirection: "row", alignItems: "center", gap: 10, paddingBottom: 8 },
  loadingText: { color: Colors.textSecondary, fontSize: 13, fontWeight: "700" },
  filterRow: { flexDirection: "row", flexWrap: "wrap", gap: 8, marginBottom: 14 },
  filterChip: {
    minHeight: 38,
    paddingHorizontal: 12,
    borderRadius: 5,
    borderWidth: 1.5,
    borderColor: Colors.text,
    backgroundColor: Colors.background,
    justifyContent: "center",
  },
  filterChipSelected: { backgroundColor: Colors.secondary },
  filterChipText: { color: Colors.text, fontSize: 12, fontWeight: "800" },
  rowCard: {
    padding: 14,
    marginBottom: 10,
    borderRadius: 6,
    borderWidth: 2,
    borderColor: Colors.text,
    backgroundColor: Colors.background,
    flexDirection: "row",
    flexWrap: "wrap",
    alignItems: "center",
    justifyContent: "space-between",
    gap: 12,
  },
  rowMain: { flex: 1, minWidth: 240, gap: 5 },
  rowTitleGroup: { flexDirection: "row", flexWrap: "wrap", alignItems: "center", gap: 8 },
  rowTitle: { color: Colors.text, fontSize: 15, fontWeight: "900" },
  rowReason: { color: Colors.text, fontSize: 13, fontWeight: "600" },
  rowMeta: { color: Colors.textSecondary, fontSize: 12, fontWeight: "600" },
  rowResolution: { color: Colors.text, fontSize: 12, fontWeight: "700", marginTop: 2 },
  reportNoteInput: {
    minHeight: 40,
    marginTop: 6,
    borderRadius: 5,
    borderWidth: 1.5,
    borderColor: Colors.text,
    backgroundColor: Colors.surface,
    paddingHorizontal: 10,
    color: Colors.text,
    fontSize: 12,
  },
  badge: {
    borderWidth: 1.5,
    borderColor: Colors.text,
    borderRadius: 4,
    paddingHorizontal: 7,
    paddingVertical: 2,
    backgroundColor: Colors.surface,
  },
  badgeLime: { backgroundColor: Colors.secondary },
  badgeAmber: { backgroundColor: Colors.softAmber },
  badgeCoral: { backgroundColor: Colors.amber },
  badgeText: { color: Colors.text, fontSize: 11, fontWeight: "800" },
  rowActions: { flexDirection: "row", flexWrap: "wrap", gap: 8 },
  actionBtn: {
    minHeight: 38,
    paddingHorizontal: 11,
    borderRadius: 5,
    borderWidth: 2,
    borderColor: Colors.text,
    backgroundColor: Colors.surface,
    flexDirection: "row",
    alignItems: "center",
    gap: 5,
  },
  actionBtnApprove: { backgroundColor: Colors.secondary },
  actionBtnDanger: { backgroundColor: Colors.amber },
  actionBtnText: { color: Colors.text, fontSize: 12, fontWeight: "900" },
  emptyBox: { paddingVertical: 32, alignItems: "center", gap: 10 },
  emptyTitle: { color: Colors.text, fontSize: 16, fontWeight: "900" },
  pressed: { opacity: 0.85, transform: [{ translateY: 1 }] },
});
