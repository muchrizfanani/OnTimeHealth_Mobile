import { createClient, type SupabaseClient } from "@supabase/supabase-js";
import * as SecureStore from "expo-secure-store";
import { Platform } from "react-native";

// Batas aman ukuran per item di Expo SecureStore (iOS/Android maksimal ~2048 bytes)
const SECURE_STORE_CHUNK_SIZE = 1800;

/**
 * Menjaga agar key hanya menggunakan karakter yang diizinkan Expo SecureStore:
 * huruf alfanumerik, '.', '-', dan '_'.
 */
function sanitizeSecureStoreKey(key: string): string {
  return key.replace(/[^a-zA-Z0-9._-]/g, "_");
}

function getChunkCountKey(safeKey: string): string {
  return `${safeKey}__chunks`;
}

function getChunkItemKey(safeKey: string, index: number): string {
  return `${safeKey}__chunk_${index}`;
}

async function clearStoredChunks(safeKey: string): Promise<void> {
  const countRaw = await SecureStore.getItemAsync(getChunkCountKey(safeKey));
  const chunkCount = countRaw ? parseInt(countRaw, 10) : 0;

  if (Number.isFinite(chunkCount) && chunkCount > 0) {
    const deletePromises: Promise<void>[] = [];
    for (let i = 0; i < chunkCount; i += 1) {
      deletePromises.push(SecureStore.deleteItemAsync(getChunkItemKey(safeKey, i)));
    }
    await Promise.all(deletePromises);
  }

  await SecureStore.deleteItemAsync(getChunkCountKey(safeKey));
}

/**
 * Storage adapter berbasis Expo SecureStore untuk menyimpan token autentikasi
 * secara aman tanpa menggunakan AsyncStorage.
 * Mendukung chunking otomatis jika payload session melebihi batas 2KB SecureStore.
 */
export const ExpoSecureStoreAdapter = {
  getItem: async (key: string): Promise<string | null> => {
    if (Platform.OS === "web") {
      if (typeof window !== "undefined" && window.localStorage) {
        return window.localStorage.getItem(key);
      }
      return null;
    }

    const safeKey = sanitizeSecureStoreKey(key);
    const chunkCountRaw = await SecureStore.getItemAsync(getChunkCountKey(safeKey));

    if (chunkCountRaw) {
      const chunkCount = parseInt(chunkCountRaw, 10);
      if (Number.isFinite(chunkCount) && chunkCount > 0) {
        const chunks = await Promise.all(
          Array.from({ length: chunkCount }, (_, index) =>
            SecureStore.getItemAsync(getChunkItemKey(safeKey, index))
          )
        );
        if (chunks.some((chunk) => chunk === null)) {
          return null;
        }
        return chunks.join("");
      }
    }

    return SecureStore.getItemAsync(safeKey);
  },

  setItem: async (key: string, value: string): Promise<void> => {
    if (Platform.OS === "web") {
      if (typeof window !== "undefined" && window.localStorage) {
        window.localStorage.setItem(key, value);
      }
      return;
    }

    const safeKey = sanitizeSecureStoreKey(key);

    // Bersihkan data lama terlebih dahulu agar tidak tersisa chunk usang
    await clearStoredChunks(safeKey);

    if (value.length <= SECURE_STORE_CHUNK_SIZE) {
      await SecureStore.setItemAsync(safeKey, value);
      return;
    }

    // Hapus nilai tunggal jika sebelumnya ada, lalu simpan sebagai chunk terpecah di SecureStore
    await SecureStore.deleteItemAsync(safeKey);

    const totalChunks = Math.ceil(value.length / SECURE_STORE_CHUNK_SIZE);
    const writePromises: Promise<void>[] = [];

    for (let i = 0; i < totalChunks; i += 1) {
      const start = i * SECURE_STORE_CHUNK_SIZE;
      const chunk = value.slice(start, start + SECURE_STORE_CHUNK_SIZE);
      writePromises.push(SecureStore.setItemAsync(getChunkItemKey(safeKey, i), chunk));
    }

    await Promise.all(writePromises);
    await SecureStore.setItemAsync(getChunkCountKey(safeKey), String(totalChunks));
  },

  removeItem: async (key: string): Promise<void> => {
    if (Platform.OS === "web") {
      if (typeof window !== "undefined" && window.localStorage) {
        window.localStorage.removeItem(key);
      }
      return;
    }

    const safeKey = sanitizeSecureStoreKey(key);
    await Promise.all([
      SecureStore.deleteItemAsync(safeKey),
      clearStoredChunks(safeKey),
    ]);
  },
};

const supabaseUrl = (process.env.EXPO_PUBLIC_SUPABASE_URL ?? "").trim();
const supabaseAnonKey = (process.env.EXPO_PUBLIC_SUPABASE_ANON_KEY ?? "").trim();

const hasPlaceholderUrl =
  !supabaseUrl ||
  supabaseUrl.includes("your-project-ref") ||
  !/^https?:\/\/.+/.test(supabaseUrl);

const hasPlaceholderKey =
  !supabaseAnonKey || supabaseAnonKey.includes("your-supabase-anon-key");

export const isSupabaseConfigured = !hasPlaceholderUrl && !hasPlaceholderKey;

export const supabaseConfigError = isSupabaseConfigured
  ? null
  : "Konfigurasi Supabase belum lengkap. Isi EXPO_PUBLIC_SUPABASE_URL dan EXPO_PUBLIC_SUPABASE_ANON_KEY di file .env.";

export const supabase: SupabaseClient | null = isSupabaseConfigured
  ? createClient(supabaseUrl, supabaseAnonKey, {
      auth: {
        storage: ExpoSecureStoreAdapter,
        autoRefreshToken: true,
        persistSession: true,
        detectSessionInUrl: false,
      },
    })
  : null;
