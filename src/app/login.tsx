import { Ionicons } from "@expo/vector-icons";
import React, { useState } from "react";
import {
  ActivityIndicator,
  KeyboardAvoidingView,
  Platform,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  View,
} from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { useApp } from "../context/AppContext";
import { useAuth } from "../context/AuthContext";
import { colors, shadows } from "../styles/theme";

type UserRole = "patient" | "caregiver";
type AuthMode = "signin" | "signup";

const ROLE_INFO: Record<
  UserRole,
  { label: string; defaultName: string; roleDesc: string }
> = {
  patient: {
    label: "Pasien",
    defaultName: "Ibu Siti Rahma",
    roleDesc:
      "Sebagai Pasien: Menampilkan jadwal minum obat pribadi, notifikasi alarm harian, dan konfirmasi dosis.",
  },
  caregiver: {
    label: "Pendamping",
    defaultName: "Rizky (Anak / Pengasuh)",
    roleDesc:
      "Sebagai Pendamping: Menampilkan dashboard monitoring kepatuhan Ibu Siti, riwayat obat terlewat, dan kontak darurat.",
  },
};

export default function LoginScreen() {
  const insets = useSafeAreaInsets();
  const { switchRole } = useApp();
  const {
    signIn,
    signUp,
    authActionLoading,
    isSupabaseConfigured,
    configError,
  } = useAuth();

  const [authMode, setAuthMode] = useState<AuthMode>("signin");
  const [role, setRole] = useState<UserRole>("patient");
  const [fullName, setFullName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);

  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [successMsg, setSuccessMsg] = useState<string | null>(null);

  const handleSelectRole = (newRole: UserRole) => {
    setRole(newRole);
    switchRole(newRole);
    setErrorMsg(null);
  };

  const handleSwitchMode = (mode: AuthMode) => {
    setAuthMode(mode);
    setErrorMsg(null);
    setSuccessMsg(null);
  };

  const handleSubmit = async () => {
    setErrorMsg(null);
    setSuccessMsg(null);

    const trimmedEmail = email.trim();
    if (!trimmedEmail || !password) {
      setErrorMsg("Silakan masukkan alamat email dan kata sandi Anda.");
      return;
    }

    if (authMode === "signup") {
      if (password.length < 6) {
        setErrorMsg("Kata sandi minimal harus 6 karakter.");
        return;
      }
      if (password !== confirmPassword) {
        setErrorMsg("Konfirmasi kata sandi tidak cocok.");
        return;
      }

      const result = await signUp(trimmedEmail, password, {
        fullName: fullName.trim() || ROLE_INFO[role].defaultName,
        role,
      });

      if (!result.success) {
        setErrorMsg(result.error ?? "Pendaftaran gagal.");
        return;
      }

      setSuccessMsg(result.message ?? "Akun berhasil didaftarkan.");
      if (result.needsEmailVerification) {
        setAuthMode("signin");
        setPassword("");
        setConfirmPassword("");
      } else {
        switchRole(role);
      }
      return;
    }

    const result = await signIn(trimmedEmail, password);
    if (!result.success) {
      setErrorMsg(result.error ?? "Gagal masuk ke akun.");
      return;
    }

    switchRole(role);
    setSuccessMsg(result.message ?? "Berhasil masuk!");
  };

  return (
    <KeyboardAvoidingView
      style={{ flex: 1, backgroundColor: colors.background }}
      behavior={Platform.OS === "ios" ? "padding" : undefined}
    >
      <ScrollView
        contentContainerStyle={[
          styles.container,
          { paddingTop: insets.top + 24, paddingBottom: insets.bottom + 24 },
        ]}
        showsVerticalScrollIndicator={false}
        keyboardShouldPersistTaps="handled"
      >
        {/* Header Logo & Title */}
        <View style={styles.headerBox}>
          <View style={styles.logoBadge}>
            <Ionicons name="medical" size={36} color={colors.primary} />
          </View>
          <Text style={styles.title}>OnTimeHealth</Text>
          <Text style={styles.subtitle}>
            Aplikasi Pengingat & Pemantau Kepatuhan Minum Obat
          </Text>
          <View style={styles.secureBadge}>
            <Ionicons name="shield-checkmark" size={13} color={colors.primaryDark} />
            <Text style={styles.secureBadgeText}>
              Autentikasi Supabase • SecureStore
            </Text>
          </View>
        </View>

        {/* Peringatan jika .env Supabase belum diisi */}
        {!isSupabaseConfigured && configError && (
          <View style={styles.configWarningBox}>
            <Ionicons name="warning" size={18} color="#B45309" />
            <Text style={styles.configWarningText}>{configError}</Text>
          </View>
        )}

        {/* Pilihan Peran Akun: Pasien vs Pendamping */}
        <Text style={styles.sectionLabel}>Pilih Peran Akun Anda:</Text>
        <View style={styles.roleContainer}>
          <Pressable
            style={[
              styles.roleCard,
              role === "patient" && styles.roleCardActive,
            ]}
            onPress={() => handleSelectRole("patient")}
            disabled={authActionLoading}
          >
            <View
              style={[
                styles.roleIconWrap,
                role === "patient" && { backgroundColor: colors.primary },
              ]}
            >
              <Ionicons
                name="person"
                size={22}
                color={role === "patient" ? "#FFF" : colors.textSecondary}
              />
            </View>
            <Text
              style={[
                styles.roleTitle,
                role === "patient" && { color: colors.primaryDark },
              ]}
            >
              Pasien
            </Text>
            <Text style={styles.roleDesc}>Jadwal pribadi & alarm obat</Text>
          </Pressable>

          <Pressable
            style={[
              styles.roleCard,
              role === "caregiver" && styles.roleCardActive,
            ]}
            onPress={() => handleSelectRole("caregiver")}
            disabled={authActionLoading}
          >
            <View
              style={[
                styles.roleIconWrap,
                role === "caregiver" && { backgroundColor: colors.primary },
              ]}
            >
              <Ionicons
                name="heart-half"
                size={22}
                color={role === "caregiver" ? "#FFF" : colors.textSecondary}
              />
            </View>
            <Text
              style={[
                styles.roleTitle,
                role === "caregiver" && { color: colors.primaryDark },
              ]}
            >
              Pendamping
            </Text>
            <Text style={styles.roleDesc}>Pantau keluarga & riwayat</Text>
          </Pressable>
        </View>

        {/* Keterangan Perbedaan Peran */}
        <View style={styles.roleExplanationBox}>
          <Ionicons name="information-circle" size={18} color={colors.primary} />
          <Text style={styles.roleExplanationText}>
            {ROLE_INFO[role].roleDesc}
          </Text>
        </View>

        {/* Formulir Autentikasi Supabase (Masuk & Daftar) */}
        <View style={styles.formCard}>
          {/* Tab Switcher: Masuk vs Daftar Akun */}
          <View style={styles.modeSwitchRow}>
            <Pressable
              style={[
                styles.modeTab,
                authMode === "signin" && styles.modeTabActive,
              ]}
              onPress={() => handleSwitchMode("signin")}
              disabled={authActionLoading}
            >
              <Text
                style={[
                  styles.modeTabText,
                  authMode === "signin" && styles.modeTabTextActive,
                ]}
              >
                Masuk (Sign In)
              </Text>
            </Pressable>
            <Pressable
              style={[
                styles.modeTab,
                authMode === "signup" && styles.modeTabActive,
              ]}
              onPress={() => handleSwitchMode("signup")}
              disabled={authActionLoading}
            >
              <Text
                style={[
                  styles.modeTabText,
                  authMode === "signup" && styles.modeTabTextActive,
                ]}
              >
                Daftar (Sign Up)
              </Text>
            </Pressable>
          </View>

          {errorMsg && (
            <View style={styles.errorBanner}>
              <Ionicons name="alert-circle" size={18} color={colors.statusMissed} />
              <Text style={styles.errorBannerText}>{errorMsg}</Text>
            </View>
          )}

          {successMsg && (
            <View style={styles.successBanner}>
              <Ionicons name="checkmark-circle" size={18} color={colors.primaryDark} />
              <Text style={styles.successBannerText}>{successMsg}</Text>
            </View>
          )}

          {authMode === "signup" && (
            <View style={{ marginBottom: 14 }}>
              <Text style={styles.inputLabel}>Nama Lengkap</Text>
              <TextInput
                style={styles.input}
                placeholder={`Contoh: ${ROLE_INFO[role].defaultName}`}
                placeholderTextColor={colors.textMuted}
                value={fullName}
                onChangeText={setFullName}
                editable={!authActionLoading}
              />
            </View>
          )}

          <Text style={styles.inputLabel}>Email Akun</Text>
          <TextInput
            style={styles.input}
            placeholder="nama@email.com"
            placeholderTextColor={colors.textMuted}
            value={email}
            onChangeText={setEmail}
            keyboardType="email-address"
            autoCapitalize="none"
            autoCorrect={false}
            editable={!authActionLoading}
          />

          <Text style={[styles.inputLabel, { marginTop: 14 }]}>Kata Sandi</Text>
          <View style={styles.passwordWrap}>
            <TextInput
              style={styles.passwordInput}
              placeholder="Minimal 6 karakter"
              placeholderTextColor={colors.textMuted}
              value={password}
              onChangeText={setPassword}
              secureTextEntry={!showPassword}
              autoCapitalize="none"
              editable={!authActionLoading}
            />
            <Pressable
              style={styles.eyeBtn}
              onPress={() => setShowPassword((prev) => !prev)}
            >
              <Ionicons
                name={showPassword ? "eye-off-outline" : "eye-outline"}
                size={20}
                color={colors.textSecondary}
              />
            </Pressable>
          </View>

          {authMode === "signup" && (
            <View style={{ marginTop: 14 }}>
              <Text style={styles.inputLabel}>Konfirmasi Kata Sandi</Text>
              <TextInput
                style={styles.input}
                placeholder="Ulangi kata sandi"
                placeholderTextColor={colors.textMuted}
                value={confirmPassword}
                onChangeText={setConfirmPassword}
                secureTextEntry={!showPassword}
                autoCapitalize="none"
                editable={!authActionLoading}
              />
            </View>
          )}

          {/* Tombol Masuk / Daftar */}
          <Pressable
            style={[
              styles.loginBtn,
              authActionLoading && styles.loginBtnDisabled,
            ]}
            onPress={handleSubmit}
            disabled={authActionLoading}
          >
            {authActionLoading ? (
              <>
                <ActivityIndicator size="small" color="#FFF" />
                <Text style={styles.loginBtnText}>
                  {authMode === "signin"
                    ? "Memverifikasi Akun..."
                    : "Mendaftarkan Akun..."}
                </Text>
              </>
            ) : (
              <>
                <Text style={styles.loginBtnText}>
                  {authMode === "signin"
                    ? `Masuk sebagai ${ROLE_INFO[role].label}`
                    : `Daftar sebagai ${ROLE_INFO[role].label}`}
                </Text>
                <Ionicons name="arrow-forward" size={18} color="white" />
              </>
            )}
          </Pressable>
        </View>
      </ScrollView>
    </KeyboardAvoidingView>
  );
}

const styles = StyleSheet.create({
  container: {
    paddingHorizontal: 20,
    justifyContent: "center",
  },
  headerBox: {
    alignItems: "center",
    marginBottom: 18,
  },
  logoBadge: {
    width: 68,
    height: 68,
    borderRadius: 34,
    backgroundColor: colors.primaryLight,
    alignItems: "center",
    justifyContent: "center",
    marginBottom: 10,
    borderWidth: 2,
    borderColor: colors.borderTeal,
    ...shadows.subtle,
  },
  title: {
    fontSize: 26,
    fontWeight: "900",
    color: colors.textPrimary,
  },
  subtitle: {
    fontSize: 13,
    color: colors.textSecondary,
    textAlign: "center",
    marginTop: 4,
    maxWidth: 280,
  },
  secureBadge: {
    flexDirection: "row",
    alignItems: "center",
    gap: 5,
    marginTop: 10,
    backgroundColor: colors.primaryLightest,
    borderWidth: 1,
    borderColor: colors.borderTeal,
    borderRadius: 999,
    paddingHorizontal: 10,
    paddingVertical: 4,
  },
  secureBadgeText: {
    fontSize: 11,
    fontWeight: "700",
    color: colors.primaryDark,
  },
  configWarningBox: {
    flexDirection: "row",
    alignItems: "center",
    gap: 8,
    backgroundColor: "#FEF3C7",
    borderColor: "#F59E0B",
    borderWidth: 1,
    borderRadius: 14,
    padding: 12,
    marginBottom: 14,
  },
  configWarningText: {
    flex: 1,
    fontSize: 12,
    color: "#92400E",
    fontWeight: "600",
    lineHeight: 16,
  },
  sectionLabel: {
    fontSize: 14,
    fontWeight: "800",
    color: colors.textPrimary,
    marginBottom: 10,
  },
  roleContainer: {
    flexDirection: "row",
    gap: 12,
    marginBottom: 12,
  },
  roleCard: {
    flex: 1,
    backgroundColor: colors.cardBackground,
    borderWidth: 1.5,
    borderColor: colors.border,
    borderRadius: 18,
    padding: 14,
    alignItems: "center",
    ...shadows.subtle,
  },
  roleCardActive: {
    borderColor: colors.primary,
    backgroundColor: colors.primaryLightest,
  },
  roleIconWrap: {
    width: 44,
    height: 44,
    borderRadius: 22,
    backgroundColor: "#F1F5F9",
    alignItems: "center",
    justifyContent: "center",
  },
  roleTitle: {
    fontSize: 15,
    fontWeight: "800",
    color: colors.textPrimary,
    marginTop: 8,
  },
  roleDesc: {
    fontSize: 11,
    color: colors.textSecondary,
    textAlign: "center",
    marginTop: 2,
  },
  roleExplanationBox: {
    flexDirection: "row",
    alignItems: "center",
    gap: 8,
    backgroundColor: colors.primaryLightest,
    borderRadius: 14,
    padding: 12,
    marginBottom: 16,
    borderWidth: 1,
    borderColor: colors.borderTeal,
  },
  roleExplanationText: {
    flex: 1,
    fontSize: 12,
    color: colors.primaryDark,
    fontWeight: "600",
    lineHeight: 16,
  },
  formCard: {
    backgroundColor: colors.cardBackground,
    borderRadius: 22,
    borderWidth: 1,
    borderColor: colors.border,
    padding: 20,
    ...shadows.card,
  },
  modeSwitchRow: {
    flexDirection: "row",
    backgroundColor: "#F1F5F9",
    borderRadius: 14,
    padding: 4,
    marginBottom: 16,
    gap: 4,
  },
  modeTab: {
    flex: 1,
    paddingVertical: 10,
    borderRadius: 10,
    alignItems: "center",
  },
  modeTabActive: {
    backgroundColor: colors.cardBackground,
    ...shadows.subtle,
  },
  modeTabText: {
    fontSize: 13,
    fontWeight: "700",
    color: colors.textSecondary,
  },
  modeTabTextActive: {
    color: colors.primaryDark,
    fontWeight: "800",
  },
  errorBanner: {
    flexDirection: "row",
    alignItems: "center",
    gap: 8,
    backgroundColor: colors.statusMissedBg,
    borderWidth: 1,
    borderColor: colors.statusMissedBorder,
    borderRadius: 12,
    padding: 10,
    marginBottom: 14,
  },
  errorBannerText: {
    flex: 1,
    fontSize: 12,
    color: colors.statusMissed,
    fontWeight: "700",
    lineHeight: 17,
  },
  successBanner: {
    flexDirection: "row",
    alignItems: "center",
    gap: 8,
    backgroundColor: colors.primaryLightest,
    borderWidth: 1,
    borderColor: colors.borderTeal,
    borderRadius: 12,
    padding: 10,
    marginBottom: 14,
  },
  successBannerText: {
    flex: 1,
    fontSize: 12,
    color: colors.primaryDark,
    fontWeight: "700",
    lineHeight: 17,
  },
  inputLabel: {
    fontSize: 13,
    fontWeight: "800",
    color: colors.textPrimary,
  },
  input: {
    borderWidth: 1.5,
    borderColor: colors.border,
    borderRadius: 14,
    paddingHorizontal: 14,
    paddingVertical: 12,
    marginTop: 6,
    fontSize: 15,
    color: colors.textPrimary,
    backgroundColor: "#F8FAFC",
  },
  passwordWrap: {
    flexDirection: "row",
    alignItems: "center",
    borderWidth: 1.5,
    borderColor: colors.border,
    borderRadius: 14,
    marginTop: 6,
    backgroundColor: "#F8FAFC",
  },
  passwordInput: {
    flex: 1,
    paddingHorizontal: 14,
    paddingVertical: 12,
    fontSize: 15,
    color: colors.textPrimary,
  },
  eyeBtn: {
    paddingHorizontal: 12,
    paddingVertical: 10,
  },
  loginBtn: {
    backgroundColor: colors.primary,
    borderRadius: 16,
    paddingVertical: 16,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: 8,
    marginTop: 20,
    ...shadows.glow,
  },
  loginBtnDisabled: {
    opacity: 0.72,
  },
  loginBtnText: {
    color: "white",
    fontSize: 15,
    fontWeight: "900",
  },
});
