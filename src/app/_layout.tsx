import { Ionicons } from "@expo/vector-icons";
import { Stack } from "expo-router";
import { StatusBar } from "expo-status-bar";
import React from "react";
import { ActivityIndicator, StyleSheet, Text, View } from "react-native";
import { AppProvider, useApp } from "../context/AppContext";
import { AuthProvider, useAuth } from "../context/AuthContext";
import { colors, shadows } from "../styles/theme";

function RootNavigator() {
  const { session, loading } = useAuth();
  const { isAppStateReady } = useApp();

  if (loading || !isAppStateReady) {
    return (
      <View style={styles.loadingContainer}>
        <View style={styles.loadingBadge}>
          <Ionicons name="medical" size={36} color={colors.primary} />
        </View>
        <Text style={styles.loadingTitle}>OnTimeHealth</Text>
        <ActivityIndicator
          size="large"
          color={colors.primary}
          style={styles.loadingSpinner}
        />
        <Text style={styles.loadingSubtitle}>
          Memulihkan sesi dan data aplikasi...
        </Text>
      </View>
    );
  }

  return (
    <Stack
      screenOptions={{
        headerShown: false,
        animation: "slide_from_right",
      }}
    >
      <Stack.Protected guard={!session}>
        <Stack.Screen name="login" options={{ title: "Masuk Akun" }} />
      </Stack.Protected>

      <Stack.Protected guard={!!session}>
        <Stack.Screen name="index" options={{ title: "Beranda Pasien" }} />
        <Stack.Screen name="schedule" options={{ title: "Jadwal Obat" }} />
        <Stack.Screen name="history" options={{ title: "Riwayat & Kepatuhan" }} />
        <Stack.Screen name="profile" options={{ title: "Profil Pengguna" }} />
        <Stack.Screen name="reminder" options={{ title: "Smart Alarm & Aksi Obat" }} />
        <Stack.Screen name="caregiver" options={{ title: "Mode Pantau Keluarga" }} />
        <Stack.Screen
          name="add-medication"
          options={{ title: "Tambah Jadwal Obat", presentation: "modal" }}
        />
        <Stack.Screen name="explore" options={{ title: "Edukasi & Info" }} />
      </Stack.Protected>
    </Stack>
  );
}

export default function RootLayout() {
  return (
    <AuthProvider>
      <AppProvider>
        <StatusBar style="dark" />
        <RootNavigator />
      </AppProvider>
    </AuthProvider>
  );
}

const styles = StyleSheet.create({
  loadingContainer: {
    flex: 1,
    backgroundColor: colors.background,
    alignItems: "center",
    justifyContent: "center",
    paddingHorizontal: 24,
  },
  loadingBadge: {
    width: 72,
    height: 72,
    borderRadius: 36,
    backgroundColor: colors.primaryLight,
    alignItems: "center",
    justifyContent: "center",
    borderWidth: 2,
    borderColor: colors.borderTeal,
    marginBottom: 12,
    ...shadows.subtle,
  },
  loadingTitle: {
    fontSize: 22,
    fontWeight: "900",
    color: colors.textPrimary,
  },
  loadingSpinner: {
    marginTop: 18,
    marginBottom: 10,
  },
  loadingSubtitle: {
    fontSize: 13,
    color: colors.textSecondary,
    fontWeight: "600",
    textAlign: "center",
  },
});
