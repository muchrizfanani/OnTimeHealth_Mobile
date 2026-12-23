import * as Notifications from "expo-notifications";
import { Stack, useRouter, useSegments } from "expo-router";
import { StatusBar } from "expo-status-bar";
import { useEffect } from "react";
import { AppProvider, useApp } from "../context/AppContext";
import { AuthProvider, useAuth } from "../context/AuthContext";

Notifications.setNotificationHandler({
  handleNotification: async () => ({
    shouldPlaySound: true,
    shouldSetBadge: false,
    shouldShowBanner: true,
    shouldShowList: true,
  }),
});

function RootNavigator() {
  const router = useRouter();
  const segments = useSegments();
  const { user, isLoading } = useAuth();

  useEffect(() => {
    if (isLoading) return;

    const isPublicRoute = segments[0] === "login";
    if (!user && !isPublicRoute) {
      router.replace("/login");
    } else if (user && segments[0] === "login") {
      router.replace(user.user_metadata?.role === "caregiver" ? "/caregiver" : "/");
    }
  }, [user, isLoading, segments, router]);

  if (isLoading) return null;

  return (
    <AppProvider>
      <AccountRoleGuard />
      <StatusBar style="dark" />
      <Stack
        screenOptions={{
          headerShown: false,
          animation: "fade",
          animationDuration: 220,
        }}
      >
        <Stack.Screen name="index" options={{ title: "Beranda Pasien" }} />
        <Stack.Screen name="schedule" options={{ title: "Jadwal Obat" }} />
        <Stack.Screen
          name="history"
          options={{ title: "Riwayat & Kepatuhan" }}
        />
        <Stack.Screen name="profile" options={{ title: "Profil Pengguna" }} />
        <Stack.Screen
          name="reminder"
          options={{ title: "Smart Alarm & Aksi Obat" }}
        />
        <Stack.Screen
          name="caregiver"
          options={{ title: "Mode Pantau Keluarga" }}
        />
        <Stack.Screen
          name="add-medication"
          options={{
            title: "Tambah Jadwal Obat",
            presentation: "modal",
            animation: "slide_from_bottom",
          }}
        />
        <Stack.Screen name="login" options={{ title: "Masuk Akun" }} />
        <Stack.Screen name="explore" options={{ title: "Edukasi & Info" }} />
        <Stack.Screen
          name="demo"
          options={{ title: "demo", headerShown: true }}
        />
      </Stack>
    </AppProvider>
  );
}

function AccountRoleGuard() {
  const router = useRouter();
  const segments = useSegments();
  const { currentRole, isLoadingProfile } = useApp();

  useEffect(() => {
    if (isLoadingProfile || segments[0] === "login" || segments[0] === "profile") return;
    if (currentRole === "caregiver" && segments[0] !== "caregiver") {
      router.replace("/caregiver");
    } else if (currentRole === "patient" && segments[0] === "caregiver") {
      router.replace("/");
    }
  }, [currentRole, isLoadingProfile, router, segments]);

  return null;
}

export default function RootLayout() {
  return (
    <AuthProvider>
      <RootNavigator />
    </AuthProvider>
  );
}
