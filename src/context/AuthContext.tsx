import type { Session, User } from "@supabase/supabase-js";
import React, { createContext, useContext, useEffect, useState } from "react";
import { AppState, Platform } from "react-native";
import {
  isSupabaseConfigured,
  supabase,
  supabaseConfigError,
} from "../services/supabase";

export interface AuthActionResult {
  success: boolean;
  error: string | null;
  message: string | null;
}

export interface SignUpResult extends AuthActionResult {
  needsEmailVerification: boolean;
}

interface SignUpMetadata {
  fullName?: string;
  role?: "patient" | "caregiver";
}

interface AuthContextType {
  user: User | null;
  session: Session | null;
  loading: boolean;
  authActionLoading: boolean;
  isSupabaseConfigured: boolean;
  configError: string | null;
  signIn: (email: string, password: string) => Promise<AuthActionResult>;
  signUp: (
    email: string,
    password: string,
    metadata?: SignUpMetadata
  ) => Promise<SignUpResult>;
  signOut: () => Promise<AuthActionResult>;
}

const AuthContext = createContext<AuthContextType | undefined>(undefined);

function formatAuthError(rawMessage?: string): string {
  if (!rawMessage) {
    return "Terjadi kesalahan autentikasi. Silakan coba lagi.";
  }

  const lower = rawMessage.toLowerCase();

  if (lower.includes("invalid login credentials")) {
    return "Email atau kata sandi salah. Periksa kembali kredensial Anda.";
  }
  if (lower.includes("email not confirmed")) {
    return "Email belum dikonfirmasi. Silakan cek kotak masuk email Anda terlebih dahulu.";
  }
  if (lower.includes("user already registered") || lower.includes("already been registered")) {
    return "Email ini sudah terdaftar. Silakan masuk menggunakan akun Anda.";
  }
  if (lower.includes("password should be at least")) {
    return "Kata sandi minimal harus terdiri dari 6 karakter.";
  }
  if (lower.includes("invalid format") || lower.includes("unable to validate email")) {
    return "Format alamat email tidak valid.";
  }
  if (lower.includes("rate limit") || lower.includes("too many requests")) {
    return "Terlalu banyak percobaan. Tunggu beberapa saat sebelum mencoba lagi.";
  }
  if (lower.includes("network") || lower.includes("fetch")) {
    return "Gagal terhubung ke server Supabase. Periksa koneksi internet Anda.";
  }

  return rawMessage;
}

export const AuthProvider: React.FC<{ children: React.ReactNode }> = ({
  children,
}) => {
  const [user, setUser] = useState<User | null>(null);
  const [session, setSession] = useState<Session | null>(null);
  const [loading, setLoading] = useState<boolean>(() => Boolean(supabase));
  const [authActionLoading, setAuthActionLoading] = useState<boolean>(false);

  useEffect(() => {
    let isMounted = true;

    if (!supabase) {
      return () => {
        isMounted = false;
      };
    }

    const client = supabase;

    // 1. Pulihkan session tersimpan dari Expo SecureStore saat aplikasi dibuka
    const restoreSession = async () => {
      try {
        const { data, error } = await client.auth.getSession();
        if (!isMounted) return;

        if (error) {
          console.warn("[AuthContext] Gagal memulihkan session:", error.message);
          setSession(null);
          setUser(null);
        } else {
          setSession(data.session ?? null);
          setUser(data.session?.user ?? null);
        }
      } catch (err) {
        if (!isMounted) return;
        console.warn("[AuthContext] Error memulihkan session:", err);
        setSession(null);
        setUser(null);
      } finally {
        if (isMounted) {
          setLoading(false);
        }
      }
    };

    restoreSession();

    // 2. Real-time subscription untuk perubahan status autentikasi
    const {
      data: { subscription },
    } = client.auth.onAuthStateChange((_event, nextSession) => {
      if (!isMounted) return;
      setSession(nextSession ?? null);
      setUser(nextSession?.user ?? null);
      setLoading(false);
    });

    // 3. Auto-refresh token saat aplikasi aktif kembali di foreground (native)
    const appStateSubscription =
      Platform.OS !== "web"
        ? AppState.addEventListener("change", (nextState) => {
            if (nextState === "active") {
              client.auth.startAutoRefresh();
            } else {
              client.auth.stopAutoRefresh();
            }
          })
        : null;

    return () => {
      isMounted = false;
      subscription.unsubscribe();
      appStateSubscription?.remove();
    };
  }, []);

  const signIn = async (
    email: string,
    password: string
  ): Promise<AuthActionResult> => {
    if (!supabase || !isSupabaseConfigured) {
      return {
        success: false,
        error:
          supabaseConfigError ??
          "Konfigurasi Supabase belum tersedia. Periksa file .env Anda.",
        message: null,
      };
    }

    const cleanEmail = email.trim();
    if (!cleanEmail || !password) {
      return {
        success: false,
        error: "Email dan kata sandi wajib diisi.",
        message: null,
      };
    }

    setAuthActionLoading(true);
    try {
      const { data, error } = await supabase.auth.signInWithPassword({
        email: cleanEmail,
        password,
      });

      if (error) {
        return {
          success: false,
          error: formatAuthError(error.message),
          message: null,
        };
      }

      setSession(data.session ?? null);
      setUser(data.user ?? null);

      return {
        success: true,
        error: null,
        message: "Login berhasil! Mengarahkan ke dashboard OnTimeHealth...",
      };
    } catch (err) {
      const msg = err instanceof Error ? err.message : undefined;
      return {
        success: false,
        error: formatAuthError(msg),
        message: null,
      };
    } finally {
      setAuthActionLoading(false);
    }
  };

  const signUp = async (
    email: string,
    password: string,
    metadata?: SignUpMetadata
  ): Promise<SignUpResult> => {
    if (!supabase || !isSupabaseConfigured) {
      return {
        success: false,
        error:
          supabaseConfigError ??
          "Konfigurasi Supabase belum tersedia. Periksa file .env Anda.",
        message: null,
        needsEmailVerification: false,
      };
    }

    const cleanEmail = email.trim();
    if (!cleanEmail || !password) {
      return {
        success: false,
        error: "Email dan kata sandi wajib diisi.",
        message: null,
        needsEmailVerification: false,
      };
    }

    if (password.length < 6) {
      return {
        success: false,
        error: "Kata sandi minimal harus 6 karakter.",
        message: null,
        needsEmailVerification: false,
      };
    }

    setAuthActionLoading(true);
    try {
      const { data, error } = await supabase.auth.signUp({
        email: cleanEmail,
        password,
        options: {
          data: {
            full_name: metadata?.fullName?.trim() || undefined,
            role: metadata?.role ?? "patient",
          },
        },
      });

      if (error) {
        return {
          success: false,
          error: formatAuthError(error.message),
          message: null,
          needsEmailVerification: false,
        };
      }

      // Jika Email Confirmation aktif di Supabase, session bernilai null hingga user verifikasi email
      if (data.session) {
        setSession(data.session);
        setUser(data.user ?? data.session.user);
        return {
          success: true,
          error: null,
          message: "Pendaftaran berhasil! Akun Anda langsung aktif.",
          needsEmailVerification: false,
        };
      }

      return {
        success: true,
        error: null,
        message:
          "Pendaftaran berhasil! Silakan periksa email Anda untuk verifikasi akun sebelum masuk.",
        needsEmailVerification: true,
      };
    } catch (err) {
      const msg = err instanceof Error ? err.message : undefined;
      return {
        success: false,
        error: formatAuthError(msg),
        message: null,
        needsEmailVerification: false,
      };
    } finally {
      setAuthActionLoading(false);
    }
  };

  const signOut = async (): Promise<AuthActionResult> => {
    if (!supabase) {
      setSession(null);
      setUser(null);
      return {
        success: true,
        error: null,
        message: "Sesi lokal berhasil diakhiri.",
      };
    }

    setAuthActionLoading(true);
    try {
      const { error } = await supabase.auth.signOut();
      if (error) {
        return {
          success: false,
          error: formatAuthError(error.message),
          message: null,
        };
      }

      setSession(null);
      setUser(null);

      return {
        success: true,
        error: null,
        message: "Berhasil keluar dari akun.",
      };
    } catch (err) {
      const msg = err instanceof Error ? err.message : undefined;
      return {
        success: false,
        error: formatAuthError(msg),
        message: null,
      };
    } finally {
      setAuthActionLoading(false);
    }
  };

  return (
    <AuthContext.Provider
      value={{
        user,
        session,
        loading,
        authActionLoading,
        isSupabaseConfigured,
        configError: supabaseConfigError,
        signIn,
        signUp,
        signOut,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
};

export const useAuth = () => {
  const context = useContext(AuthContext);
  if (!context) {
    throw new Error("useAuth must be used within an AuthProvider");
  }
  return context;
};
