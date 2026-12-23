import { Medicine } from '../types/medicine';

export const getMedicineReminderTimes = (medicine: Medicine): string[] => {
  if (medicine.reminderTimes?.length) return medicine.reminderTimes;
  if (medicine.frequency === 'Bila perlu (PRN)') return [];
  return medicine.time ? [medicine.time] : [];
};

export const formatMedicineReminderTimes = (medicine: Medicine): string => {
  const times = getMedicineReminderTimes(medicine);
  return times.length ? times.join(' · ') : 'Sesuai kebutuhan';
};

/**
 * Menghitung persentase kepatuhan minum obat (jumlah obat 'taken' / total obat * 100)
 */
export const hitungKepatuhan = (medicines: Medicine[]): number => {
  if (medicines.length === 0) return 0;
  const takenCount = medicines.filter((m) => m.status === 'taken').length;
  return (takenCount / medicines.length) * 100;
};
