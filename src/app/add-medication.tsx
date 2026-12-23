import { Ionicons } from "@expo/vector-icons";
import * as DocumentPicker from "expo-document-picker";
import { useRouter } from "expo-router";
import React, { useState } from "react";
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
import { useApp } from "../context/AppContext";
import {
  MedicationReminderResult,
  scheduleMedicationReminders,
} from "../lib/medication-reminders";
import { colors, shadows } from "../styles/theme";
import { Medicine, MedicineForm } from "../types/medicine";
import { formatMedicineReminderTimes } from "../utils/medicineLogic";

const defaultTimesForFrequency = (value: string): string[] => {
  if (value === "1x sehari") return ["08:00"];
  if (value === "2x sehari") return ["08:00", "20:00"];
  if (value === "3x sehari") return ["08:00", "14:00", "20:00"];
  return [];
};

const formatFileSize = (size?: number): string => {
  if (size === undefined) return "Ukuran file tidak tersedia";
  if (size < 1024) return `${size} B`;
  if (size < 1024 * 1024) return `${(size / 1024).toFixed(1)} KB`;
  return `${(size / (1024 * 1024)).toFixed(1)} MB`;
};

export default function AddMedicationScreen() {
  const router = useRouter();
  const insets = useSafeAreaInsets();
  const { addMedicine, isSeniorMode } = useApp();

  const [step, setStep] = useState<number>(1);

  // Form State (5 Langkah)
  const [name, setName] = useState("");
  const [form, setForm] = useState<MedicineForm>("Tablet");
  const [dosage, setDosage] = useState("1 Tablet (500 mg)");
  const [mealRule, setMealRule] = useState("Sesudah makan");
  const [frequency, setFrequency] = useState("2x sehari");
  const [times, setTimes] = useState(defaultTimesForFrequency("2x sehari"));
  const [duration, setDuration] = useState("Rutin / Jangka Panjang");
  const [stock, setStock] = useState("20");
  const [specialNote, setSpecialNote] = useState("");
  const [prescription, setPrescription] =
    useState<DocumentPicker.DocumentPickerAsset | null>(null);
  const [isSaving, setIsSaving] = useState(false);

  const handlePickPrescription = async () => {
    try {
      const result = await DocumentPicker.getDocumentAsync({
        type: ["application/pdf", "image/*"],
        copyToCacheDirectory: false,
        multiple: false,
      });
      if (!result.canceled) setPrescription(result.assets[0] ?? null);
    } catch (error) {
      Alert.alert(
        "Gagal memilih resep",
        error instanceof Error ? error.message : "Silakan coba lagi.",
      );
    }
  };

  const handleFrequencyChange = (nextFrequency: string) => {
    setFrequency(nextFrequency);
    setTimes(defaultTimesForFrequency(nextFrequency));
  };

  const handleNext = async () => {
    if (isSaving) return;
    if (step === 1 && !name.trim()) {
      Alert.alert("Perhatian", "Silakan masukkan nama obat terlebih dahulu.");
      return;
    }
    if (
      step === 4 &&
      frequency !== "Bila perlu (PRN)" &&
      (times.some((time) => !/^([01]\d|2[0-3]):[0-5]\d$/.test(time.trim())) ||
        new Set(times).size !== times.length)
    ) {
      Alert.alert(
        "Waktu tidak valid",
        "Masukkan waktu berbeda dalam format 24 jam untuk setiap dosis, misalnya 08:30.",
      );
      return;
    }
    if (step < 5) {
      setStep(step + 1);
    } else {
      const stockCount = Number(stock);
      if (!Number.isInteger(stockCount) || stockCount < 0) {
        Alert.alert("Stok tidak valid", "Masukkan jumlah stok berupa bilangan bulat 0 atau lebih.");
        return;
      }

      const reminderTimes = [...times].sort((a, b) => a.localeCompare(b));
      const newMed: Medicine = {
        id: `med-${Date.now()}`,
        name: name.trim(),
        dosage: dosage.trim(),
        dose: dosage.trim(),
        form,
        time: reminderTimes[0] ?? "08:00",
        reminderTimes,
        status: "pending",
        note: specialNote.trim() ? `${mealRule} • ${specialNote.trim()}` : mealRule,
        instruction: specialNote.trim() ? `${mealRule} • ${specialNote.trim()}` : mealRule,
        frequency,
        duration,
        stock: stockCount,
      };

      setIsSaving(true);
      try {
        const savedMedicine = await addMedicine(newMed);
        let reminderResult: MedicationReminderResult;
        try {
          reminderResult = await scheduleMedicationReminders(savedMedicine);
        } catch (error) {
          Alert.alert(
            "Jadwal tersimpan, pengingat gagal dijadwalkan",
            error instanceof Error ? error.message : "Silakan coba lagi.",
            [{ text: "OK", onPress: () => router.back() }],
          );
          return;
        }

        const reminderMessage =
          reminderResult === "scheduled"
            ? `Pengingat harian dijadwalkan pukul ${formatMedicineReminderTimes(savedMedicine)}. Waktu pengiriman dapat dipengaruhi pengaturan perangkat.`
            : reminderResult === "permission-denied"
              ? "Jadwal tersimpan, tetapi izin notifikasi ditolak. Aktifkan izin notifikasi di pengaturan perangkat untuk menerima pengingat."
              : reminderResult === "unsupported"
                ? "Jadwal tersimpan, tetapi notifikasi lokal hanya tersedia di aplikasi iOS dan Android."
                : "Jadwal tersimpan. Obat PRN tidak mendapat pengingat harian otomatis.";

        Alert.alert("Jadwal tersimpan", reminderMessage, [
          { text: "OK", onPress: () => router.back() },
        ]);
      } catch (error) {
        Alert.alert(
          "Gagal menyimpan jadwal",
          error instanceof Error ? error.message : "Silakan coba lagi.",
        );
      } finally {
        setIsSaving(false);
      }
    }
  };

  const forms: { type: MedicineForm; icon: keyof typeof Ionicons.glyphMap; desc: string }[] = [
    { type: "Tablet", icon: "disc", desc: "Pil padat bulat/oval" },
    { type: "Kapsul", icon: "medical", desc: "Kapsul gelatin" },
    { type: "Sirup", icon: "water", desc: "Obat cair/larutan" },
    { type: "Injeksi", icon: "color-wand", desc: "Suntikan/Insulin" },
  ];

  const mealRules = ["Sebelum makan", "Sesudah makan", "Bersama makan"];
  const frequencies = ["1x sehari", "2x sehari", "3x sehari", "Bila perlu (PRN)"];

  return (
    <KeyboardAvoidingView
      style={{ flex: 1, backgroundColor: colors.background }}
      behavior={Platform.OS === "ios" ? "padding" : undefined}
    >
      {/* Header */}
      <View style={[styles.header, { paddingTop: insets.top + 10 }]}>
        <Pressable
          style={styles.backBtn}
          onPress={() => (step > 1 ? setStep(step - 1) : router.back())}
        >
          <Ionicons name="arrow-back" size={20} color={colors.textPrimary} />
        </Pressable>
        <View style={{ flex: 1, marginLeft: 12 }}>
          <Text style={[styles.headerTitle, isSeniorMode && { fontSize: 20 }]}>
            Tambah Jadwal Obat
          </Text>
          <Text style={styles.headerSubtitle}>Langkah {step} dari 5</Text>
        </View>
        <Pressable onPress={() => router.back()}>
          <Ionicons name="close-circle-outline" size={26} color={colors.textMuted} />
        </Pressable>
      </View>

      {/* Progress Bar Multi-Step */}
      <View style={styles.progressBarTrack}>
        <View style={[styles.progressBarFill, { width: `${(step / 5) * 100}%` }]} />
      </View>

      <ScrollView
        style={{ flex: 1 }}
        contentContainerStyle={styles.content}
        keyboardShouldPersistTaps="handled"
        showsVerticalScrollIndicator={false}
      >
        {/* STEP 1: NAMA OBAT */}
        {step === 1 && (
          <View style={styles.stepCard}>
            <View style={styles.badgeStep}>
              <Ionicons name="medkit" size={24} color={colors.primary} />
            </View>
            <Text style={styles.stepTitle}>Apa nama obat yang diminum?</Text>
            <Text style={styles.stepDesc}>Ketik nama obat sesuai resep dokter atau kemasan.</Text>

            <TextInput
              style={[styles.input, isSeniorMode && styles.inputSenior]}
              placeholder="Contoh: Parasetamol, Amlodipine"
              placeholderTextColor={colors.textMuted}
              value={name}
              onChangeText={setName}
              autoFocus
            />

            <Text style={[styles.label, { marginTop: 18 }]}>Catatan Khusus (Opsional):</Text>
            <TextInput
              style={[styles.input, { minHeight: 70, textAlignVertical: "top" }]}
              placeholder="Contoh: Jangan diminum bersama susu, habiskan antibiotik"
              placeholderTextColor={colors.textMuted}
              value={specialNote}
              onChangeText={setSpecialNote}
              multiline
            />
          </View>
        )}

        {/* STEP 2: BENTUK OBAT */}
        {step === 2 && (
          <View style={styles.stepCard}>
            <View style={styles.badgeStep}>
              <Ionicons name="shapes" size={24} color={colors.primary} />
            </View>
            <Text style={styles.stepTitle}>Pilih bentuk sediaan obat</Text>
            <Text style={styles.stepDesc}>Bentuk obat membantu visualisasi pengingat yang jelas.</Text>

            <View style={{ gap: 10, marginTop: 10 }}>
              {forms.map((item) => (
                <Pressable
                  key={item.type}
                  style={[
                    styles.optionCard,
                    form === item.type && styles.optionCardActive,
                  ]}
                  onPress={() => setForm(item.type)}
                >
                  <View
                    style={[
                      styles.iconWrap,
                      form === item.type && { backgroundColor: colors.primary },
                    ]}
                  >
                    <Ionicons
                      name={item.icon}
                      size={22}
                      color={form === item.type ? "#FFF" : colors.primary}
                    />
                  </View>
                  <View style={{ flex: 1, marginLeft: 14 }}>
                    <Text
                      style={[
                        styles.optionTitle,
                        form === item.type && { color: colors.primaryDark },
                        isSeniorMode && { fontSize: 18 },
                      ]}
                    >
                      {item.type}
                    </Text>
                    <Text style={styles.optionDesc}>{item.desc}</Text>
                  </View>
                  {form === item.type && (
                    <Ionicons name="checkmark-circle" size={22} color={colors.primary} />
                  )}
                </Pressable>
              ))}
            </View>
          </View>
        )}

        {/* STEP 3: DOSIS & ATURAN PAKAI */}
        {step === 3 && (
          <View style={styles.stepCard}>
            <View style={styles.badgeStep}>
              <Ionicons name="nutrition" size={24} color={colors.primary} />
            </View>
            <Text style={styles.stepTitle}>Berapa dosis & aturan pakainya?</Text>
            <Text style={styles.stepDesc}>Tentukan takaran yang harus diminum setiap jadwal.</Text>

            <Text style={styles.label}>Dosis per Konsumsi:</Text>
            <TextInput
              style={[styles.input, isSeniorMode && styles.inputSenior]}
              placeholder="Contoh: 1 Tablet (500 mg) / 10 ml"
              placeholderTextColor={colors.textMuted}
              value={dosage}
              onChangeText={setDosage}
            />

            <Text style={[styles.label, { marginTop: 18 }]}>Aturan Minum Terhadap Makanan:</Text>
            <View
              style={{
                flexDirection: "row",
                flexWrap: "wrap",
                gap: 8,
                marginTop: 8,
              }}
            >
              {mealRules.map((rule) => (
                <Pressable
                  key={rule}
                  style={[
                    styles.chip,
                    mealRule === rule && styles.chipActive,
                  ]}
                  onPress={() => setMealRule(rule)}
                >
                  <Text
                    style={[
                      styles.chipText,
                      mealRule === rule && styles.chipTextActive,
                    ]}
                  >
                    {rule}
                  </Text>
                </Pressable>
              ))}
            </View>

            <Text style={[styles.label, { marginTop: 18 }]}>Lampiran Resep (Opsional):</Text>
            <Pressable
              style={[styles.optionCard, { marginTop: 4 }]}
              onPress={() => void handlePickPrescription()}
            >
              <View style={styles.iconWrap}>
                <Ionicons name="document-attach" size={22} color={colors.primary} />
              </View>
              <View style={{ flex: 1, marginLeft: 14 }}>
                <Text style={styles.optionTitle}>
                  {prescription ? "Ganti dokumen resep" : "Pilih PDF atau foto resep"}
                </Text>
                <Text style={styles.optionDesc}>PDF atau gambar dari perangkat</Text>
              </View>
              <Ionicons name="chevron-forward" size={20} color={colors.textMuted} />
            </Pressable>
            {prescription && (
              <View style={styles.filePreview}>
                <View style={{ flex: 1 }}>
                  <Text style={styles.fileName} numberOfLines={1}>
                    {prescription.name}
                  </Text>
                  <Text style={styles.optionDesc}>
                    {prescription.mimeType ?? "Tipe file tidak tersedia"} • {formatFileSize(prescription.size)}
                  </Text>
                  <Text style={styles.fileUri} numberOfLines={2}>
                    {prescription.uri}
                  </Text>
                </View>
                <Pressable
                  accessibilityLabel="Hapus pilihan resep"
                  onPress={() => setPrescription(null)}
                  hitSlop={8}
                >
                  <Ionicons name="close-circle" size={22} color={colors.statusMissed} />
                </Pressable>
              </View>
            )}
            <Text style={styles.helperText}>
              Dokumen hanya dipratinjau dari perangkat ini dan tidak diunggah atau disimpan ke akun.
            </Text>
          </View>
        )}

        {/* STEP 4: FREKUENSI & JAM ALARM */}
        {step === 4 && (
          <View style={styles.stepCard}>
            <View style={styles.badgeStep}>
              <Ionicons name="alarm" size={24} color={colors.primary} />
            </View>
            <Text style={styles.stepTitle}>Kapan obat harus diminum?</Text>
            <Text style={styles.stepDesc}>Atur waktu untuk setiap dosis harian.</Text>

            <Text style={styles.label}>Frekuensi Minum:</Text>
            <View style={{ flexDirection: "row", flexWrap: "wrap", gap: 8, marginTop: 8 }}>
              {frequencies.map((freq) => (
                <Pressable
                  key={freq}
                  style={[
                    styles.chip,
                    frequency === freq && styles.chipActive,
                  ]}
                  onPress={() => handleFrequencyChange(freq)}
                >
                  <Text
                    style={[
                      styles.chipText,
                      frequency === freq && styles.chipTextActive,
                    ]}
                  >
                    {freq}
                  </Text>
                </Pressable>
              ))}
            </View>

            {frequency !== "Bila perlu (PRN)" &&
              times.map((time, index) => (
                <View key={`dose-time-${index}`} style={{ marginTop: index === 0 ? 12 : 10 }}>
                  <Text style={styles.label}>Waktu Dosis {index + 1} (24 jam):</Text>
                  <TextInput
                    style={[
                      styles.input,
                      { fontSize: 24, textAlign: "center", fontWeight: "900", color: colors.primaryDark },
                    ]}
                    placeholder={defaultTimesForFrequency(frequency)[index]}
                    placeholderTextColor={colors.textMuted}
                    value={time}
                    onChangeText={(value) =>
                      setTimes((current) =>
                        current.map((currentTime, currentIndex) =>
                          currentIndex === index ? value : currentTime,
                        ),
                      )
                    }
                  />
                </View>
              ))}
            <Text style={styles.helperText}>
              {frequency === "Bila perlu (PRN)"
                ? "Obat PRN tidak dijadwalkan otomatis. Catat dan minum sesuai arahan tenaga kesehatan."
                : "Pengingat lokal berulang setiap hari sampai jadwal dihapus. Sistem operasi dapat menunda notifikasi; ikuti durasi dan arahan tenaga kesehatan."}
            </Text>
          </View>
        )}

        {/* STEP 5: DURASI & STOK */}
        {step === 5 && (
          <View style={styles.stepCard}>
            <View style={styles.badgeStep}>
              <Ionicons name="cube" size={24} color={colors.primary} />
            </View>
            <Text style={styles.stepTitle}>Durasi & Stok Obat</Text>
            <Text style={styles.stepDesc}>Sistem akan memberi tahu secara pintar bila stok tersisa sedikit.</Text>

            <Text style={styles.label}>Durasi Pengobatan:</Text>
            <TextInput
              style={styles.input}
              placeholder="Contoh: 7 hari / 30 hari / Rutin"
              placeholderTextColor={colors.textMuted}
              value={duration}
              onChangeText={setDuration}
            />

            <Text style={[styles.label, { marginTop: 18 }]}>Jumlah Stok Fisik Tersedia:</Text>
            <TextInput
              style={styles.input}
              placeholder="Contoh: 20"
              placeholderTextColor={colors.textMuted}
              keyboardType="numeric"
              value={stock}
              onChangeText={setStock}
            />

            <View style={styles.stockNoticeBox}>
              <Ionicons name="notifications" size={20} color={colors.primary} />
              <Text style={styles.stockNoticeText}>
                Smart Reminder akan otomatis memperingatkan Anda saat stok obat tersisa ≤ 3 dosis agar tidak terlambat membeli isi ulang.
              </Text>
            </View>
          </View>
        )}
      </ScrollView>

      {/* Footer Navigasi */}
      <View style={[styles.footer, { paddingBottom: insets.bottom + 14 }]}>
        <Pressable
          style={[styles.submitBtn, isSaving && { opacity: 0.7 }]}
          onPress={handleNext}
          disabled={isSaving}
        >
          {isSaving ? <ActivityIndicator size="small" color="#FFF" /> : null}
          <Text style={[styles.submitBtnText, isSeniorMode && { fontSize: 18 }]}>
            {isSaving ? "Menyimpan..." : step === 5 ? "Simpan Jadwal" : "Lanjutkan"}
          </Text>
          {!isSaving ? (
            <Ionicons
              name={step === 5 ? "checkmark-circle" : "arrow-forward"}
              size={20}
              color="#FFF"
            />
          ) : null}
        </Pressable>
      </View>
    </KeyboardAvoidingView>
  );
}

const styles = StyleSheet.create({
  header: {
    flexDirection: "row",
    alignItems: "center",
    paddingHorizontal: 20,
    paddingBottom: 12,
    backgroundColor: colors.cardBackground,
    borderBottomWidth: 1,
    borderBottomColor: colors.border,
  },
  backBtn: {
    width: 40,
    height: 40,
    borderRadius: 20,
    backgroundColor: "#F1F5F9",
    alignItems: "center",
    justifyContent: "center",
  },
  headerTitle: {
    fontSize: 17,
    fontWeight: "900",
    color: colors.textPrimary,
  },
  headerSubtitle: {
    fontSize: 12,
    color: colors.textSecondary,
    marginTop: 2,
    fontWeight: "600",
  },
  progressBarTrack: {
    height: 4,
    backgroundColor: "#E2E8F0",
  },
  progressBarFill: {
    height: 4,
    backgroundColor: colors.primary,
  },
  content: {
    padding: 20,
  },
  stepCard: {
    backgroundColor: colors.cardBackground,
    borderRadius: 24,
    padding: 22,
    borderWidth: 1,
    borderColor: colors.border,
    ...shadows.card,
  },
  badgeStep: {
    width: 52,
    height: 52,
    borderRadius: 26,
    backgroundColor: colors.primaryLight,
    alignItems: "center",
    justifyContent: "center",
    marginBottom: 16,
    borderWidth: 1,
    borderColor: colors.borderTeal,
  },
  stepTitle: {
    fontSize: 20,
    fontWeight: "900",
    color: colors.textPrimary,
  },
  stepDesc: {
    fontSize: 13,
    color: colors.textSecondary,
    marginTop: 4,
    marginBottom: 18,
  },
  label: {
    fontSize: 13,
    fontWeight: "800",
    color: colors.textPrimary,
    marginBottom: 6,
  },
  helperText: {
    color: colors.textSecondary,
    fontSize: 12,
    lineHeight: 17,
    marginTop: 8,
  },
  filePreview: {
    flexDirection: "row",
    alignItems: "center",
    gap: 12,
    marginTop: 10,
    padding: 12,
    borderRadius: 14,
    backgroundColor: "#F8FAFC",
    borderWidth: 1,
    borderColor: colors.border,
  },
  fileName: {
    color: colors.textPrimary,
    fontSize: 13,
    fontWeight: "800",
  },
  fileUri: {
    color: colors.textMuted,
    fontSize: 10,
    marginTop: 3,
  },
  input: {
    backgroundColor: "#F8FAFC",
    borderWidth: 1.5,
    borderColor: colors.border,
    borderRadius: 14,
    paddingHorizontal: 16,
    paddingVertical: 14,
    fontSize: 15,
    fontWeight: "600",
    color: colors.textPrimary,
  },
  inputSenior: {
    fontSize: 18,
    paddingVertical: 18,
    borderWidth: 2,
    borderColor: colors.primaryDark,
  },
  optionCard: {
    flexDirection: "row",
    alignItems: "center",
    backgroundColor: "#F8FAFC",
    borderWidth: 1.5,
    borderColor: colors.border,
    borderRadius: 18,
    padding: 16,
  },
  optionCardActive: {
    borderColor: colors.primary,
    backgroundColor: colors.primaryLightest,
  },
  iconWrap: {
    width: 44,
    height: 44,
    borderRadius: 22,
    backgroundColor: colors.primaryLight,
    alignItems: "center",
    justifyContent: "center",
  },
  optionTitle: {
    fontSize: 16,
    fontWeight: "800",
    color: colors.textPrimary,
  },
  optionDesc: {
    fontSize: 12,
    color: colors.textSecondary,
    marginTop: 2,
  },
  chip: {
    paddingVertical: 10,
    paddingHorizontal: 16,
    borderRadius: 12,
    backgroundColor: "#F1F5F9",
    borderWidth: 1,
    borderColor: colors.border,
  },
  chipActive: {
    backgroundColor: colors.primary,
    borderColor: colors.primary,
  },
  chipText: {
    fontSize: 13,
    fontWeight: "700",
    color: colors.textSecondary,
  },
  chipTextActive: {
    color: "#FFF",
  },
  stockNoticeBox: {
    flexDirection: "row",
    alignItems: "center",
    backgroundColor: colors.primaryLightest,
    borderRadius: 16,
    padding: 14,
    marginTop: 20,
    borderWidth: 1,
    borderColor: colors.borderTeal,
    gap: 10,
  },
  stockNoticeText: {
    flex: 1,
    fontSize: 12,
    color: colors.primaryDark,
    fontWeight: "600",
    lineHeight: 18,
  },
  footer: {
    backgroundColor: colors.cardBackground,
    paddingHorizontal: 20,
    paddingTop: 12,
    borderTopWidth: 1,
    borderTopColor: colors.border,
  },
  submitBtn: {
    backgroundColor: colors.primary,
    borderRadius: 16,
    paddingVertical: 16,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: 8,
    ...shadows.glow,
  },
  submitBtnText: {
    color: "#FFF",
    fontSize: 16,
    fontWeight: "900",
  },
});
