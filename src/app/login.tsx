import { Ionicons } from "@expo/vector-icons";
import { useRouter } from "expo-router";
import { useState } from "react";
import {
  ActivityIndicator,
  Alert,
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
import { useAuth } from "../context/AuthContext";
import { colors, shadows } from "../styles/theme";

type UserRole = "patient" | "caregiver";

export default function LoginScreen() {
  const router = useRouter();
  const insets = useSafeAreaInsets();
  const { signIn, signUp } = useAuth();

  const [role, setRole] = useState<UserRole>("patient");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [name, setName] = useState("");
  const [authMode, setAuthMode] = useState<"signin" | "signup">("signin");
  const [isSubmitting, setIsSubmitting] = useState(false);

  const clearCredentials = () => {
    setEmail("");
    setPassword("");
  };

  const handleSelectRole = (newRole: UserRole) => {
    if (newRole !== role) clearCredentials();
    setRole(newRole);
  };

  const handleSelectAuthMode = (newMode: "signin" | "signup") => {
    if (newMode !== authMode) clearCredentials();
    setAuthMode(newMode);
  };

  const handleLogin = async () => {
    if (!email.trim() || !password.trim()) {
      Alert.alert("Perhatian", "Silakan masukkan email dan kata sandi.");
      return;
    }

    setIsSubmitting(true);
    try {
      if (authMode === "signup") {
        if (!name.trim()) {
          Alert.alert("Perhatian", "Masukkan nama yang ingin ditampilkan.");
          return;
        }
        const hasSession = await signUp(email, password, role, name);
        Alert.alert(
          "Registrasi berhasil",
          "Periksa email Anda jika konfirmasi akun masih diperlukan.",
        );
        if (hasSession) router.replace(role === "caregiver" ? "/caregiver" : "/");
      } else {
        const accountRole = await signIn(email, password);
        router.replace(accountRole === "caregiver" ? "/caregiver" : "/");
      }
    } catch (error) {
      Alert.alert(
        "Autentikasi gagal",
        error instanceof Error
          ? error.message
          : "Periksa email dan kata sandi.",
      );
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <KeyboardAvoidingView
      style={{ flex: 1, backgroundColor: colors.background }}
      behavior={Platform.OS === "ios" ? "padding" : undefined}
    >
      <ScrollView
        style={{ flex: 1 }}
        contentContainerStyle={[
          styles.container,
          { paddingTop: insets.top + 24, paddingBottom: insets.bottom + 24 },
        ]}
        keyboardShouldPersistTaps="handled"
        showsVerticalScrollIndicator={false}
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
        </View>

        {authMode === "signup" && <>
        <Text style={styles.sectionLabel}>Pilih Peran Akun Anda:</Text>
        <View style={styles.roleContainer}>
          {/* Opsi 1: Pasien */}
          <Pressable
            style={[
              styles.roleCard,
              role === "patient" && styles.roleCardActive,
            ]}
            onPress={() => handleSelectRole("patient")}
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

          {/* Opsi 2: Pendamping / Caregiver */}
          <Pressable
            style={[
              styles.roleCard,
              role === "caregiver" && styles.roleCardActive,
            ]}
            onPress={() => handleSelectRole("caregiver")}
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
          <Ionicons
            name="information-circle"
            size={18}
            color={colors.primary}
          />
          <Text style={styles.roleExplanationText}>
            {role === "patient"
              ? "Pasien mengelola jadwal obat dan dapat mengundang pendamping."
              : "Pendamping dapat memantau pasien setelah memasukkan kode undangan."}
          </Text>
        </View>
        </>}

        {/* Formulir Input Login */}
        <View style={styles.formCard}>
          <View style={styles.authModeRow}>
            <Pressable
              style={[
                styles.authModeButton,
                authMode === "signin" && styles.authModeButtonActive,
              ]}
              onPress={() => handleSelectAuthMode("signin")}
              disabled={isSubmitting}
            >
              <Text
                style={[
                  styles.authModeText,
                  authMode === "signin" && styles.authModeTextActive,
                ]}
              >
                Masuk
              </Text>
            </Pressable>
            <Pressable
              style={[
                styles.authModeButton,
                authMode === "signup" && styles.authModeButtonActive,
              ]}
              onPress={() => handleSelectAuthMode("signup")}
              disabled={isSubmitting}
            >
              <Text
                style={[
                  styles.authModeText,
                  authMode === "signup" && styles.authModeTextActive,
                ]}
              >
                Daftar
              </Text>
            </Pressable>
          </View>

          {authMode === "signup" && <>
          <Text style={styles.inputLabel}>Nama</Text>
          <TextInput
            style={styles.input}
            value={name}
            onChangeText={setName}
            placeholder="Nama yang akan ditampilkan"
            autoCapitalize="words"
            editable={!isSubmitting}
          />
          </>}
          <Text style={styles.inputLabel}>Email Akun</Text>
          <TextInput
            style={styles.input}
            placeholder="contoh@email.com"
            placeholderTextColor={colors.textMuted}
            value={email}
            onChangeText={setEmail}
            keyboardType="email-address"
            autoCapitalize="none"
          />

          <Text style={[styles.inputLabel, { marginTop: 14 }]}>Kata Sandi</Text>
          <TextInput
            style={styles.input}
            placeholder="••••••••"
            placeholderTextColor={colors.textMuted}
            value={password}
            onChangeText={setPassword}
            secureTextEntry
          />

          {/* Tombol Masuk */}
          <Pressable
            style={[styles.loginBtn, isSubmitting && { opacity: 0.7 }]}
            onPress={handleLogin}
            disabled={isSubmitting}
          >
            {isSubmitting ? (
              <ActivityIndicator size="small" color="#FFF" />
            ) : (
              <>
                <Text style={styles.loginBtnText}>
                  {authMode === "signup"
                    ? `Daftar sebagai ${role === "patient" ? "Pasien" : "Pendamping"}`
                    : "Masuk"}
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
    flexGrow: 1,
    paddingHorizontal: 20,
    justifyContent: "center",
  },
  headerBox: {
    alignItems: "center",
    marginBottom: 20,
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
  authModeRow: {
    flexDirection: "row",
    backgroundColor: "#F1F5F9",
    borderRadius: 12,
    padding: 4,
    marginBottom: 16,
  },
  authModeButton: {
    flex: 1,
    alignItems: "center",
    borderRadius: 9,
    paddingVertical: 9,
  },
  authModeButtonActive: {
    backgroundColor: colors.cardBackground,
  },
  authModeText: {
    color: colors.textSecondary,
    fontSize: 13,
    fontWeight: "800",
  },
  authModeTextActive: {
    color: colors.primary,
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
  loginBtnText: {
    color: "white",
    fontSize: 15,
    fontWeight: "900",
  },
});
