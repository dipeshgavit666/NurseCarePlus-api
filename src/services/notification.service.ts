import { Expo, ExpoPushMessage } from "expo-server-sdk";
import User from "../models/User";

const expo = new Expo();

async function getPushTokens(userIds: string[]): Promise<string[]> {
  if (!userIds.length) return [];
  const users = await User.find({
    _id: { $in: userIds },
    pushToken: { $exists: true, $ne: null },
  });
  return users.map((u) => u.pushToken!).filter((t) => Expo.isExpoPushToken(t));
}

async function sendExpoPush(
  tokens: string[],
  title: string,
  body: string,
  data: Record<string, unknown> = {},
  channelId = "default",
): Promise<void> {
  if (!tokens.length) return;

  const messages: ExpoPushMessage[] = tokens.map((to) => ({
    to,
    title,
    body,
    data,
    sound: "default" as const,
    channelId,
  }));

  const chunks = expo.chunkPushNotifications(messages);
  for (const chunk of chunks) {
    try {
      const receipts = await expo.sendPushNotificationsAsync(chunk);
      for (const receipt of receipts) {
        if (receipt.status === "error") {
          console.error("Push error:", receipt.message, receipt.details);
        }
      }
    } catch (err) {
      console.error("Expo push chunk error:", err);
    }
  }
}

export const notificationService = {
  async sendMedicationReminder(
    patientUserId: string,
    medName: string,
    dose: string,
    unit: string,
  ) {
    const tokens = await getPushTokens([patientUserId]);
    await sendExpoPush(
      tokens,
      "Time for your medicine 💊",
      `Take ${medName} ${dose}${unit}`,
      { type: "medication" },
      "medications",
    );
  },

  async sendMissedMedicationAlert(
    familyIds: string[],
    nurseId: string,
    patientName: string,
    medName: string,
  ) {
    const tokens = await getPushTokens([...familyIds, nurseId]);
    await sendExpoPush(
      tokens,
      "Missed medication ⚠️",
      `${patientName} has not taken ${medName}. Please follow up.`,
      { type: "medication_missed" },
      "medications_missed",
    );
  },

  async sendSOSAlert(
    patientId: string,
    familyIds: string[],
    nurseId: string,
    location: { latitude: number; longitude: number } | null,
  ) {
    const tokens = await getPushTokens([...familyIds, nurseId]);
    const locationText = location
      ? ` Location: https://maps.google.com/?q=${location.latitude},${location.longitude}`
      : "";
    await sendExpoPush(
      tokens,
      "🚨 Emergency SOS",
      `Patient has triggered an emergency alert!${locationText}`,
      { type: "sos", patientId, location },
      "sos",
    );
  },

  async sendHealthAlert(patientId: string, alerts: string[]) {
    // Fetch nurse + family for this patient
    const Patient = (await import("../models/Patient")).default;
    const patient = await Patient.findById(patientId);
    if (!patient) return;

    const tokens = await getPushTokens([
      patient.nurseId.toString(),
      ...patient.linkedFamilyIds.map((id) => id.toString()),
    ]);

    await sendExpoPush(
      tokens,
      "Health reading alert 🩺",
      `${patient.name}: ${alerts[0]}${alerts.length > 1 ? ` (+${alerts.length - 1} more)` : ""}`,
      { type: "health_alert", patientId, alerts },
      "default",
    );
  },

  async sendAppointmentReminder(
    userIds: string[],
    title: string,
    dateLabel: string,
  ) {
    const tokens = await getPushTokens(userIds);
    await sendExpoPush(
      tokens,
      "Upcoming appointment 📅",
      `${title} — ${dateLabel}`,
      { type: "appointment" },
      "appointments",
    );
  },

  async savePushToken(userId: string, token: string) {
    await User.findByIdAndUpdate(userId, { pushToken: token });
  },
};
