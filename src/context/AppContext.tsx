import React, { createContext, useContext, useMemo, useState } from "react";
import { initialMedicines } from "../data/medicines";
import { Medicine, MedicineStatus, UserProfile } from "../types/medicine";
import { useAuth } from "./AuthContext";

interface AppContextType {
  medicines: Medicine[];
  userProfile: UserProfile;
  currentRole: "patient" | "caregiver";
  switchRole: (role: "patient" | "caregiver") => void;
  isSeniorMode: boolean;
  toggleSeniorMode: () => void;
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

export const AppProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const { user } = useAuth();
  const [medicines, setMedicines] = useState<Medicine[]>(initialMedicines);
  const [isSeniorMode, setIsSeniorMode] = useState<boolean>(false);
  const [roleOverride, setRoleOverride] = useState<{
    userId: string | null;
    role: "patient" | "caregiver";
  } | null>(null);

  const userId = user?.id ?? null;
  const defaultRole: "patient" | "caregiver" =
    user?.user_metadata?.role === "caregiver" ? "caregiver" : "patient";
  const currentRole: "patient" | "caregiver" =
    roleOverride && roleOverride.userId === userId ? roleOverride.role : defaultRole;

  const userProfile = useMemo(() => {
    const metaRole = user?.user_metadata?.role === "caregiver" ? "caregiver" : "patient";
    const metaName =
      typeof user?.user_metadata?.full_name === "string" && metaRole === currentRole
        ? user.user_metadata.full_name
        : undefined;
    return buildProfileForRole(currentRole, metaName);
  }, [currentRole, user]);

  const switchRole = (role: "patient" | "caregiver") => {
    setRoleOverride({ userId, role });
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
        isSeniorMode,
        toggleSeniorMode,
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
