import { Ionicons } from "@expo/vector-icons";
import { useRouter } from "expo-router";
import React, { useState } from "react";
import {
  ActivityIndicator,
  Alert,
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
import { colors, shadows } from "../styles/theme";

function readableError(problem: unknown, fallback: string) {
  if (problem && typeof problem === "object") {
    const error = problem as { message?: unknown; code?: unknown };
    const code = typeof error.code === "string" ? error.code : "";
    const message = typeof error.message === "string" ? error.message : "";
    if (code.startsWith("PGRST") || code === "42703" || code === "42883") {
      return "Database Supabase belum diperbarui. Terapkan migration terbaru, lalu coba lagi.";
    }
    if (message) return message;
  }
  return problem instanceof Error ? problem.message : fallback;
}

function ProfileEditor({
  profile,
  onSave,
}: {
  profile: { name: string; age?: number; gender?: "Laki-laki" | "Perempuan"; condition: string };
  onSave: (profile: { name: string; age?: number; gender?: "Laki-laki" | "Perempuan"; condition: string }) => Promise<void>;
}) {
  const [name, setName] = useState(profile.name);
  const [age, setAge] = useState(profile.age ? String(profile.age) : "");
  const [gender, setGender] = useState(profile.gender);
  const [condition, setCondition] = useState(profile.condition);
  const [saving, setSaving] = useState(false);

  const save = async () => {
    if (!name.trim()) return Alert.alert("Nama wajib diisi", "Masukkan nama yang ingin ditampilkan.");
    const parsedAge = age.trim() ? Number(age) : undefined;
    if (parsedAge !== undefined && (!Number.isInteger(parsedAge) || parsedAge < 1 || parsedAge > 120)) {
      return Alert.alert("Umur tidak valid", "Masukkan umur antara 1 sampai 120 tahun.");
    }
    setSaving(true);
    try {
      await onSave({ name: name.trim(), age: parsedAge, gender, condition: condition.trim() });
      Alert.alert("Profil tersimpan", "Perubahan profil berhasil disimpan.");
    } catch (error) {
      Alert.alert("Gagal menyimpan", readableError(error, "Coba lagi."));
    } finally {
      setSaving(false);
    }
  };

  return (
    <View style={styles.sectionBox}>
      <Text style={styles.sectionTitle}>Lengkapi Profil</Text>
      <Text style={styles.sectionDesc}>Riwayat medis diisi oleh Anda dan bukan diagnosis dari aplikasi.</Text>
      <Text style={styles.inputLabel}>Nama</Text>
      <TextInput style={styles.profileInput} value={name} onChangeText={setName} placeholder="Nama lengkap" autoCapitalize="words" />
      <Text style={styles.inputLabel}>Umur (opsional)</Text>
      <TextInput style={styles.profileInput} value={age} onChangeText={(value) => setAge(value.replace(/[^0-9]/g, ""))} placeholder="Contoh: 60" keyboardType="number-pad" />
      <Text style={styles.inputLabel}>Gender (opsional)</Text>
      <View style={styles.genderRow}>
        {(["Perempuan", "Laki-laki"] as const).map((item) => (
          <Pressable key={item} style={[styles.genderButton, gender === item && styles.genderButtonActive]} onPress={() => setGender(gender === item ? undefined : item)}>
            <Text style={[styles.genderButtonText, gender === item && styles.genderButtonTextActive]}>{item}</Text>
          </Pressable>
        ))}
      </View>
      <Text style={styles.inputLabel}>Riwayat medis (opsional)</Text>
      <TextInput style={[styles.profileInput, styles.profileTextarea]} value={condition} onChangeText={setCondition} placeholder="Tulis sesuai informasi dari tenaga kesehatan" multiline textAlignVertical="top" />
      <Pressable style={[styles.syncBtn, saving && { opacity: 0.7 }]} disabled={saving} onPress={save}>
        {saving ? <ActivityIndicator color="#FFF" /> : <Text style={styles.syncBtnText}>Simpan Profil</Text>}
      </Pressable>
    </View>
  );
}

function CaregiverConnectionCard({
  role, linkedPatient, connectedCaregivers, isLoading, error, createInvite, redeemInvite, unlink, disconnectCaregiver,
}: {
  role: "patient" | "caregiver";
  linkedPatient: { id: string; name: string; condition: string } | null;
  connectedCaregivers: { id: string; name: string }[];
  isLoading: boolean;
  error: string | null;
  createInvite: () => Promise<string>;
  redeemInvite: (code: string) => Promise<void>;
  unlink: () => Promise<void>;
  disconnectCaregiver: (caregiverId: string) => Promise<void>;
}) {
  const [code, setCode] = useState("");
  const [invite, setInvite] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  const run = async (action: () => Promise<void>) => {
    setBusy(true);
    try { await action(); }
    catch (problem) { Alert.alert("Tidak berhasil", readableError(problem, "Coba lagi.")); }
    finally { setBusy(false); }
  };

  return (
    <View style={styles.sectionBox}>
      <Text style={styles.sectionTitle}>Hubungan Pendamping</Text>
      {error ? <Text style={styles.sectionDesc}>{error}</Text> : null}
      {role === "patient" ? <>
        <Text style={styles.sectionDesc}>Buat kode dan bagikan langsung kepada pendamping. Kode berlaku 30 menit dan hanya dapat digunakan sekali.</Text>
        {invite ? <View style={styles.inviteCodeBox}><Text style={styles.inviteCode}>{invite}</Text></View> : null}
        {isLoading ? <Text style={styles.sectionDesc}>Memeriksa status pendamping...</Text> : connectedCaregivers.map((caregiver) => (
          <View key={caregiver.id} style={styles.connectedCaregiverRow}>
            <Text style={styles.linkedPatientName}>Terhubung: {caregiver.name}</Text>
            <Pressable style={styles.unlinkButton} onPress={() => Alert.alert("Putuskan pendamping?", `${caregiver.name} tidak dapat melihat data Anda lagi.`, [{ text: "Batal", style: "cancel" }, { text: "Putuskan", style: "destructive", onPress: () => void run(() => disconnectCaregiver(caregiver.id)) }])}>
              <Text style={styles.unlinkText}>Putuskan</Text>
            </Pressable>
          </View>
        ))}
        <Pressable style={[styles.syncBtn, busy && { opacity: 0.7 }]} disabled={busy} onPress={() => void run(async () => setInvite(await createInvite()))}>
          {busy ? <ActivityIndicator color="#FFF" /> : <Text style={styles.syncBtnText}>Buat Kode Undangan</Text>}
        </Pressable>
      </> : <>
        {isLoading ? <Text style={styles.sectionDesc}>Memuat hubungan akun...</Text> : linkedPatient ? <>
          <Text style={styles.linkedPatientName}>Terhubung dengan {linkedPatient.name}</Text>
          <Text style={styles.sectionDesc}>{linkedPatient.condition || "Riwayat medis belum diisi"}</Text>
          <Pressable style={[styles.unlinkButton, busy && { opacity: 0.7 }]} disabled={busy} onPress={() => Alert.alert("Putuskan hubungan?", "Anda tidak akan dapat melihat jadwal pasien ini.", [{ text: "Batal", style: "cancel" }, { text: "Putuskan", style: "destructive", onPress: () => void run(unlink) }])}>
            <Text style={styles.unlinkText}>Putuskan Hubungan</Text>
          </Pressable>
        </> : <>
          <Text style={styles.sectionDesc}>Masukkan kode undangan yang diberikan pasien.</Text>
          <TextInput style={styles.profileInput} value={code} onChangeText={(value) => setCode(value.toUpperCase())} placeholder="Kode undangan" autoCapitalize="characters" />
          <Pressable style={[styles.syncBtn, busy && { opacity: 0.7 }]} disabled={busy || !code.trim()} onPress={() => void run(() => redeemInvite(code))}>
            {busy ? <ActivityIndicator color="#FFF" /> : <Text style={styles.syncBtnText}>Hubungkan ke Pasien</Text>}
          </Pressable>
        </>}
      </>}
    </View>
  );
}

export default function ProfileScreen() {
  const router = useRouter();
  const insets = useSafeAreaInsets();
  const {
    userProfile, currentRole, isSeniorMode, toggleSeniorMode,
    saveProfile, linkedPatient, connectedCaregivers, isLoadingRelationship, relationshipError,
    createCaregiverInvite, redeemCaregiverInvite, unlinkPatient, disconnectCaregiver,
  } = useApp();
  const { signOut } = useAuth();

  const [soundEnabled, setSoundEnabled] = useState(true);
  const [stockAlertEnabled, setStockAlertEnabled] = useState(true);

  const handleLogout = () => {
    Alert.alert("Keluar Akun", "Apakah Anda ingin keluar atau berganti akun?", [
      { text: "Batal", style: "cancel" },
      {
        text: "Keluar",
        style: "destructive",
        onPress: async () => {
          try {
            await signOut();
          } catch (error) {
            Alert.alert(
              "Gagal keluar",
              error instanceof Error ? error.message : "Silakan coba lagi.",
            );
          }
        },
      },
    ]);
  };

  return (
    <View style={styles.container}>
      <View style={[styles.content, { paddingTop: insets.top + 10 }]}>
        <ScrollView
          style={styles.scrollView}
          contentContainerStyle={styles.scrollContent}
          showsVerticalScrollIndicator={false}
        >
          {/* Header */}
          <View style={styles.header}>
            <Text style={styles.badgeText}>AKUN & PENGATURAN</Text>
            <Text style={[styles.title, isSeniorMode && { fontSize: 26 }]}>
              Profil Pengguna
            </Text>
            <Text style={styles.subtitle}>
              Kelola profil akun dan hubungan pendamping
            </Text>
          </View>

          {/* User Profile Card */}
          <View style={styles.profileCard}>
            <View style={styles.profileRow}>
              <View style={styles.avatarWrap}>
                <Text style={styles.avatarLetter}>{userProfile.name.charAt(0)}</Text>
                <View style={styles.onlineDot} />
              </View>

              <View style={{ flex: 1, marginLeft: 14 }}>
                <Text style={[styles.userName, isSeniorMode && { fontSize: 22 }]}>
                  {userProfile.name}
                </Text>
                <Text style={styles.userMeta}>
                  {[userProfile.gender, userProfile.age ? `${userProfile.age} Tahun` : null].filter(Boolean).join(" • ") || "Profil belum dilengkapi"}
                </Text>
                <View style={styles.roleBadge}>
                  <Ionicons
                    name={currentRole === "patient" ? "person" : "people"}
                    size={12}
                    color={colors.primary}
                  />
                  <Text style={styles.roleBadgeText}>
                    {currentRole === "patient" ? "Pasien Utama" : "Mode Pendamping (Caregiver)"}
                  </Text>
                </View>
              </View>
            </View>

            {/* Health Conditions Box */}
            <View style={styles.conditionBox}>
              <View style={{ flexDirection: "row", alignItems: "center", gap: 6 }}>
                <Ionicons name="fitness" size={16} color={colors.primary} />
                <Text style={styles.conditionTitle}>Diagnosis / Riwayat Medis</Text>
              </View>
              <Text style={styles.conditionText}>{userProfile.condition || "Riwayat medis belum diisi"}</Text>
            </View>
          </View>

          <ProfileEditor
            key={`${userProfile.name}-${userProfile.age ?? ""}-${userProfile.gender ?? ""}-${userProfile.condition}`}
            profile={userProfile}
            onSave={saveProfile}
          />

          <CaregiverConnectionCard
            role={currentRole}
            linkedPatient={linkedPatient}
            connectedCaregivers={connectedCaregivers}
            isLoading={isLoadingRelationship}
            error={relationshipError}
            createInvite={createCaregiverInvite}
            redeemInvite={redeemCaregiverInvite}
            unlink={unlinkPatient}
            disconnectCaregiver={disconnectCaregiver}
          />

          {/* Accessibility & Senior Mode */}
          <View style={styles.sectionBox}>
            <Text style={styles.sectionTitle}>Aksesibilitas & Pengingat</Text>

            {/* Senior Mode Toggle */}
            <View style={styles.settingRow}>
              <View style={styles.settingIconBox}>
                <Ionicons name="text-outline" size={20} color={colors.primary} />
              </View>
              <View style={{ flex: 1, marginLeft: 12 }}>
                <Text style={[styles.settingLabel, isSeniorMode && { fontSize: 16 }]}>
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

            {/* Sound Toggle */}
            <View style={[styles.settingRow, { marginTop: 12 }]}>
              <View style={styles.settingIconBox}>
                <Ionicons name="volume-high-outline" size={20} color={colors.primary} />
              </View>
              <View style={{ flex: 1, marginLeft: 12 }}>
                <Text style={styles.settingLabel}>Preferensi Suara Alarm</Text>
                <Text style={styles.settingSub}>Preferensi demo; alarm belum dijadwalkan</Text>
              </View>
              <Switch
                value={soundEnabled}
                onValueChange={setSoundEnabled}
                trackColor={{ false: "#CBD5E1", true: colors.primary }}
                thumbColor="#FFF"
              />
            </View>

            {/* Refill Stock Alert */}
            <View style={[styles.settingRow, { marginTop: 12 }]}>
              <View style={styles.settingIconBox}>
                <Ionicons name="cube-outline" size={20} color={colors.primary} />
              </View>
              <View style={{ flex: 1, marginLeft: 12 }}>
                <Text style={styles.settingLabel}>Preferensi Peringatan Stok</Text>
                <Text style={styles.settingSub}>Preferensi demo; notifikasi belum aktif</Text>
              </View>
              <Switch
                value={stockAlertEnabled}
                onValueChange={setStockAlertEnabled}
                trackColor={{ false: "#CBD5E1", true: colors.primary }}
                thumbColor="#FFF"
              />
            </View>
          </View>

          {/* App Info & Logout */}
          <View style={styles.sectionBox}>
            <Pressable
              style={styles.menuRow}
              onPress={() => router.push("/explore")}
            >
              <Ionicons name="book-outline" size={20} color={colors.primary} />
              <Text style={styles.menuLabel}>Pusat Edukasi & Penggunaan Obat</Text>
              <Ionicons name="chevron-forward" size={18} color={colors.textMuted} />
            </Pressable>

            <View style={styles.menuDivider} />

            <Pressable
              style={styles.menuRow}
              onPress={() =>
                Alert.alert(
                  "OnTimeHealth v1.0.0",
                  "Aplikasi Pengingat & Pemantau Kepatuhan Minum Obat Berbasis Mobile Expo & React Native."
                )
              }
            >
              <Ionicons name="information-circle-outline" size={20} color={colors.primary} />
              <Text style={styles.menuLabel}>Tentang Aplikasi & Versi</Text>
              <Text style={styles.versionTag}>v1.0.0</Text>
            </Pressable>

            <View style={styles.menuDivider} />

            <Pressable style={styles.logoutBtn} onPress={handleLogout}>
              <Ionicons name="log-out-outline" size={20} color={colors.statusMissed} />
              <Text style={styles.logoutText}>Ganti Akun / Masuk Ulang</Text>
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
  scrollView: {
    flex: 1,
  },
  scrollContent: {
    paddingBottom: 24,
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
  inputLabel: {
    color: colors.textPrimary,
    fontSize: 13,
    fontWeight: "700",
    marginTop: 12,
    marginBottom: 6,
  },
  profileInput: {
    borderWidth: 1,
    borderColor: colors.border,
    borderRadius: 12,
    backgroundColor: colors.cardBackground,
    color: colors.textPrimary,
    paddingHorizontal: 14,
    paddingVertical: 12,
    fontSize: 15,
  },
  profileTextarea: {
    minHeight: 88,
  },
  genderRow: {
    flexDirection: "row",
    gap: 10,
  },
  genderButton: {
    flex: 1,
    alignItems: "center",
    borderWidth: 1,
    borderColor: colors.border,
    borderRadius: 12,
    paddingVertical: 11,
  },
  genderButtonActive: {
    borderColor: colors.primary,
    backgroundColor: colors.primaryLightest,
  },
  genderButtonText: {
    color: colors.textSecondary,
    fontWeight: "700",
  },
  genderButtonTextActive: {
    color: colors.primary,
  },
  inviteCodeBox: {
    alignItems: "center",
    borderWidth: 1,
    borderStyle: "dashed",
    borderColor: colors.primary,
    borderRadius: 12,
    padding: 14,
    marginTop: 12,
  },
  inviteCode: {
    color: colors.primaryDark,
    fontSize: 24,
    fontWeight: "900",
    letterSpacing: 3,
  },
  linkedPatientName: {
    color: colors.textPrimary,
    fontSize: 17,
    fontWeight: "800",
    marginTop: 12,
  },
  connectedCaregiverRow: {
    borderTopWidth: 1,
    borderTopColor: colors.border,
    marginTop: 12,
    paddingTop: 12,
  },
  unlinkButton: {
    alignSelf: "flex-start",
    borderWidth: 1,
    borderColor: colors.statusMissed,
    borderRadius: 10,
    paddingHorizontal: 12,
    paddingVertical: 9,
    marginTop: 12,
  },
  unlinkText: {
    color: colors.statusMissed,
    fontWeight: "700",
  },
  sectionDesc: {
    fontSize: 12,
    color: colors.textSecondary,
    marginTop: 2,
    marginBottom: 12,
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
