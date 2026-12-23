import { Ionicons } from "@expo/vector-icons";
import React from "react";
import { ScrollView, StyleSheet, Text, View } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import BottomNav from "../components/BottomNav";
import { useApp } from "../context/AppContext";
import { colors, shadows } from "../styles/theme";
import { formatMedicineReminderTimes } from "../utils/medicineLogic";

export default function ModernCaregiverScreen() {
  const insets = useSafeAreaInsets();
  const { medicines, adherenceHistory, isSeniorMode, isLoadingMedicines, medicinesError, linkedPatient, isLoadingRelationship, relationshipError } = useApp();

  const missed = medicines.filter((m) => m.status === "missed");
  const taken = medicines.filter((m) => m.status === "taken");

  return (
    <View style={styles.container}>
      <View style={[styles.content, { paddingTop: insets.top + 10 }]}>
        <ScrollView
          style={{ flex: 1 }}
          contentContainerStyle={{ paddingBottom: 24 }}
          showsVerticalScrollIndicator={false}
        >
          {/* Header Caretaker */}
          <View style={styles.headerRow}>
            <View>
              <Text style={styles.badgeText}>MODE KELUARGA / CARETAKER</Text>
                <Text style={[styles.headerTitle, isSeniorMode && { fontSize: 24 }]}> 
                {linkedPatient ? `Pantau ${linkedPatient.name}` : "Pemantauan Pasien"}
              </Text>
              <Text style={styles.headerSubtitle}>
                {linkedPatient ? "Jadwal pasien yang terhubung" : "Hubungkan pasien dari menu Profil"}
              </Text>
            </View>
            <View style={styles.avatarFamily}>
              <Ionicons name="people" size={24} color={colors.primary} />
            </View>
          </View>

          {/* CRITICAL ALERT: Obat Terlewat */}
          {isLoadingRelationship || isLoadingMedicines || medicinesError || relationshipError || !linkedPatient || medicines.length === 0 ? (
            <View
              style={[
                styles.goodCard,
                medicinesError && { backgroundColor: colors.statusMissedBg },
              ]}
            >
              <View style={styles.goodIconWrap}>
                <Ionicons
                  name={
                    isLoadingMedicines
                      ? "hourglass-outline"
                      : medicinesError
                        ? "alert-circle-outline"
                        : "medical-outline"
                  }
                  size={22}
                  color={medicinesError ? colors.statusMissed : colors.primary}
                />
              </View>
              <View style={{ flex: 1, marginLeft: 12 }}>
                <Text style={styles.goodTitle}>
                  {isLoadingMedicines
                    ? "Memuat jadwal obat..."
                    : relationshipError || medicinesError
                      ? "Jadwal obat gagal dimuat"
                      : !linkedPatient
                        ? "Belum terhubung dengan pasien"
                        : "Belum ada data jadwal"}
                </Text>
                <Text style={styles.goodDesc}>
                  {relationshipError || medicinesError ||
                    (isLoadingMedicines
                      ? "Mohon tunggu sebentar."
                      : !linkedPatient
                        ? "Minta kode undangan dari pasien, lalu masukkan di halaman Profil."
                        : "Belum ada jadwal yang dapat dipantau.")}
                </Text>
              </View>
            </View>
          ) : missed.length > 0 ? (
            missed.map((m) => (
              <View key={m.id} style={styles.criticalCard}>
                <View style={{ flexDirection: "row", alignItems: "center", gap: 8 }}>
                  <Ionicons name="warning" size={22} color={colors.statusMissed} />
                  <Text style={styles.criticalTitle}>Perhatian: Obat Terlewat!</Text>
                </View>
                <Text style={styles.criticalDesc}>
                  {m.frequency === "Bila perlu (PRN)"
                    ? <>Obat <Text style={{ fontWeight: "800" }}>{m.name}</Text> ({m.dosage}) ditandai terlewat.</>
                    : <>Obat <Text style={{ fontWeight: "800" }}>{m.name}</Text> ({m.dosage}) terjadwal pukul {formatMedicineReminderTimes(m)} belum diminum.</>}
                  {m.missedReason ? `\nAlasan pasien: "${m.missedReason}"` : ""}
                </Text>
              </View>
            ))
          ) : (
            <View style={styles.goodCard}>
              <View style={styles.goodIconWrap}>
                <Ionicons name="shield-checkmark" size={22} color={colors.primary} />
              </View>
              <View style={{ flex: 1, marginLeft: 12 }}>
                <Text style={styles.goodTitle}>Semua Terkendali</Text>
                <Text style={styles.goodDesc}>Tidak ada jadwal obat yang terlewat hari ini.</Text>
              </View>
            </View>
          )}

          {/* Ringkasan berdasarkan status jadwal pasien */}
          <View style={styles.analyticsCard}>
            <Text style={styles.analyticsTitle}>Jadwal pasien hari ini</Text>
            <Text style={styles.analyticsSub}>Status diambil dari akun pasien yang terhubung.</Text>
            <Text style={styles.analyticsTitle}>{taken.length} diminum · {missed.length} terlewat · {medicines.length} total</Text>
          </View>

          {/* Riwayat kepatuhan nyata */}
          <Text style={styles.sectionHeading}>Riwayat Kepatuhan Terbaru</Text>
          {adherenceHistory.length > 0 ? (
            adherenceHistory.map((record) => {
              const medicine = medicines.find((item) => item.id === record.medicineId);
              return (
                <View key={record.id} style={styles.historyCard}>
                  <View style={styles.historyIconBox}>
                    <Ionicons
                      name={record.status === "taken" ? "checkmark-circle" : record.status === "missed" ? "alert-circle" : "time"}
                      size={22}
                      color={record.status === "missed" ? colors.statusMissed : colors.primary}
                    />
                  </View>
                  <View style={{ flex: 1, marginLeft: 12 }}>
                    <Text style={styles.historyName}>{medicine?.name ?? "Obat"} · {record.status === "taken" ? "Diminum" : record.status === "missed" ? "Terlewat" : record.status === "snoozed" ? "Ditunda" : "Menunggu"}</Text>
                    <Text style={styles.historyDetails}>
                      {new Date(record.recordedAt).toLocaleString("id-ID", { dateStyle: "medium", timeStyle: "short" })}
                      {record.reason ? ` · ${record.reason}` : ""}
                    </Text>
                  </View>
                </View>
              );
            })
          ) : (
            <View style={styles.emptyTakenBox}>
              <Ionicons name="hourglass-outline" size={24} color={colors.textMuted} />
              <Text style={styles.emptyTakenText}>
                Belum ada riwayat kepatuhan yang tercatat.
              </Text>
            </View>
          )}
        </ScrollView>
      </View>
      <BottomNav />
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: colors.background,
  },
  content: {
    flex: 1,
    paddingHorizontal: 20,
  },
  headerRow: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    marginBottom: 16,
  },
  badgeText: {
    fontSize: 11,
    fontWeight: "800",
    color: colors.primary,
    letterSpacing: 0.6,
  },
  headerTitle: {
    fontSize: 22,
    fontWeight: "900",
    color: colors.textPrimary,
    marginTop: 2,
  },
  headerSubtitle: {
    fontSize: 12,
    color: colors.textSecondary,
    marginTop: 2,
  },
  avatarFamily: {
    width: 48,
    height: 48,
    borderRadius: 24,
    backgroundColor: colors.primaryLight,
    alignItems: "center",
    justifyContent: "center",
    borderWidth: 2,
    borderColor: colors.borderTeal,
    ...shadows.subtle,
  },
  criticalCard: {
    backgroundColor: colors.statusMissedBg,
    borderRadius: 20,
    padding: 16,
    borderWidth: 1,
    borderColor: colors.statusMissedBorder,
    marginBottom: 14,
  },
  criticalTitle: {
    fontSize: 15,
    fontWeight: "800",
    color: colors.statusMissed,
  },
  criticalDesc: {
    fontSize: 13,
    color: "#7F1D1D",
    marginTop: 6,
    lineHeight: 18,
  },
  callPatientBtn: {
    backgroundColor: colors.statusMissed,
    borderRadius: 14,
    paddingVertical: 12,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: 8,
    marginTop: 12,
    ...shadows.subtle,
  },
  callPatientBtnText: {
    color: "#FFF",
    fontSize: 14,
    fontWeight: "800",
  },
  goodCard: {
    flexDirection: "row",
    alignItems: "center",
    backgroundColor: colors.primaryLightest,
    borderRadius: 18,
    padding: 16,
    borderWidth: 1,
    borderColor: colors.borderTeal,
    marginBottom: 14,
  },
  goodIconWrap: {
    width: 40,
    height: 40,
    borderRadius: 20,
    backgroundColor: colors.primaryLight,
    alignItems: "center",
    justifyContent: "center",
  },
  goodTitle: {
    fontSize: 15,
    fontWeight: "800",
    color: colors.primaryDark,
  },
  goodDesc: {
    fontSize: 12,
    color: colors.primaryDeep,
    marginTop: 2,
  },
  analyticsCard: {
    backgroundColor: colors.cardBackground,
    borderRadius: 22,
    padding: 18,
    borderWidth: 1,
    borderColor: colors.border,
    marginBottom: 18,
    ...shadows.subtle,
  },
  analyticsTitle: {
    fontSize: 14,
    fontWeight: "800",
    color: colors.textPrimary,
  },
  analyticsSub: {
    fontSize: 11,
    color: colors.textSecondary,
    marginTop: 2,
  },
  scorePill: {
    backgroundColor: colors.primaryLight,
    paddingHorizontal: 12,
    paddingVertical: 4,
    borderRadius: 12,
    borderWidth: 1,
    borderColor: colors.borderTeal,
  },
  analyticsScore: {
    fontSize: 18,
    fontWeight: "900",
    color: colors.primaryDark,
  },
  chartRow: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "flex-end",
    height: 120,
    marginTop: 18,
    paddingBottom: 4,
  },
  barCol: {
    flex: 1,
    alignItems: "center",
    height: "100%",
    justifyContent: "flex-end",
  },
  barPercentText: {
    fontSize: 9,
    fontWeight: "700",
    color: colors.textMuted,
    marginBottom: 3,
  },
  barTrack: {
    width: 22,
    height: 80,
    backgroundColor: "#F1F5F9",
    borderRadius: 8,
    justifyContent: "flex-end",
    overflow: "hidden",
  },
  barFill: {
    width: "100%",
    borderRadius: 8,
  },
  barDayText: {
    fontSize: 11,
    fontWeight: "700",
    color: colors.textSecondary,
    marginTop: 8,
  },
  exportBtn: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: 6,
    backgroundColor: colors.primaryLightest,
    borderRadius: 14,
    paddingVertical: 12,
    marginTop: 16,
    borderWidth: 1,
    borderColor: colors.borderTeal,
  },
  exportBtnText: {
    fontSize: 13,
    fontWeight: "800",
    color: colors.primaryDark,
  },
  sectionHeading: {
    fontSize: 15,
    fontWeight: "800",
    color: colors.textPrimary,
    marginBottom: 10,
  },
  historyCard: {
    flexDirection: "row",
    alignItems: "center",
    backgroundColor: colors.cardBackground,
    borderRadius: 16,
    padding: 14,
    borderWidth: 1,
    borderColor: colors.border,
    marginBottom: 8,
    ...shadows.subtle,
  },
  historyIconBox: {
    width: 38,
    height: 38,
    borderRadius: 12,
    backgroundColor: colors.primaryLight,
    alignItems: "center",
    justifyContent: "center",
  },
  historyName: {
    fontSize: 14,
    fontWeight: "800",
    color: colors.textPrimary,
  },
  historyDetails: {
    fontSize: 11,
    color: colors.textSecondary,
    marginTop: 2,
  },
  verifiedBadge: {
    backgroundColor: colors.primaryLightest,
    paddingHorizontal: 8,
    paddingVertical: 3,
    borderRadius: 8,
    borderWidth: 1,
    borderColor: colors.borderTeal,
  },
  verifiedText: {
    fontSize: 10,
    fontWeight: "800",
    color: colors.primaryDark,
  },
  emptyTakenBox: {
    alignItems: "center",
    justifyContent: "center",
    backgroundColor: colors.cardBackground,
    borderRadius: 16,
    padding: 20,
    borderWidth: 1,
    borderColor: colors.border,
    gap: 6,
  },
  emptyTakenText: {
    fontSize: 12,
    color: colors.textSecondary,
    fontStyle: "italic",
    textAlign: "center",
  },
});
