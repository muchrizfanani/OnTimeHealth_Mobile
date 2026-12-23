import React, { createContext, useContext, useEffect, useState } from "react";
import {
  Medicine,
  MedicineForm,
  MedicineStatus,
  CaregiverPatient,
  AdherenceRecord,
  UserProfile,
} from "../types/medicine";
import { initialMedicines } from "../data/medicines";
import { supabase } from "../lib/supabase";
import { useAuth } from "./AuthContext";

interface AppContextType {
  medicines: Medicine[];
  isLoadingMedicines: boolean;
  medicinesError: string | null;
  adherenceHistory: AdherenceRecord[];
  userProfile: UserProfile;
  isLoadingProfile: boolean;
  currentRole: "patient" | "caregiver";
  linkedPatient: CaregiverPatient | null;
  connectedCaregivers: { id: string; name: string }[];
  isLoadingRelationship: boolean;
  relationshipError: string | null;
  saveProfile: (profile: Omit<UserProfile, "role">) => Promise<void>;
  createCaregiverInvite: () => Promise<string>;
  redeemCaregiverInvite: (code: string) => Promise<void>;
  unlinkPatient: () => Promise<void>;
  disconnectCaregiver: (caregiverId: string) => Promise<void>;
  isSeniorMode: boolean;
  toggleSeniorMode: () => void;
  addMedicine: (medicine: Medicine) => Promise<Medicine>;
  deleteMedicine: (id: string) => Promise<void>;
  updateMedicineStatus: (id: string, status: MedicineStatus, reason?: string) => Promise<void>;
  snoozeMedicine: (id: string, minutes: number) => Promise<void>;
  takeMedicine: (id: string) => Promise<void>;
}

interface MedicineRow {
  id: string;
  name: string;
  dosage: string;
  form: MedicineForm;
  time: string;
  reminder_times?: string[] | null;
  status: MedicineStatus;
  note: string | null;
  duration: string | null;
  frequency: string | null;
  stock: number | null;
  missed_reason: string | null;
}

interface MedicineSnapshot {
  ownerId: string | null;
  items: Medicine[];
}

interface LinkedPatientSnapshot {
  ownerId: string;
  patient: CaregiverPatient | null;
}

function mapMedicineRow(item: MedicineRow): Medicine {
  return {
    id: item.id,
    name: item.name,
    dosage: item.dosage,
    form: item.form,
    time: item.time,
    reminderTimes: item.reminder_times?.length ? item.reminder_times : undefined,
    status: item.status,
    note: item.note ?? undefined,
    duration: item.duration ?? undefined,
    frequency: item.frequency ?? undefined,
    stock: item.stock ?? undefined,
    missedReason: item.missed_reason ?? undefined,
  };
}

const AppContext = createContext<AppContextType | undefined>(undefined);

export const AppProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const { user } = useAuth();
  const [medicineSnapshot, setMedicineSnapshot] = useState<MedicineSnapshot>({
    ownerId: null,
    items: initialMedicines,
  });
  const [medicineLoadResult, setMedicineLoadResult] = useState<{
    userId: string;
    error: string | null;
  } | null>(null);
  const [historySnapshot, setHistorySnapshot] = useState<{ patientId: string; items: AdherenceRecord[] } | null>(null);
  const [isSeniorMode, setIsSeniorMode] = useState<boolean>(false);
  const [currentRole, setCurrentRole] = useState<"patient" | "caregiver">(
    user?.user_metadata?.role === "caregiver" ? "caregiver" : "patient",
  );
  const [isLoadingProfile, setIsLoadingProfile] = useState(!!user);
  const [linkedPatientSnapshot, setLinkedPatientSnapshot] = useState<LinkedPatientSnapshot | null>(null);
  const [caregiverSnapshot, setCaregiverSnapshot] = useState<{ ownerId: string; items: { id: string; name: string }[] } | null>(null);
  const [isLoadingRelationship, setIsLoadingRelationship] = useState(false);
  const [relationshipError, setRelationshipError] = useState<string | null>(null);
  const [userProfile, setUserProfile] = useState<UserProfile>({
    name: user?.user_metadata?.full_name || user?.email?.split("@")[0] || "Pengguna",
    condition: "",
    role: user?.user_metadata?.role === "caregiver" ? "caregiver" : "patient",
  });
  const linkedPatient = currentRole === "caregiver" && linkedPatientSnapshot?.ownerId === user?.id
    ? linkedPatientSnapshot?.patient ?? null
    : null;
  const connectedCaregivers = currentRole === "patient" && caregiverSnapshot?.ownerId === user?.id
    ? caregiverSnapshot?.items ?? []
    : [];

  const activePatientId = currentRole === "patient" ? user?.id : linkedPatient?.id;
  const medicineRequestId = user && activePatientId ? `${user.id}:${activePatientId}` : null;
  const medicines = user
    ? medicineSnapshot.ownerId === activePatientId && activePatientId
      ? medicineSnapshot.items
      : []
    : initialMedicines;
  const isLoadingMedicines =
    !!medicineRequestId && medicineLoadResult?.userId !== medicineRequestId;
  const medicinesError =
    medicineRequestId && medicineLoadResult?.userId === medicineRequestId
      ? medicineLoadResult.error
      : null;
  const adherenceHistory = historySnapshot?.patientId === activePatientId ? historySnapshot?.items ?? [] : [];

  useEffect(() => {
    if (!user) return;

    let active = true;
    void (async () => {
      const { data, error } = await supabase
        .from("profiles")
        .select("id, role, full_name, age, gender, medical_history")
        .eq("id", user.id)
        .maybeSingle();
      if (!active) return;
      if (error) {
        setIsLoadingProfile(false);
        return;
      }
      if (data) {
        const role = data.role === "caregiver" ? "caregiver" : "patient";
        setCurrentRole(role);
        setUserProfile({
          name: data.full_name || user.email?.split("@")[0] || "Pengguna",
          age: data.age ?? undefined,
          gender: data.gender ?? undefined,
          condition: data.medical_history || "",
          role,
        });
      }
      setIsLoadingProfile(false);
    })();
    return () => { active = false; };
  }, [user]);

  useEffect(() => {
    if (!user) return;
    let active = true;
    void (async () => {
      setIsLoadingRelationship(true);
      setRelationshipError(null);
      if (currentRole === "patient") {
        const { data: links, error } = await supabase.from("caregiver_links")
          .select("caregiver_id").eq("patient_id", user.id);
        if (!active) return;
        if (error || !links?.length) {
          setCaregiverSnapshot({ ownerId: user.id, items: [] });
          setIsLoadingRelationship(false);
          return;
        }
        const { data: caregivers, error: caregiverError } = await supabase.from("profiles")
          .select("id, full_name").in("id", links.map((link) => link.caregiver_id));
        if (!active) return;
        setRelationshipError(caregiverError?.message ?? null);
        setCaregiverSnapshot({ ownerId: user.id, items: (caregivers ?? []).map((item) => ({ id: item.id, name: item.full_name || "Pendamping" })) });
        setIsLoadingRelationship(false);
        return;
      }
      const { data: relation, error: relationErrorResult } = await supabase
        .from("caregiver_links")
        .select("patient_id")
        .eq("caregiver_id", user.id)
        .order("created_at", { ascending: true })
        .limit(1)
        .maybeSingle();
      if (!active) return;
      if (relationErrorResult) {
        setRelationshipError(relationErrorResult.message);
        setLinkedPatientSnapshot({ ownerId: user.id, patient: null });
        setIsLoadingRelationship(false);
        return;
      }
      if (!relation) {
        setLinkedPatientSnapshot({ ownerId: user.id, patient: null });
        setIsLoadingRelationship(false);
        return;
      }
      const { data: patient, error: patientError } = await supabase
        .from("profiles")
        .select("id, full_name, age, gender, medical_history")
        .eq("id", relation.patient_id)
        .maybeSingle();
      if (!active) return;
      setRelationshipError(patientError?.message ?? null);
      setLinkedPatientSnapshot({ ownerId: user.id, patient: patient ? {
        id: patient.id,
        name: patient.full_name || "Pasien",
        age: patient.age ?? undefined,
        gender: patient.gender ?? undefined,
        condition: patient.medical_history || "Riwayat medis belum diisi",
      } : null });
      setIsLoadingRelationship(false);
    })();
    return () => { active = false; };
  }, [user, currentRole]);

  useEffect(() => {
    if (!user || !activePatientId) return;
    let active = true;
    void (async () => {
      try {
        const { data, error } = await supabase
          .from("medicines")
          .select("*")
          .eq("user_id", activePatientId)
          .order("time", { ascending: true });
        if (!active) return;
        if (error) {
          setMedicineSnapshot({ ownerId: activePatientId, items: [] });
          setMedicineLoadResult({ userId: `${user.id}:${activePatientId}`, error: error.message });
          return;
        }
        setMedicineSnapshot({ ownerId: activePatientId, items: ((data ?? []) as MedicineRow[]).map(mapMedicineRow) });
        setMedicineLoadResult({ userId: `${user.id}:${activePatientId}`, error: null });
        const { data: history, error: historyError } = await supabase
          .from("adherence_history")
          .select("id, medicine_id, status, reason, recorded_at")
          .eq("user_id", activePatientId)
          .order("recorded_at", { ascending: false })
          .limit(30);
        if (!active) return;
        setHistorySnapshot({
          patientId: activePatientId,
          items: (historyError ? [] : history ?? []).map((item) => ({
            id: item.id,
            medicineId: item.medicine_id,
            status: item.status as MedicineStatus,
            reason: item.reason ?? undefined,
            recordedAt: item.recorded_at,
          })),
        });
      } catch (error: unknown) {
        if (!active) return;
        setMedicineSnapshot({ ownerId: activePatientId, items: [] });
        setHistorySnapshot({ patientId: activePatientId, items: [] });
        setMedicineLoadResult({ userId: `${user.id}:${activePatientId}`, error: error instanceof Error ? error.message : "Gagal memuat jadwal obat." });
      }
    })();
    return () => { active = false; };
  }, [user, activePatientId]);

  const updateCurrentMedicines = (
    update: (current: Medicine[]) => Medicine[],
  ) => {
    setMedicineSnapshot((current) => {
      const currentItems = user
        ? current.ownerId === activePatientId
          ? current.items
          : []
        : initialMedicines;

      return {
        ownerId: activePatientId ?? null,
        items: update(currentItems),
      };
    });
  };

  const saveProfile = async (profile: Omit<UserProfile, "role">) => {
    if (!user) throw new Error("Silakan masuk terlebih dahulu.");
    const { data, error } = await supabase.from("profiles").update({
      full_name: profile.name.trim(),
      age: profile.age ?? null,
      gender: profile.gender ?? null,
      medical_history: profile.condition.trim(),
    }).eq("id", user.id).select("id").maybeSingle();
    if (error) throw error;
    if (!data) throw new Error("Profil tidak ditemukan atau tidak dapat disimpan.");
    setUserProfile({ ...profile, name: profile.name.trim(), condition: profile.condition.trim(), role: currentRole });
  };

  const createCaregiverInvite = async () => {
    const { data, error } = await supabase.rpc("create_caregiver_invite");
    if (error) throw error;
    if (typeof data !== "string") throw new Error("Kode undangan tidak berhasil dibuat.");
    return data;
  };

  const redeemCaregiverInvite = async (code: string) => {
    const { data, error } = await supabase.rpc("redeem_caregiver_invite", { p_code: code.trim() });
    if (error) throw error;
    if (typeof data !== "string") throw new Error("Kode berhasil dipakai, tetapi data pasien tidak ditemukan.");
    const { data: patient, error: patientError } = await supabase.from("profiles")
      .select("id, full_name, age, gender, medical_history").eq("id", data).single();
    if (patientError) throw patientError;
    setLinkedPatientSnapshot({ ownerId: user?.id ?? "", patient: { id: patient.id, name: patient.full_name || "Pasien", age: patient.age ?? undefined, gender: patient.gender ?? undefined, condition: patient.medical_history || "Riwayat medis belum diisi" } });
  };

  const unlinkPatient = async () => {
    if (!linkedPatient) return;
    const { error } = await supabase.rpc("unlink_caregiver", { p_patient_id: linkedPatient.id });
    if (error) throw error;
    setLinkedPatientSnapshot({ ownerId: user?.id ?? "", patient: null });
  };

  const disconnectCaregiver = async (caregiverId: string) => {
    if (!user) throw new Error("Silakan masuk terlebih dahulu.");
    const { error } = await supabase.rpc("unlink_caregiver", {
      p_patient_id: user.id,
      p_caregiver_id: caregiverId,
    });
    if (error) throw error;
    setCaregiverSnapshot((current) => current?.ownerId === user.id
      ? { ...current, items: current.items.filter((item) => item.id !== caregiverId) }
      : current);
  };

  const toggleSeniorMode = () => {
    setIsSeniorMode((prev) => !prev);
  };

  const addMedicine = async (newMed: Medicine): Promise<Medicine> => {
    let savedMedicine = newMed;

    if (user) {
      const { data, error } = await supabase
        .from("medicines")
        .insert({
          user_id: user.id,
          name: newMed.name,
          dosage: newMed.dosage,
          form: newMed.form,
          time: newMed.time,
          reminder_times: newMed.reminderTimes ?? [],
          status: newMed.status,
          note: newMed.note,
          duration: newMed.duration,
          frequency: newMed.frequency,
          stock: newMed.stock,
          missed_reason: newMed.missedReason,
        })
        .select()
        .single();

      if (error) throw error;
      if (!data) throw new Error("Data obat tidak dikembalikan oleh server.");
      savedMedicine = mapMedicineRow(data as MedicineRow);
    }

    updateCurrentMedicines((current) => [savedMedicine, ...current]);
    return savedMedicine;
  };

  const deleteMedicine = async (id: string) => {
    if (!medicines.some((item) => item.id === id)) {
      throw new Error("Jadwal obat tidak ditemukan.");
    }

    if (user) {
      const { data, error } = await supabase
        .from("medicines")
        .delete()
        .eq("id", id)
        .select("id")
        .maybeSingle();

      if (error) throw error;
      if (!data) {
        throw new Error(
          "Jadwal tidak ditemukan atau Anda tidak memiliki izin untuk menghapusnya.",
        );
      }
    }

    updateCurrentMedicines((current) =>
      current.filter((medicine) => medicine.id !== id),
    );
  };

  const persistMedicineStatus = async (
    id: string,
    status: MedicineStatus,
    reason?: string,
    stock?: number,
  ) => {
    const medicine = medicines.find((item) => item.id === id);
    if (!medicine) throw new Error("Jadwal obat tidak ditemukan.");

    if (user) {
      const update: {
        status: MedicineStatus;
        missed_reason: string | null;
        updated_at: string;
        stock?: number;
      } = {
        status,
        missed_reason: status === "missed" ? reason ?? null : null,
        updated_at: new Date().toISOString(),
      };
      if (stock !== undefined) update.stock = stock;

      const { data, error } = await supabase
        .from("medicines")
        .update(update)
        .eq("id", id)
        .select("id")
        .maybeSingle();
      if (error) throw error;
      if (!data) {
        throw new Error(
          "Jadwal obat tidak ditemukan atau tidak dapat diperbarui.",
        );
      }
    }

    updateCurrentMedicines((current) =>
      current.map((item) =>
        item.id === id
          ? {
              ...item,
              status,
              missedReason:
                status === "missed" ? reason ?? item.missedReason : undefined,
              ...(stock !== undefined ? { stock } : {}),
            }
          : item,
      ),
    );

    if (user) {
      const { error } = await supabase.from("adherence_history").insert({
        medicine_id: id,
        user_id: user.id,
        status,
        reason,
      });
      if (error) {
        throw new Error(
          `Status obat tersimpan, tetapi riwayat gagal disimpan: ${error.message}`,
        );
      }
    }
  };

  const updateMedicineStatus = async (
    id: string,
    status: MedicineStatus,
    reason?: string,
  ) => {
    await persistMedicineStatus(id, status, reason);
  };

  const takeMedicine = async (id: string) => {
    const medicine = medicines.find((item) => item.id === id);
    if (!medicine) throw new Error("Jadwal obat tidak ditemukan.");

    const nextStock =
      medicine.stock === undefined
        ? undefined
        : Math.max(0, medicine.stock - 1);
    await persistMedicineStatus(id, "taken", undefined, nextStock);
  };

  const snoozeMedicine = async (id: string, minutes: number) => {
    if (!Number.isFinite(minutes) || minutes <= 0) {
      throw new Error("Durasi tunda harus lebih dari 0 menit.");
    }
    await persistMedicineStatus(id, "snoozed");
  };

  return (
    <AppContext.Provider
      value={{
        medicines,
        adherenceHistory,
        isLoadingMedicines,
        medicinesError,
        userProfile,
        isLoadingProfile,
        currentRole,
        linkedPatient,
        connectedCaregivers,
        isLoadingRelationship,
        relationshipError,
        saveProfile,
        createCaregiverInvite,
        redeemCaregiverInvite,
        unlinkPatient,
        disconnectCaregiver,
        isSeniorMode,
        toggleSeniorMode,
        addMedicine,
        deleteMedicine,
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
