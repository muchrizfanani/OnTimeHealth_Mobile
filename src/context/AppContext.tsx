import React, {
  createContext,
  useContext,
  useEffect,
  useMemo,
  useRef,
  useState,
} from "react";
import { AppState, type AppStateStatus } from "react-native";
import { initialMedicines } from "../data/medicines";
import { Medicine, MedicineStatus, UserProfile } from "../types/medicine";
import { useAuth } from "./AuthContext";
import { ExpoSecureStoreAdapter } from "../services/supabase";

type AppRole = "patient" | "caregiver";

interface PersistedAppState {
  medicines: Medicine[];
  role: AppRole;
  profileName: string | null;
  isSeniorMode: boolean;
  soundEnabled: boolean;
  stockAlertEnabled: boolean;
}

interface AppContextType {
  medicines: Medicine[];
  userProfile: UserProfile;
  currentRole: AppRole;
  switchRole: (role: AppRole) => void;
  updateProfileName: (name: string) => void;
  isSeniorMode: boolean;
  toggleSeniorMode: () => void;
  soundEnabled: boolean;
  setSoundEnabled: (enabled: boolean) => void;
  stockAlertEnabled: boolean;
  setStockAlertEnabled: (enabled: boolean) => void;
  appState: AppStateStatus | null;
  isAppStateReady: boolean;
  addMedicine: (medicine: Medicine) => void;
  updateMedicineStatus: (id: string, status: MedicineStatus, reason?: string) => void;
  snoozeMedicine: (id: string, minutes: number) => void;
  takeMedicine: (id: string) => void;
}

const DEFAULT_PATIENT_PROFILE: UserProfile = {
  name: "Ibu Siti Rahma",
  age: 62,
  gender: "Perempuan",
  condition: "Hipertensi & Diabetes Tipe 2",
  role: "patient",
};

const DEFAULT_CAREGIVER_PROFILE: UserProfile = {
  name: "Rizky (Anak / Pengasuh)",
  age: 26,
  gender: "Laki-laki",
  condition: "Pendamping Pasien Ibu Siti",
  role: "caregiver",
};

function buildProfileForRole(
  role: "patient" | "caregiver",
  customName?: string
): UserProfile {
  const base = role === "caregiver" ? DEFAULT_CAREGIVER_PROFILE : DEFAULT_PATIENT_PROFILE;
  return {
    ...base,
    name: customName?.trim() ? customName.trim() : base.name,
  };
}

const AppContext = createContext<AppContextType | undefined>(undefined);

function isAppRole(value: unknown): value is AppRole {
  return value === "patient" || value === "caregiver";
}

function isMedicine(value: unknown): value is Medicine {
  if (typeof value !== "object" || value === null) {
    return false;
  }

  const medicine = value as Record<string, unknown>;
  return (
    typeof medicine.id === "string" &&
    typeof medicine.name === "string" &&
    typeof medicine.dosage === "string" &&
    (medicine.form === "Tablet" ||
      medicine.form === "Kapsul" ||
      medicine.form === "Sirup" ||
      medicine.form === "Injeksi") &&
    typeof medicine.time === "string" &&
    (medicine.status === "taken" ||
      medicine.status === "pending" ||
      medicine.status === "missed" ||
      medicine.status === "snoozed")
  );
}

function isPersistedAppState(value: unknown): value is PersistedAppState {
  if (typeof value !== "object" || value === null) {
    return false;
  }

  const state = value as Record<string, unknown>;
  return (
    Array.isArray(state.medicines) &&
    state.medicines.every(isMedicine) &&
    isAppRole(state.role) &&
    (typeof state.profileName === "string" || state.profileName === null) &&
    typeof state.isSeniorMode === "boolean" &&
    typeof state.soundEnabled === "boolean" &&
    typeof state.stockAlertEnabled === "boolean"
  );
}

let appStateWriteQueue: Promise<void> = Promise.resolve();

function savePersistedAppState(
  storageKey: string,
  state: PersistedAppState
): Promise<void> {
  const nextWrite = appStateWriteQueue
    .catch(() => undefined)
    .then(() =>
      ExpoSecureStoreAdapter.setItem(storageKey, JSON.stringify(state))
    );
  appStateWriteQueue = nextWrite;
  return nextWrite;
}

export const AppProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const { user } = useAuth();
  const [medicines, setMedicines] = useState<Medicine[]>(initialMedicines);
  const [isSeniorMode, setIsSeniorMode] = useState<boolean>(false);
  const [soundEnabled, setSoundEnabled] = useState<boolean>(true);
  const [stockAlertEnabled, setStockAlertEnabled] = useState<boolean>(true);
  const [profileNameOverride, setProfileNameOverride] = useState<string | null>(null);
  const [roleOverride, setRoleOverride] = useState<{
    userId: string | null;
    role: AppRole;
  } | null>(null);
  const [appState, setAppState] = useState<AppStateStatus | null>(
    AppState.currentState
  );
  const [loadedStorageKey, setLoadedStorageKey] = useState<string | null>(null);

  const userId = user?.id ?? null;
  const defaultRole: AppRole =
    user?.user_metadata?.role === "caregiver" ? "caregiver" : "patient";
  const currentRole: AppRole =
    roleOverride && roleOverride.userId === userId ? roleOverride.role : defaultRole;
  const storageKey = `ontimehealth_${userId ?? "guest"}_app_state_v1`;

  useEffect(() => {
    let isMounted = true;

    const restoreAppState = async () => {
      try {
        const storedValue = await ExpoSecureStoreAdapter.getItem(storageKey);
        if (!isMounted) return;

        if (storedValue) {
          const parsedValue: unknown = JSON.parse(storedValue);
          if (!isPersistedAppState(parsedValue)) {
            throw new Error("Data state aplikasi tersimpan memiliki format yang tidak valid.");
          }

          setMedicines(parsedValue.medicines);
          setRoleOverride({ userId, role: parsedValue.role });
          setProfileNameOverride(parsedValue.profileName);
          setIsSeniorMode(parsedValue.isSeniorMode);
          setSoundEnabled(parsedValue.soundEnabled);
          setStockAlertEnabled(parsedValue.stockAlertEnabled);
        } else {
          setMedicines(initialMedicines);
          setRoleOverride(null);
          setProfileNameOverride(null);
          setIsSeniorMode(false);
          setSoundEnabled(true);
          setStockAlertEnabled(true);
        }
      } catch (error) {
        if (!isMounted) return;
        console.warn("[AppContext] Gagal memulihkan data aplikasi:", error);
        setMedicines(initialMedicines);
        setRoleOverride(null);
        setProfileNameOverride(null);
        setIsSeniorMode(false);
        setSoundEnabled(true);
        setStockAlertEnabled(true);
      } finally {
        if (isMounted) {
          setLoadedStorageKey(storageKey);
        }
      }
    };

    void restoreAppState();
    return () => {
      isMounted = false;
    };
  }, [storageKey, userId]);

  const persistedState = useMemo<PersistedAppState>(
    () => ({
      medicines,
      role: currentRole,
      profileName: profileNameOverride,
      isSeniorMode,
      soundEnabled,
      stockAlertEnabled,
    }),
    [
      medicines,
      currentRole,
      profileNameOverride,
      isSeniorMode,
      soundEnabled,
      stockAlertEnabled,
    ]
  );
  const persistedStateRef = useRef(persistedState);
  const storageKeyRef = useRef(storageKey);
  const loadedStorageKeyRef = useRef(loadedStorageKey);

  useEffect(() => {
    persistedStateRef.current = persistedState;
    storageKeyRef.current = storageKey;
    loadedStorageKeyRef.current = loadedStorageKey;
  }, [loadedStorageKey, persistedState, storageKey]);

  useEffect(() => {
    if (loadedStorageKey !== storageKey) return;

    void savePersistedAppState(storageKey, persistedState).catch((error: unknown) => {
      console.error("[AppContext] Gagal menyimpan data aplikasi:", error);
    });
  }, [loadedStorageKey, persistedState, storageKey]);

  useEffect(() => {
    const subscription = AppState.addEventListener("change", (nextState) => {
      setAppState(nextState);

      if (
        nextState !== "active" &&
        loadedStorageKeyRef.current === storageKeyRef.current
      ) {
        void savePersistedAppState(
          storageKeyRef.current,
          persistedStateRef.current
        ).catch((error: unknown) => {
          console.error("[AppContext] Gagal menyimpan state saat lifecycle berubah:", error);
        });
      }
    });

    return () => subscription.remove();
  }, []);

  const userProfile = useMemo(() => {
    const metaRole = user?.user_metadata?.role === "caregiver" ? "caregiver" : "patient";
    const metaName =
      typeof user?.user_metadata?.full_name === "string" && metaRole === currentRole
        ? user.user_metadata.full_name
        : undefined;
    return buildProfileForRole(currentRole, profileNameOverride ?? metaName);
  }, [currentRole, profileNameOverride, user]);

  const switchRole = (role: AppRole) => {
    setRoleOverride({ userId, role });
  };

  const updateProfileName = (name: string) => {
    const cleanName = name.trim();
    if (cleanName) {
      setProfileNameOverride(cleanName);
    }
  };

  const toggleSeniorMode = () => {
    setIsSeniorMode((prev) => !prev);
  };

  const addMedicine = (newMed: Medicine) => {
    setMedicines((prev) => [newMed, ...prev]);
  };

  const updateMedicineStatus = (id: string, status: MedicineStatus, reason?: string) => {
    setMedicines((prev) =>
      prev.map((med) => {
        if (med.id === id) {
          return {
            ...med,
            status,
            missedReason: reason || med.missedReason,
          };
        }
        return med;
      })
    );
  };

  const takeMedicine = (id: string) => {
    setMedicines((prev) =>
      prev.map((med) => {
        if (med.id === id) {
          const newStock = med.stock !== undefined ? Math.max(0, med.stock - 1) : undefined;
          return {
            ...med,
            status: "taken",
            stock: newStock,
          };
        }
        return med;
      })
    );
  };

  const snoozeMedicine = (id: string, minutes: number) => {
    setMedicines((prev) =>
      prev.map((med) => {
        if (med.id === id) {
          return {
            ...med,
            status: "snoozed",
            note: `${med.note || ""} (Ditunda ${minutes} mnt)`,
          };
        }
        return med;
      })
    );
  };

  return (
    <AppContext.Provider
      value={{
        medicines,
        userProfile,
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
        isAppStateReady: loadedStorageKey === storageKey,
        addMedicine,
        updateMedicineStatus,
        snoozeMedicine,
        takeMedicine,
      }}
    >
      {children}
    </AppContext.Provider>
  );
};

export const useApp = () => {
  const context = useContext(AppContext);
  if (!context) {
    throw new Error("useApp must be used within an AppProvider");
  }
  return context;
};
