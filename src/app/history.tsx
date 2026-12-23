import { Ionicons } from "@expo/vector-icons";
import React, { useEffect, useState } from "react";
import {
  Alert,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  View,
} from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import BottomNav from "../components/BottomNav";
import { useApp } from "../context/AppContext";
import { useAuth } from "../context/AuthContext";
import { supabase } from "../lib/supabase";
import { colors, shadows } from "../styles/theme";

interface HistoryLogItem {
  id: string;
  medName: string;
  dosage: string;
  form: string;
  recordedAt: string;
  status: "taken" | "missed" | "snoozed";
  reason?: string;
  note?: string;
}

interface HistoryRow {
  id: string;
  status: "taken" | "pending" | "missed" | "snoozed";
  reason: string | null;
  recorded_at: string;
  medicines: {
    name: string;
    dosage: string;
    form: string;
    note: string | null;
  }[];
}

function getLocalDateKey(date: Date) {
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, "0");
  const day = String(date.getDate()).padStart(2, "0");
  return `${year}-${month}-${day}`;
}

export default function HistoryScreen() {
  const insets = useSafeAreaInsets();
  const { isSeniorMode } = useApp();
  const { user } = useAuth();

  const [filterType, setFilterType] = useState<"all" | "taken" | "missed" | "snoozed">("all");
  const [historyResult, setHistoryResult] = useState<{
    userId: string;
    logs: HistoryLogItem[];
    error: string | null;
  } | null>(null);
  const isLoadingHistory = !!user && historyResult?.userId !== user.id;
  const allLogs =
    user && historyResult?.userId === user.id ? historyResult.logs : [];
  const historyError =
    user && historyResult?.userId === user.id ? historyResult.error : null;

  useEffect(() => {
    if (!user) {
      return;
    }

    let active = true;
    void (async () => {
      try {
        const { data, error } = await supabase
          .from("adherence_history")
          .select("id,status,reason,recorded_at,medicines(name,dosage,form,note)")
          .eq("user_id", user.id)
          .order("recorded_at", { ascending: false })
          .limit(100);
        if (!active) return;
        if (error) {
          setHistoryResult({ userId: user.id, logs: [], error: error.message });
          return;
        }

        const rows = (data ?? []) as HistoryRow[];
        const logs = rows.flatMap((row) => {
            const medicine = row.medicines[0];
            if (row.status === "pending" || !medicine) return [];
            return [{
              id: row.id,
              medName: medicine.name,
              dosage: medicine.dosage,
              form: medicine.form,
              recordedAt: row.recorded_at,
              status: row.status,
              reason: row.reason ?? undefined,
              note: medicine.note ?? undefined,
            }];
          });
        setHistoryResult({ userId: user.id, logs, error: null });
      } catch (error: unknown) {
        if (!active) return;
        setHistoryResult({
          userId: user.id,
          logs: [],
          error:
            error instanceof Error ? error.message : "Gagal memuat riwayat.",
        });
      }
    })();

    return () => {
      active = false;
    };
  }, [user]);

  const now = new Date();
  const weeklyStats = Array.from({ length: 7 }, (_, index) => {
    const date = new Date(
      now.getFullYear(),
      now.getMonth(),
      now.getDate() - (6 - index),
    );
    const dayLogs = allLogs.filter(
      (log) => getLocalDateKey(new Date(log.recordedAt)) === getLocalDateKey(date),
    );
    const taken = dayLogs.filter((log) => log.status === "taken").length;
    return {
      day: date.toLocaleDateString("id-ID", { weekday: "short" }),
      percent:
        dayLogs.length > 0 ? Math.round((taken / dayLogs.length) * 100) : null,
    };
  });
  const daysWithLogs = weeklyStats.filter((item) => item.percent !== null);
  const averageAdherence =
    daysWithLogs.length > 0
      ? Math.round(
          daysWithLogs.reduce((sum, item) => sum + (item.percent ?? 0), 0) /
            daysWithLogs.length,
        )
      : null;
  const takenCount = allLogs.filter((log) => log.status === "taken").length;
  const missedCount = allLogs.filter((log) => log.status === "missed").length;
  const snoozedCount = allLogs.filter((log) => log.status === "snoozed").length;

  const filteredLogs = allLogs.filter((log) => {
    if (filterType === "all") return true;
    return log.status === filterType;
  });

  const getBarColor = (p: number) => {
    if (p >= 85) return colors.primary;
    if (p >= 70) return colors.statusSnoozed;
    return colors.statusMissed;
  };

  const handleExportPDF = () => {
    Alert.alert(
      "Simulasi ekspor PDF",
      "Fitur ini hanya demonstrasi. File PDF belum dibuat atau disimpan.",
      [{ text: "Tutup" }]
    );
  };

  return (
    <View style={styles.container}>
      <View style={[styles.content, { paddingTop: insets.top + 10 }]}>
        <ScrollView
          style={{ flex: 1 }}
          contentContainerStyle={{ paddingBottom: 24 }}
          showsVerticalScrollIndicator={false}
        >
          {/* Header */}
          <View style={styles.header}>
            <View>
              <Text style={styles.badgeText}>AUDIT & STATISTIK</Text>
              <Text style={[styles.title, isSeniorMode && { fontSize: 26 }]}>
                Riwayat & Kepatuhan
              </Text>
              <Text style={styles.subtitle}>
                Riwayat yang tercatat pada akun ini (maksimal 100 data terbaru)
              </Text>
            </View>
            <Pressable style={styles.exportBtn} onPress={handleExportPDF}>
              <Ionicons name="document-text-outline" size={20} color={colors.primary} />
            </Pressable>
          </View>

          {/* Adherence Score Card */}
          <View style={styles.scoreCard}>
            <View style={styles.scoreRow}>
              <View>
                <View style={styles.streakBadge}>
                  <Text style={styles.streakText}>RINGKASAN LOG TERSIMPAN</Text>
                </View>
                <Text style={styles.scoreTitle}>Kepatuhan 7 Hari Terakhir</Text>
                <Text style={styles.scoreDesc}>
                  {averageAdherence === null
                    ? "Belum ada log untuk dihitung"
                    : "Rata-rata dari hari yang memiliki log"}
                </Text>
              </View>
              <View style={styles.scoreCircle}>
                <Text style={styles.scoreNumber}>
                  {averageAdherence === null ? "—" : `${averageAdherence}%`}
                </Text>
              </View>
            </View>

            {/* Metrics pills */}
            <View style={styles.metricsBox}>
              <View style={styles.metricCol}>
                <Text style={styles.metricVal}>{takenCount}</Text>
                <Text style={styles.metricLbl}>Dosis Diminum</Text>
              </View>
              <View style={styles.metricDivider} />
              <View style={styles.metricCol}>
                <Text style={[styles.metricVal, { color: colors.statusMissed }]}>{missedCount}</Text>
                <Text style={styles.metricLbl}>Terlewat</Text>
              </View>
              <View style={styles.metricDivider} />
              <View style={styles.metricCol}>
                <Text style={[styles.metricVal, { color: colors.statusSnoozed }]}>{snoozedCount}</Text>
                <Text style={styles.metricLbl}>Ditunda</Text>
              </View>
            </View>
          </View>

          {/* 7-Day Compliance Chart */}
          <View style={styles.chartCard}>
            <View style={{ flexDirection: "row", justifyContent: "space-between", alignItems: "center" }}>
              <Text style={styles.chartTitle}>Grafik Kepatuhan 7 Hari Terakhir</Text>
              <Text style={styles.chartSub}>
                Rata-rata: {averageAdherence === null ? "—" : `${averageAdherence}%`}
              </Text>
            </View>

            <View style={styles.chartArea}>
              {weeklyStats.map((item, index) => (
                <View key={index} style={styles.chartCol}>
                  <Text style={styles.barPercent}>
                    {item.percent === null ? "—" : `${item.percent}%`}
                  </Text>
                  <View style={styles.barTrack}>
                    <View
                      style={[
                        styles.barFill,
                        {
                          height: `${item.percent ?? 0}%`,
                          backgroundColor:
                            item.percent === null
                              ? colors.border
                              : getBarColor(item.percent),
                        },
                      ]}
                    />
                  </View>
                  <Text style={styles.barDayText}>{item.day}</Text>
                </View>
              ))}
            </View>

            {/* Legend */}
            <View style={styles.legendRow}>
              <View style={styles.legendItem}>
                <View style={[styles.legendDot, { backgroundColor: colors.primary }]} />
                <Text style={styles.legendText}>Tinggi (≥ 85%)</Text>
              </View>
              <View style={styles.legendItem}>
                <View style={[styles.legendDot, { backgroundColor: colors.statusSnoozed }]} />
                <Text style={styles.legendText}>Sedang (70-84%)</Text>
              </View>
              <View style={styles.legendItem}>
                <View style={[styles.legendDot, { backgroundColor: colors.statusMissed }]} />
                <Text style={styles.legendText}>Rendah (&lt; 70%)</Text>
              </View>
            </View>
          </View>

          {/* CTA Export PDF */}
          <Pressable style={styles.exportBanner} onPress={handleExportPDF}>
            <View style={styles.exportIconBox}>
              <Ionicons name="download" size={20} color="#FFF" />
            </View>
            <View style={{ flex: 1, marginLeft: 12 }}>
              <Text style={styles.exportBannerTitle}>Ekspor Laporan ke Dokter</Text>
              <Text style={styles.exportBannerDesc}>Simulasi antarmuka; file PDF belum dibuat.</Text>
            </View>
            <Ionicons name="chevron-forward" size={18} color={colors.primary} />
          </Pressable>

          {/* Filter Pills Log */}
          <View style={styles.filterSection}>
            <Text style={styles.sectionTitle}>Log Histori Minum Obat</Text>
            <View style={styles.filterRow}>
              <Pressable
                style={[styles.filterBtn, filterType === "all" && styles.filterBtnActive]}
                onPress={() => setFilterType("all")}
              >
                <Text style={[styles.filterBtnText, filterType === "all" && styles.filterBtnTextActive]}>
                  Semua ({allLogs.length})
                </Text>
              </Pressable>
              <Pressable
                style={[styles.filterBtn, filterType === "taken" && styles.filterBtnActive]}
                onPress={() => setFilterType("taken")}
              >
                <Text style={[styles.filterBtnText, filterType === "taken" && styles.filterBtnTextActive]}>
                  Diminum
                </Text>
              </Pressable>
              <Pressable
                style={[styles.filterBtn, filterType === "missed" && styles.filterBtnActive]}
                onPress={() => setFilterType("missed")}
              >
                <Text style={[styles.filterBtnText, filterType === "missed" && styles.filterBtnTextActive]}>
                  Terlewat
                </Text>
              </Pressable>
              <Pressable
                style={[styles.filterBtn, filterType === "snoozed" && styles.filterBtnActive]}
                onPress={() => setFilterType("snoozed")}
              >
                <Text style={[styles.filterBtnText, filterType === "snoozed" && styles.filterBtnTextActive]}>
                  Ditunda
                </Text>
              </Pressable>
            </View>
          </View>

          {/* Log List */}
          {isLoadingHistory ? (
            <Text style={styles.emptyHistoryText}>Memuat riwayat...</Text>
          ) : historyError ? (
            <Text style={styles.emptyHistoryText}>
              Riwayat gagal dimuat: {historyError}
            </Text>
          ) : filteredLogs.length === 0 ? (
            <Text style={styles.emptyHistoryText}>
              {allLogs.length === 0
                ? "Belum ada riwayat yang tersimpan di akun ini."
                : "Tidak ada riwayat untuk filter ini."}
            </Text>
          ) : null}
          <View style={{ gap: 10, marginTop: 10 }}>
            {filteredLogs.map((log) => {
              const isTaken = log.status === "taken";
              const isMissed = log.status === "missed";
              const isSnoozed = log.status === "snoozed";

              return (
                <View key={log.id} style={styles.logCard}>
                  <View style={styles.logHeader}>
                    <View
                      style={[
                        styles.logIcon,
                        isTaken && { backgroundColor: colors.statusTakenBg },
                        isMissed && { backgroundColor: colors.statusMissedBg },
                        isSnoozed && { backgroundColor: colors.statusSnoozedBg },
                      ]}
                    >
                      <Ionicons
                        name={
                          isTaken
                            ? "checkmark-circle"
                            : isMissed
                            ? "close-circle"
                            : "time"
                        }
                        size={22}
                        color={
                          isTaken
                            ? colors.statusTaken
                            : isMissed
                            ? colors.statusMissed
                            : colors.statusSnoozed
                        }
                      />
                    </View>

                    <View style={{ flex: 1, marginLeft: 12 }}>
                      <Text style={[styles.logMedName, isSeniorMode && { fontSize: 18 }]}>
                        {log.medName}
                      </Text>
                      <Text style={styles.logSub}>
                        {log.dosage} • {log.form} • {log.note || "Sesuai resep"}
                      </Text>
                    </View>

                    <View style={{ alignItems: "flex-end" }}>
                      <Text style={styles.logTime}>
                        {new Date(log.recordedAt).toLocaleTimeString("id-ID", {
                          hour: "2-digit",
                          minute: "2-digit",
                        })}
                      </Text>
                      <Text style={styles.logDate}>
                        {new Date(log.recordedAt).toLocaleDateString("id-ID", {
                          day: "numeric",
                          month: "short",
                        })}
                      </Text>
                    </View>
                  </View>

                  {/* Status label & reason */}
                  <View style={styles.logFooter}>
                    <View
                      style={[
                        styles.logStatusBadge,
                        isTaken && { backgroundColor: colors.statusTakenBg },
                        isMissed && { backgroundColor: colors.statusMissedBg },
                        isSnoozed && { backgroundColor: colors.statusSnoozedBg },
                      ]}
                    >
                      <Text
                        style={[
                          styles.logStatusText,
                          isTaken && { color: colors.statusTaken },
                          isMissed && { color: colors.statusMissed },
                          isSnoozed && { color: colors.statusSnoozed },
                        ]}
                      >
                        {isTaken ? "Terkonfirmasi Diminum" : isMissed ? "Dosis Terlewat" : "Status Ditunda"}
                      </Text>
                    </View>

                    {log.reason && (
                      <Text style={styles.reasonText}>
                        Alasan: &quot;{log.reason}&quot;
                      </Text>
                    )}
                  </View>
                </View>
              );
            })}
          </View>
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
  header: {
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
  title: {
    fontSize: 22,
    fontWeight: "900",
    color: colors.textPrimary,
    marginTop: 2,
  },
  subtitle: {
    fontSize: 12,
    color: colors.textSecondary,
    marginTop: 2,
  },
  emptyHistoryText: {
    color: colors.textSecondary,
    textAlign: "center",
    paddingVertical: 18,
    paddingHorizontal: 12,
    fontSize: 13,
  },
  exportBtn: {
    width: 42,
    height: 42,
    borderRadius: 21,
    backgroundColor: colors.primaryLightest,
    alignItems: "center",
    justifyContent: "center",
    borderWidth: 1,
    borderColor: colors.borderTeal,
    ...shadows.subtle,
  },
  scoreCard: {
    backgroundColor: colors.primary,
    borderRadius: 22,
    padding: 20,
    marginBottom: 14,
    ...shadows.glow,
  },
  scoreRow: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
  },
  streakBadge: {
    backgroundColor: "rgba(255, 255, 255, 0.22)",
    paddingHorizontal: 8,
    paddingVertical: 4,
    borderRadius: 8,
    alignSelf: "flex-start",
    marginBottom: 6,
  },
  streakText: {
    color: "#FFF",
    fontSize: 10,
    fontWeight: "800",
    letterSpacing: 0.5,
  },
  scoreTitle: {
    fontSize: 18,
    fontWeight: "900",
    color: "#FFF",
  },
  scoreDesc: {
    fontSize: 12,
    color: colors.primaryLight,
    marginTop: 2,
  },
  scoreCircle: {
    width: 64,
    height: 64,
    borderRadius: 32,
    backgroundColor: "#FFF",
    alignItems: "center",
    justifyContent: "center",
    ...shadows.subtle,
  },
  scoreNumber: {
    fontSize: 20,
    fontWeight: "900",
    color: colors.primary,
  },
  metricsBox: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    backgroundColor: "rgba(0, 0, 0, 0.12)",
    borderRadius: 14,
    paddingVertical: 10,
    paddingHorizontal: 14,
    marginTop: 16,
  },
  metricCol: {
    flex: 1,
    alignItems: "center",
  },
  metricVal: {
    fontSize: 16,
    fontWeight: "900",
    color: "#FFF",
  },
  metricLbl: {
    fontSize: 11,
    color: colors.primaryLight,
    marginTop: 2,
  },
  metricDivider: {
    width: 1,
    height: 22,
    backgroundColor: "rgba(255, 255, 255, 0.2)",
  },
  chartCard: {
    backgroundColor: colors.cardBackground,
    borderRadius: 20,
    padding: 18,
    borderWidth: 1,
    borderColor: colors.border,
    marginBottom: 14,
    ...shadows.subtle,
  },
  chartTitle: {
    fontSize: 14,
    fontWeight: "800",
    color: colors.textPrimary,
  },
  chartSub: {
    fontSize: 12,
    fontWeight: "700",
    color: colors.primary,
  },
  chartArea: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "flex-end",
    height: 130,
    marginTop: 20,
    paddingBottom: 4,
  },
  chartCol: {
    flex: 1,
    alignItems: "center",
    height: "100%",
    justifyContent: "flex-end",
  },
  barPercent: {
    fontSize: 10,
    fontWeight: "700",
    color: colors.textMuted,
    marginBottom: 4,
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
  legendRow: {
    flexDirection: "row",
    justifyContent: "space-around",
    marginTop: 16,
    paddingTop: 12,
    borderTopWidth: 1,
    borderTopColor: "#F8FAFC",
  },
  legendItem: {
    flexDirection: "row",
    alignItems: "center",
    gap: 6,
  },
  legendDot: {
    width: 8,
    height: 8,
    borderRadius: 4,
  },
  legendText: {
    fontSize: 11,
    color: colors.textSecondary,
    fontWeight: "600",
  },
  exportBanner: {
    flexDirection: "row",
    alignItems: "center",
    backgroundColor: colors.cardBackground,
    borderRadius: 18,
    padding: 16,
    borderWidth: 1,
    borderColor: colors.border,
    marginBottom: 16,
    ...shadows.subtle,
  },
  exportIconBox: {
    width: 42,
    height: 42,
    borderRadius: 14,
    backgroundColor: colors.primary,
    alignItems: "center",
    justifyContent: "center",
  },
  exportBannerTitle: {
    fontSize: 14,
    fontWeight: "800",
    color: colors.textPrimary,
  },
  exportBannerDesc: {
    fontSize: 12,
    color: colors.textSecondary,
    marginTop: 2,
  },
  filterSection: {
    marginBottom: 10,
  },
  sectionTitle: {
    fontSize: 16,
    fontWeight: "800",
    color: colors.textPrimary,
    marginBottom: 10,
  },
  filterRow: {
    flexDirection: "row",
    gap: 8,
  },
  filterBtn: {
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: 12,
    backgroundColor: colors.cardBackground,
    borderWidth: 1,
    borderColor: colors.border,
  },
  filterBtnActive: {
    backgroundColor: colors.primary,
    borderColor: colors.primary,
  },
  filterBtnText: {
    fontSize: 11,
    fontWeight: "700",
    color: colors.textSecondary,
  },
  filterBtnTextActive: {
    color: "#FFF",
  },
  logCard: {
    backgroundColor: colors.cardBackground,
    borderRadius: 16,
    padding: 14,
    borderWidth: 1,
    borderColor: colors.border,
    ...shadows.subtle,
  },
  logHeader: {
    flexDirection: "row",
    alignItems: "center",
  },
  logIcon: {
    width: 40,
    height: 40,
    borderRadius: 12,
    alignItems: "center",
    justifyContent: "center",
  },
  logMedName: {
    fontSize: 15,
    fontWeight: "800",
    color: colors.textPrimary,
  },
  logSub: {
    fontSize: 12,
    color: colors.textSecondary,
    marginTop: 2,
  },
  logTime: {
    fontSize: 13,
    fontWeight: "800",
    color: colors.primary,
  },
  logDate: {
    fontSize: 11,
    color: colors.textMuted,
    marginTop: 2,
  },
  logFooter: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    marginTop: 10,
    paddingTop: 8,
    borderTopWidth: 1,
    borderTopColor: "#F8FAFC",
  },
  logStatusBadge: {
    paddingHorizontal: 8,
    paddingVertical: 3,
    borderRadius: 8,
  },
  logStatusText: {
    fontSize: 10,
    fontWeight: "800",
  },
  reasonText: {
    fontSize: 11,
    color: colors.statusMissed,
    fontStyle: "italic",
  },
});
