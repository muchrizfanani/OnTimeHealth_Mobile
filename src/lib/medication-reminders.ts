import { Platform } from "react-native";
import {
  AndroidImportance,
  IosAuthorizationStatus,
  SchedulableTriggerInputTypes,
} from "expo-notifications";
import type { NotificationPermissionsStatus } from "expo-notifications";
import * as Notifications from "expo-notifications";
import { Medicine } from "../types/medicine";
import { getMedicineReminderTimes } from "../utils/medicineLogic";

export type MedicationReminderResult =
  | "scheduled"
  | "permission-denied"
  | "unsupported"
  | "as-needed";

const ANDROID_CHANNEL_ID = "medication-reminders";

function hasNotificationPermission(
  permissions: NotificationPermissionsStatus,
): boolean {
  if (permissions.granted) return true;
  if (Platform.OS !== "ios" || !permissions.ios) return false;

  return [
    IosAuthorizationStatus.AUTHORIZED,
    IosAuthorizationStatus.PROVISIONAL,
    IosAuthorizationStatus.EPHEMERAL,
  ].includes(permissions.ios.status);
}

async function ensureNotificationPermission(): Promise<boolean> {
  let permissions = await Notifications.getPermissionsAsync();
  if (!hasNotificationPermission(permissions)) {
    permissions = await Notifications.requestPermissionsAsync({
      ios: { allowAlert: true, allowSound: true },
    });
  }
  return hasNotificationPermission(permissions);
}

export async function cancelMedicationReminders(medicineId: string): Promise<void> {
  if (Platform.OS === "web") return;

  const scheduled = await Notifications.getAllScheduledNotificationsAsync();
  const matching = scheduled.filter(
    (notification) => notification.content.data?.medicineId === medicineId,
  );
  await Promise.all(
    matching.map((notification) =>
      Notifications.cancelScheduledNotificationAsync(notification.identifier),
    ),
  );
}

export async function scheduleMedicationReminders(
  medicine: Medicine,
): Promise<MedicationReminderResult> {
  if (medicine.frequency === "Bila perlu (PRN)") return "as-needed";
  if (Platform.OS === "web") return "unsupported";

  const times = getMedicineReminderTimes(medicine);
  if (times.length === 0) return "as-needed";

  const parsedTimes = times.map((time) => {
    const match = /^([01]\d|2[0-3]):([0-5]\d)$/.exec(time);
    if (!match) {
      throw new Error(`Waktu pengingat tidak valid: ${time}`);
    }
    return { hour: Number(match[1]), minute: Number(match[2]) };
  });

  if (Platform.OS === "android") {
    await Notifications.setNotificationChannelAsync(ANDROID_CHANNEL_ID, {
      name: "Pengingat obat",
      importance: AndroidImportance.HIGH,
      vibrationPattern: [0, 250, 250, 250],
      sound: "default",
    });
  }

  if (!(await ensureNotificationPermission())) return "permission-denied";

  await cancelMedicationReminders(medicine.id);
  const scheduledIds: string[] = [];

  try {
    for (const { hour, minute } of parsedTimes) {
      const identifier = await Notifications.scheduleNotificationAsync({
        content: {
          title: `Waktunya minum obat: ${medicine.name}`,
          body: `${medicine.dosage} • ${medicine.form}. ${medicine.note ?? "Ikuti petunjuk dokter."}`,
          data: { medicineId: medicine.id },
          sound: "default",
        },
        trigger: {
          type: SchedulableTriggerInputTypes.DAILY,
          hour,
          minute,
          delivery: "bestEffort",
          ...(Platform.OS === "android" ? { channelId: ANDROID_CHANNEL_ID } : {}),
        },
      });
      scheduledIds.push(identifier);
    }
  } catch (error) {
    await Promise.all(
      scheduledIds.map((identifier) =>
        Notifications.cancelScheduledNotificationAsync(identifier),
      ),
    );
    throw error;
  }

  return "scheduled";
}
