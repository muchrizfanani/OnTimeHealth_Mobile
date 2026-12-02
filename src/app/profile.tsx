import { Ionicons } from "@expo/vector-icons";
import { useRouter } from "expo-router";
import { useState } from "react";
import {
  ActivityIndicator,
  Alert,
  Platform,
  Pressable,
  ScrollView,
  StyleSheet,
  Switch,
  Text,
  TextInput,
  View,
} from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import BottomNav from "../components/BottomNav";
import { useApp } from "../context/AppContext";
import { useAuth } from "../context/AuthContext";
import { simulateCloudSync } from "../services/healthApiService";
import { colors, shadows } from "../styles/theme";

export default function ProfileScreen() {
  const router = useRouter();
  const insets = useSafeAreaInsets();

  const {
    userProfile,
    medicines,
    currentRole,
    switchRole,
    updateProfileName,
    isSeniorMode,
    toggleSeniorMode,
    soundEnabled,
    setSoundEnabled,
    stockAlertEnabled,
    setStockAlertEnabled,
    appState,
  } = useApp();

  const { user, signOut, authActionLoading } = useAuth();

  const [profileNameDraft, setProfileNameDraft] = useState<string | null>(null);

  // State untuk Cloud Sync
  const [isSyncingCloud, setIsSyncingCloud] = useState(false);
  const [lastSyncTime, setLastSyncTime] = useState<string | null>(null);
  const [syncId, setSyncId] = useState<string | null>(null);

  const showMessage = (title: string, message: string) => {
    if (Platform.OS === "web") {
      window.alert(`${title}\n\n${message}`);
    } else {
      Alert.alert(title, message);
    }
  };

  const handleCallDoctor = () => {
    showMessage(
      "Telepon Dokter",
      "Menghubungi dr. Hendra, Sp.PD (Klinik Mitra Sehat)..."
    );
  };

  const handleCallCaregiver = () => {
    showMessage(
      "Telepon Keluarga",
      "Menghubungi Rizky Fanani (Pendamping Pasien)..."
    );
  };

  const handleSwitchRolePress = (role: "patient" | "caregiver") => {
    switchRole(role);

    showMessage(
      "Peran Berhasil Diubah",
      role === "patient"
        ? "Anda sekarang masuk sebagai Pasien (Ibu Siti Rahma)."
        : "Anda sekarang masuk sebagai Pendamping (Keluarga Ibu Siti)."
    );
  };

  const handleSaveProfileName = () => {
    const cleanName = (profileNameDraft ?? userProfile.name).trim();
    if (!cleanName) {
      showMessage("Nama tidak valid", "Nama profil tidak boleh kosong.");
      return;
    }

    updateProfileName(cleanName);
    setProfileNameDraft(null);
    showMessage(
      "Profil diperbarui",
      "Nama yang sama sekarang digunakan di halaman Beranda dan Profil."
    );
  };

  // Cloud Sync Modul 3
  const handleSyncCloud = () => {
    setIsSyncingCloud(true);

    simulateCloudSync(userProfile.name, medicines.length)
      .then((syncRes) => {
        setLastSyncTime(syncRes.completedAt);
        setSyncId(syncRes.syncId);

        showMessage(
          "Sinkronisasi Cloud Berhasil",
          `Data obat ${userProfile.name} berhasil diunggah ke server cloud:\n\nID Sync: ${syncRes.syncId}\nStatus: ${syncRes.serverStatus}\nItem: ${syncRes.itemsUploaded} data obat\nWaktu: ${syncRes.completedAt}`
        );
      })
      .catch((err: Error) => {
        showMessage("Gagal Sinkronisasi", err.message);
      })
      .finally(() => {
        setIsSyncingCloud(false);
      });
  };

  // Sign Out: mendukung Web dan Android/iOS
  const handleLogout = async () => {
    const executeLogout = async () => {
      try {
        const res = await signOut();

        if (!res.success) {
          showMessage(
            "Gagal Keluar",
            res.error ?? "Tidak dapat mengakhiri sesi."
          );
        }
      } catch (error) {
        const message =
          error instanceof Error
            ? error.message
            : "Terjadi kesalahan saat keluar akun.";

        showMessage("Gagal Keluar", message);
      }
    };

    if (Platform.OS === "web") {
      const confirmed = window.confirm(
        "Apakah Anda yakin ingin keluar dari akun OnTimeHealth?"
      );

      if (confirmed) {
        await executeLogout();
      }

      return;
    }

    Alert.alert(
      "Keluar Akun",
      "Apakah Anda yakin ingin keluar dari sesi Supabase ini?",
      [
        {
          text: "Batal",
          style: "cancel",
        },
        {
          text: "Keluar",
          style: "destructive",
          onPress: () => {
            void executeLogout();
          },
        },
      ]
    );
  };

  return (
    <View style={styles.container}>
      <View
        style={[
          styles.content,
          {
            paddingTop: insets.top + 10,
            paddingBottom: insets.bottom + 80,
          },
        ]}
      >
        <ScrollView showsVerticalScrollIndicator={false}>
          {/* Header */}
          <View style={styles.header}>
            <Text style={styles.badgeText}>AKUN & PENGATURAN</Text>
            <Text style={[styles.title, isSeniorMode && { fontSize: 26 }]}>
              Profil Pengguna
            </Text>
            <Text style={styles.subtitle}>
              Kelola data kesehatan, sinkronisasi cloud & kontak darurat
            </Text>
          </View>

          {/* User Profile Card */}
          <View style={styles.profileCard}>
            <View style={styles.profileRow}>
              <View style={styles.avatarWrap}>
                <Text style={styles.avatarLetter}>
                  {userProfile.name.charAt(0)}
                </Text>
                <View style={styles.onlineDot} />
              </View>

              <View style={{ flex: 1, marginLeft: 14 }}>
                <Text
                  style={[
                    styles.userName,
                    isSeniorMode && { fontSize: 22 },
                  ]}
                >
                  {userProfile.name}
                </Text>

                <Text style={styles.userMeta}>
                  {userProfile.gender} • {userProfile.age} Tahun
                </Text>

                {user?.email && (
                  <Text style={styles.userEmailText} numberOfLines={1}>
                    {user.email}
                  </Text>
                )}

                <View style={styles.roleBadge}>
                  <Ionicons
                    name={currentRole === "patient" ? "person" : "people"}
                    size={12}
                    color={colors.primary}
                  />
                  <Text style={styles.roleBadgeText}>
                    {currentRole === "patient"
                      ? "Pasien Utama"
                      : "Mode Pendamping (Caregiver)"}
                  </Text>
                </View>
              </View>
            </View>

            {/* Health Conditions */}
            <View style={styles.conditionBox}>
              <View style={{ flexDirection: "row", alignItems: "center", gap: 6 }}>
                <Ionicons name="fitness" size={16} color={colors.primary} />
                <Text style={styles.conditionTitle}>
                  Diagnosis / Riwayat Medis
                </Text>
              </View>
              <Text style={styles.conditionText}>
                {userProfile.condition}
              </Text>
            </View>
          </View>

          <View style={styles.sectionBox}>
            <Text style={styles.sectionTitle}>Nama profil bersama</Text>
            <Text style={styles.sectionDesc}>
              Perubahan disimpan pada state global dan ditampilkan di Beranda.
            </Text>
            <TextInput
              value={profileNameDraft ?? userProfile.name}
              onChangeText={setProfileNameDraft}
              placeholder="Masukkan nama"
              placeholderTextColor={colors.textMuted}
              style={styles.profileNameInput}
              accessibilityLabel="Nama profil"
              returnKeyType="done"
              onSubmitEditing={handleSaveProfileName}
            />
            <Pressable
              style={styles.saveProfileNameButton}
              onPress={handleSaveProfileName}
              accessibilityRole="button"
            >
              <Text style={styles.saveProfileNameButtonText}>Simpan nama</Text>
            </Pressable>
          </View>

          {/* Cloud Sync */}
          <View style={styles.sectionBox}>
            <View style={{ flexDirection: "row", alignItems: "center", gap: 8 }}>
              <View style={styles.cloudIconBox}>
                <Ionicons name="cloud-upload" size={20} color={colors.primary} />
              </View>

              <View style={{ flex: 1 }}>
                <Text style={styles.sectionTitle}>
                  Sinkronisasi Cloud Medis
                </Text>
                <Text style={styles.sectionSub}>
                  Uji Custom Promise: .resolve(), .reject(), dan .then()
                </Text>
              </View>
            </View>

            <Text style={styles.cloudDesc}>
              Unggah {medicines.length} jadwal obat aktif ke server database
              keluarga/dokter secara asynchronous.
            </Text>

            {lastSyncTime && (
              <View style={styles.syncBadgeBox}>
                <Ionicons
                  name="checkmark-done-circle"
                  size={16}
                  color={colors.primary}
                />
                <Text style={styles.syncBadgeText}>
                  Tersinkron ({syncId}): {lastSyncTime}
                </Text>
              </View>
            )}

            <Pressable
              style={[
                styles.syncBtn,
                isSyncingCloud && { opacity: 0.7 },
              ]}
              onPress={handleSyncCloud}
              disabled={isSyncingCloud}
            >
              {isSyncingCloud ? (
                <>
                  <ActivityIndicator size="small" color="#FFF" />
                  <Text style={styles.syncBtnText}>
                    Menghubungi Cloud Server...
                  </Text>
                </>
              ) : (
                <>
                  <Ionicons
                    name="cloud-upload-outline"
                    size={18}
                    color="#FFF"
                  />
                  <Text style={styles.syncBtnText}>
                    Sinkronkan Jadwal Sekarang (.then)
                  </Text>
                </>
              )}
            </Pressable>
          </View>

          {/* Role Switcher */}
          <View style={styles.sectionBox}>
            <Text style={styles.sectionTitle}>Pilih Peran Aplikasi</Text>
            <Text style={styles.sectionDesc}>
              Beralih antara mode Pasien pribadi dan Pendamping Keluarga:
            </Text>

            <View style={styles.roleSelectorRow}>
              <Pressable
                style={[
                  styles.roleSelectorCard,
                  currentRole === "patient" && styles.roleSelectorCardActive,
                ]}
                onPress={() => handleSwitchRolePress("patient")}
              >
                <Ionicons
                  name="person"
                  size={20}
                  color={
                    currentRole === "patient"
                      ? colors.primary
                      : colors.textSecondary
                  }
                />
                <Text
                  style={[
                    styles.roleSelectorTitle,
                    currentRole === "patient" &&
                      styles.roleSelectorTitleActive,
                  ]}
                >
                  Pasien
                </Text>
                <Text style={styles.roleSelectorDesc}>Ibu Siti Rahma</Text>
              </Pressable>

              <Pressable
                style={[
                  styles.roleSelectorCard,
                  currentRole === "caregiver" && styles.roleSelectorCardActive,
                ]}
                onPress={() => handleSwitchRolePress("caregiver")}
              >
                <Ionicons
                  name="heart-half"
                  size={20}
                  color={
                    currentRole === "caregiver"
                      ? colors.primary
                      : colors.textSecondary
                  }
                />
                <Text
                  style={[
                    styles.roleSelectorTitle,
                    currentRole === "caregiver" &&
                      styles.roleSelectorTitleActive,
                  ]}
                >
                  Pendamping
                </Text>
                <Text style={styles.roleSelectorDesc}>Rizky Fanani</Text>
              </Pressable>
            </View>
          </View>

          {/* Accessibility */}
          <View style={styles.sectionBox}>
            <Text style={styles.sectionTitle}>
              Aksesibilitas & Pengingat
            </Text>

            <View style={styles.lifecycleStatus}>
              <View style={styles.settingIconBox}>
                <Ionicons
                  name={appState === "active" ? "phone-portrait-outline" : "pause-outline"}
                  size={20}
                  color={colors.primary}
                />
              </View>
              <View style={{ flex: 1, marginLeft: 12 }}>
                <Text style={styles.settingLabel}>Lifecycle aplikasi</Text>
                <Text style={styles.settingSub}>
                  Status saat ini:{" "}
                  {appState === "background"
                    ? "di latar belakang"
                    : appState === "inactive"
                      ? "transisi / tidak aktif"
                      : appState === "active"
                        ? "aktif di foreground"
                        : "memeriksa status"}
                </Text>
              </View>
            </View>

            <View style={styles.settingRow}>
              <View style={styles.settingIconBox}>
                <Ionicons
                  name="text-outline"
                  size={20}
                  color={colors.primary}
                />
              </View>

              <View style={{ flex: 1, marginLeft: 12 }}>
                <Text
                  style={[
                    styles.settingLabel,
                    isSeniorMode && { fontSize: 16 },
                  ]}
                >
                  Mode Lansia (Senior UI)
                </Text>
                <Text style={styles.settingSub}>
                  Perbesar ukuran huruf, kontras warna tinggi & tombol besar
                </Text>
              </View>

              <Switch
                value={isSeniorMode}
                onValueChange={toggleSeniorMode}
                trackColor={{ false: "#CBD5E1", true: colors.primary }}
                thumbColor="#FFF"
              />
            </View>

            <View style={[styles.settingRow, { marginTop: 12 }]}>
              <View style={styles.settingIconBox}>
                <Ionicons
                  name="volume-high-outline"
                  size={20}
                  color={colors.primary}
                />
              </View>

              <View style={{ flex: 1, marginLeft: 12 }}>
                <Text style={styles.settingLabel}>Suara Alarm Keras</Text>
                <Text style={styles.settingSub}>
                  Bunyikan alarm saat jadwal obat tiba
                </Text>
              </View>

              <Switch
                value={soundEnabled}
                onValueChange={setSoundEnabled}
                trackColor={{ false: "#CBD5E1", true: colors.primary }}
                thumbColor="#FFF"
              />
            </View>

            <View style={[styles.settingRow, { marginTop: 12 }]}>
              <View style={styles.settingIconBox}>
                <Ionicons
                  name="cube-outline"
                  size={20}
                  color={colors.primary}
                />
              </View>

              <View style={{ flex: 1, marginLeft: 12 }}>
                <Text style={styles.settingLabel}>
                  Peringatan Stok Obat
                </Text>
                <Text style={styles.settingSub}>
                  Kirim notifikasi bila stok tersisa ≤ 3 dosis
                </Text>
              </View>

              <Switch
                value={stockAlertEnabled}
                onValueChange={setStockAlertEnabled}
                trackColor={{ false: "#CBD5E1", true: colors.primary }}
                thumbColor="#FFF"
              />
            </View>
          </View>

          {/* Emergency Contacts */}
          <View style={styles.sectionBox}>
            <Text style={styles.sectionTitle}>
              Kontak Darurat & Pendamping
            </Text>
            <Text style={styles.sectionDesc}>
              Akses cepat menghubungi dokter dan pengasuh bila dibutuhkan:
            </Text>

            <View style={styles.contactCard}>
              <View style={styles.contactAvatar}>
                <Ionicons name="medkit" size={20} color={colors.primary} />
              </View>

              <View style={{ flex: 1, marginLeft: 12 }}>
                <Text style={styles.contactName}>dr. Hendra, Sp.PD</Text>
                <Text style={styles.contactRole}>
                  Dokter Spesialis Penyakit Dalam
                </Text>
                <Text style={styles.contactPhone}>0812-3456-7890</Text>
              </View>

              <Pressable
                style={styles.callIconBtn}
                onPress={handleCallDoctor}
              >
                <Ionicons name="call" size={18} color="#FFF" />
              </Pressable>
            </View>

            <View style={[styles.contactCard, { marginTop: 10 }]}>
              <View
                style={[
                  styles.contactAvatar,
                  { backgroundColor: "#FEF3C7" },
                ]}
              >
                <Ionicons name="heart" size={20} color="#B45309" />
              </View>

              <View style={{ flex: 1, marginLeft: 12 }}>
                <Text style={styles.contactName}>Rizky Fanani</Text>
                <Text style={styles.contactRole}>
                  Keluarga / Caregiver Pendamping
                </Text>
                <Text style={styles.contactPhone}>0821-9876-5432</Text>
              </View>

              <Pressable
                style={[
                  styles.callIconBtn,
                  { backgroundColor: "#0D9488" },
                ]}
                onPress={handleCallCaregiver}
              >
                <Ionicons name="call" size={18} color="#FFF" />
              </Pressable>
            </View>
          </View>

          {/* App Info & Logout */}
          <View style={styles.sectionBox}>
            <Pressable
              style={styles.menuRow}
              onPress={() => router.push("/explore")}
            >
              <Ionicons
                name="book-outline"
                size={20}
                color={colors.primary}
              />
              <Text style={styles.menuLabel}>
                Pusat Edukasi & Penggunaan Obat
              </Text>
              <Ionicons
                name="chevron-forward"
                size={18}
                color={colors.textMuted}
              />
            </Pressable>

            <View style={styles.menuDivider} />

            <Pressable
              style={styles.menuRow}
              onPress={() =>
                showMessage(
                  "OnTimeHealth v1.0.0",
                  "Aplikasi Pengingat & Pemantau Kepatuhan Minum Obat Berbasis Mobile Expo & React Native."
                )
              }
            >
              <Ionicons
                name="information-circle-outline"
                size={20}
                color={colors.primary}
              />
              <Text style={styles.menuLabel}>
                Tentang Aplikasi & Versi
              </Text>
              <Text style={styles.versionTag}>v1.0.0</Text>
            </Pressable>

            <View style={styles.menuDivider} />

            <Pressable
              style={[
                styles.logoutBtn,
                authActionLoading && { opacity: 0.6 },
              ]}
              onPress={handleLogout}
              disabled={authActionLoading}
            >
              {authActionLoading ? (
                <ActivityIndicator
                  size="small"
                  color={colors.statusMissed}
                />
              ) : (
                <Ionicons
                  name="log-out-outline"
                  size={20}
                  color={colors.statusMissed}
                />
              )}

              <Text style={styles.logoutText}>
                {authActionLoading
                  ? "Mengakhiri Sesi..."
                  : "Keluar Akun (Sign Out)"}
              </Text>
            </Pressable>
          </View>
        </ScrollView>
      </View>

      <BottomNav />
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: colors.background,
  },
  content: {
    flex: 1,
    paddingHorizontal: 20,
  },
  header: {
    marginBottom: 16,
  },
  badgeText: {
    fontSize: 11,
    fontWeight: "800",
    color: colors.primary,
    letterSpacing: 0.6,
  },
  title: {
    fontSize: 22,
    fontWeight: "900",
    color: colors.textPrimary,
    marginTop: 2,
  },
  subtitle: {
    fontSize: 12,
    color: colors.textSecondary,
    marginTop: 2,
  },
  profileCard: {
    backgroundColor: colors.cardBackground,
    borderRadius: 22,
    padding: 18,
    borderWidth: 1,
    borderColor: colors.border,
    marginBottom: 14,
    ...shadows.subtle,
  },
  profileRow: {
    flexDirection: "row",
    alignItems: "center",
  },
  avatarWrap: {
    width: 56,
    height: 56,
    borderRadius: 28,
    backgroundColor: colors.primaryLight,
    alignItems: "center",
    justifyContent: "center",
    borderWidth: 2,
    borderColor: colors.borderTeal,
    position: "relative",
    ...shadows.subtle,
  },
  avatarLetter: {
    fontSize: 24,
    fontWeight: "900",
    color: colors.primaryDark,
  },
  onlineDot: {
    width: 12,
    height: 12,
    borderRadius: 6,
    backgroundColor: "#10B981",
    position: "absolute",
    bottom: 0,
    right: 0,
    borderWidth: 2,
    borderColor: "#FFF",
  },
  userName: {
    fontSize: 18,
    fontWeight: "900",
    color: colors.textPrimary,
  },
  userMeta: {
    fontSize: 12,
    color: colors.textSecondary,
    marginTop: 2,
    fontWeight: "600",
  },
  userEmailText: {
    fontSize: 12,
    color: colors.primaryDark,
    marginTop: 2,
    fontWeight: "700",
  },
  roleBadge: {
    flexDirection: "row",
    alignItems: "center",
    gap: 4,
    backgroundColor: colors.primaryLightest,
    paddingHorizontal: 8,
    paddingVertical: 3,
    borderRadius: 8,
    alignSelf: "flex-start",
    marginTop: 6,
    borderWidth: 1,
    borderColor: colors.borderTeal,
  },
  roleBadgeText: {
    fontSize: 11,
    fontWeight: "800",
    color: colors.primaryDark,
  },
  conditionBox: {
    backgroundColor: "#F8FAFC",
    borderRadius: 14,
    padding: 12,
    marginTop: 14,
    borderWidth: 1,
    borderColor: colors.border,
  },
  conditionTitle: {
    fontSize: 12,
    fontWeight: "800",
    color: colors.primaryDark,
  },
  conditionText: {
    fontSize: 13,
    fontWeight: "600",
    color: colors.textPrimary,
    marginTop: 4,
  },
  sectionBox: {
    backgroundColor: colors.cardBackground,
    borderRadius: 20,
    padding: 18,
    borderWidth: 1,
    borderColor: colors.border,
    marginBottom: 14,
    ...shadows.subtle,
  },
  cloudIconBox: {
    width: 36,
    height: 36,
    borderRadius: 10,
    backgroundColor: colors.primaryLight,
    alignItems: "center",
    justifyContent: "center",
  },
  sectionTitle: {
    fontSize: 15,
    fontWeight: "800",
    color: colors.textPrimary,
  },
  sectionSub: {
    fontSize: 11,
    color: colors.textSecondary,
    marginTop: 1,
  },
  cloudDesc: {
    fontSize: 12,
    color: colors.textSecondary,
    marginTop: 8,
    lineHeight: 18,
  },
  syncBadgeBox: {
    flexDirection: "row",
    alignItems: "center",
    gap: 6,
    backgroundColor: colors.primaryLightest,
    paddingHorizontal: 10,
    paddingVertical: 6,
    borderRadius: 10,
    marginTop: 10,
    borderWidth: 1,
    borderColor: colors.borderTeal,
  },
  syncBadgeText: {
    fontSize: 11,
    color: colors.primaryDark,
    fontWeight: "700",
  },
  syncBtn: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    backgroundColor: colors.primary,
    borderRadius: 14,
    paddingVertical: 13,
    gap: 8,
    marginTop: 12,
    ...shadows.subtle,
  },
  syncBtnText: {
    color: "#FFF",
    fontSize: 13,
    fontWeight: "800",
  },
  sectionDesc: {
    fontSize: 12,
    color: colors.textSecondary,
    marginTop: 2,
    marginBottom: 12,
  },
  profileNameInput: {
    minHeight: 46,
    borderWidth: 1,
    borderColor: colors.border,
    borderRadius: 12,
    backgroundColor: "#F8FAFC",
    paddingHorizontal: 13,
    color: colors.textPrimary,
    fontSize: 14,
  },
  saveProfileNameButton: {
    alignItems: "center",
    justifyContent: "center",
    backgroundColor: colors.primary,
    borderRadius: 12,
    minHeight: 44,
    marginTop: 10,
  },
  saveProfileNameButtonText: {
    color: "#FFF",
    fontSize: 13,
    fontWeight: "800",
  },
  lifecycleStatus: {
    flexDirection: "row",
    alignItems: "center",
    marginBottom: 14,
    paddingBottom: 14,
    borderBottomWidth: 1,
    borderBottomColor: colors.border,
  },
  roleSelectorRow: {
    flexDirection: "row",
    gap: 10,
  },
  roleSelectorCard: {
    flex: 1,
    backgroundColor: "#F8FAFC",
    borderRadius: 16,
    padding: 14,
    borderWidth: 1.5,
    borderColor: colors.border,
    alignItems: "center",
  },
  roleSelectorCardActive: {
    backgroundColor: colors.primaryLightest,
    borderColor: colors.primary,
  },
  roleSelectorTitle: {
    fontSize: 14,
    fontWeight: "800",
    color: colors.textSecondary,
    marginTop: 6,
  },
  roleSelectorTitleActive: {
    color: colors.primaryDark,
  },
  roleSelectorDesc: {
    fontSize: 11,
    color: colors.textMuted,
    marginTop: 2,
  },
  settingRow: {
    flexDirection: "row",
    alignItems: "center",
  },
  settingIconBox: {
    width: 38,
    height: 38,
    borderRadius: 12,
    backgroundColor: colors.primaryLightest,
    alignItems: "center",
    justifyContent: "center",
  },
  settingLabel: {
    fontSize: 14,
    fontWeight: "800",
    color: colors.textPrimary,
  },
  settingSub: {
    fontSize: 11,
    color: colors.textSecondary,
    marginTop: 1,
  },
  contactCard: {
    flexDirection: "row",
    alignItems: "center",
    backgroundColor: "#F8FAFC",
    borderRadius: 16,
    padding: 12,
    borderWidth: 1,
    borderColor: colors.border,
  },
  contactAvatar: {
    width: 42,
    height: 42,
    borderRadius: 14,
    backgroundColor: colors.primaryLight,
    alignItems: "center",
    justifyContent: "center",
  },
  contactName: {
    fontSize: 14,
    fontWeight: "800",
    color: colors.textPrimary,
  },
  contactRole: {
    fontSize: 11,
    color: colors.textSecondary,
    marginTop: 1,
  },
  contactPhone: {
    fontSize: 11,
    color: colors.primary,
    fontWeight: "700",
    marginTop: 2,
  },
  callIconBtn: {
    width: 38,
    height: 38,
    borderRadius: 19,
    backgroundColor: "#10B981",
    alignItems: "center",
    justifyContent: "center",
    ...shadows.subtle,
  },
  menuRow: {
    flexDirection: "row",
    alignItems: "center",
    paddingVertical: 10,
  },
  menuLabel: {
    flex: 1,
    fontSize: 13,
    fontWeight: "700",
    color: colors.textPrimary,
    marginLeft: 12,
  },
  versionTag: {
    fontSize: 12,
    color: colors.textMuted,
    fontWeight: "600",
  },
  menuDivider: {
    height: 1,
    backgroundColor: "#F1F5F9",
    marginVertical: 4,
  },
  logoutBtn: {
    flexDirection: "row",
    alignItems: "center",
    paddingVertical: 10,
  },
  logoutText: {
    fontSize: 13,
    fontWeight: "800",
    color: colors.statusMissed,
    marginLeft: 12,
  },
});
