import { Request, Response } from "express";
import Medication from "../models/Medication";
import MedicationLog from "../models/MedicationLog";
import Patient from "../models/Patient";
import { notificationService } from "../services/notification.service";
import mongoose from "mongoose";
import cloudinary from "../config/cloudinary";
import multer from "multer";

// ── Multer for photo uploads ──────────────────────────────────
export const upload = multer({ storage: multer.memoryStorage() });

// ── Create medication (nurse) ─────────────────────────────────
export async function createMedication(req: Request, res: Response) {
  try {
    const { patientId, name, dose, schedule } = req.body;

    if (!patientId || !mongoose.Types.ObjectId.isValid(patientId)) {
      return res.status(400).json({ message: "A valid patientId is required" });
    }
    if (!name || !dose) {
      return res
        .status(400)
        .json({ message: "Medicine name and dose are required" });
    }
    if (!Array.isArray(schedule) || schedule.length === 0) {
      return res
        .status(400)
        .json({ message: "At least one schedule time is required" });
    }

    const medication = await Medication.create(req.body);
    res.status(201).json({ medication });
  } catch (err: any) {
    console.error("createMedication error:", err);
    res
      .status(400)
      .json({ message: err.message || "Failed to create medication" });
  }
}

// ── Get all active medications for a patient ──────────────────
export async function getPatientMedications(req: Request, res: Response) {
  const medications = await Medication.find({
    patientId: req.params.patientId,
    active: true,
  }).sort({ "schedule.time": 1 });
  res.json({ medications });
}

// ── Mark a single dose as taken ───────────────────────────────
export async function markAsTaken(req: Request, res: Response) {
  const medicationId = Array.isArray(req.params.medicationId)
    ? req.params.medicationId[0]
    : req.params.medicationId;
  const { scheduledTime } = req.body;

  if (!medicationId)
    return res.status(400).json({ message: "Medication id is required" });

  const medication = await Medication.findById(medicationId);
  if (!medication)
    return res.status(404).json({ message: "Medication not found" });

  const now = new Date();
  const [h, m] = scheduledTime.split(":").map(Number);
  const scheduled = new Date();
  scheduled.setHours(h, m, 0, 0);

  const diffMins = (now.getTime() - scheduled.getTime()) / 60000;
  const status: "taken" | "late" = diffMins <= 30 ? "taken" : "late";

  // Update the schedule slot in the medication doc
  const slotIdx = medication.schedule.findIndex(
    (s) => s.time === scheduledTime,
  );
  if (slotIdx !== -1) {
    medication.schedule[slotIdx].taken = true;
    medication.schedule[slotIdx].takenAt = now;
    await medication.save();
  }

  // Write to log
  const log = await MedicationLog.create({
    medicationId,
    patientId: medication.patientId,
    scheduledTime,
    takenAt: now,
    status,
    date: new Date(),
  });

  res.json({ log });
}

// ── Get medication history (last N days) ──────────────────────
export async function getMedicationHistory(req: Request, res: Response) {
  const { patientId } = req.params;
  const days = parseInt(req.query.days as string) || 7;
  const since = new Date();
  since.setDate(since.getDate() - days);

  const logs = await MedicationLog.find({ patientId, date: { $gte: since } })
    .populate("medicationId", "name dose unit")
    .sort({ date: -1 });

  res.json({ logs });
}

// ── Upload medicine photo ─────────────────────────────────────
export async function uploadMedicinePhoto(req: Request, res: Response) {
  if (!req.file) return res.status(400).json({ message: "No photo uploaded" });

  const result = await new Promise<any>((resolve, reject) => {
    cloudinary.uploader
      .upload_stream(
        { folder: "nursecare/medications", resource_type: "image" },
        (err, result) => (err ? reject(err) : resolve(result)),
      )
      .end(req.file!.buffer);
  });

  await Medication.findByIdAndUpdate(req.params.medicationId, {
    photoUrl: result.secure_url,
  });
  res.json({ photoUrl: result.secure_url });
}

// ── Check for missed doses and notify (called by a cron job or on login) ──
export async function checkMissedDoses(req: Request, res: Response) {
  const now = new Date();
  const currentHHMM = `${String(now.getHours()).padStart(2, "0")}:${String(now.getMinutes()).padStart(2, "0")}`;
  const thirtyMinsAgo = new Date(now.getTime() - 30 * 60 * 1000);
  const thirtyMinsAgoHHMM = `${String(thirtyMinsAgo.getHours()).padStart(2, "0")}:${String(thirtyMinsAgo.getMinutes()).padStart(2, "0")}`;

  const activeMeds = await Medication.find({ active: true });
  let notified = 0;

  for (const med of activeMeds) {
    for (const slot of med.schedule) {
      if (slot.taken) continue;
      // Slot was due between 30 and 60 mins ago — missed window
      if (slot.time >= thirtyMinsAgoHHMM && slot.time < currentHHMM) {
        // Check if already logged as missed today
        const today = new Date();
        today.setHours(0, 0, 0, 0);
        const existingLog = await MedicationLog.findOne({
          medicationId: med._id,
          scheduledTime: slot.time,
          date: { $gte: today },
        });
        if (existingLog) continue;

        // Log as missed
        await MedicationLog.create({
          medicationId: med._id,
          patientId: med.patientId,
          scheduledTime: slot.time,
          status: "missed",
          date: new Date(),
        });

        // Get patient to find family + nurse
        const patient = await Patient.findById(med.patientId);
        if (patient) {
          const familyIds = patient.linkedFamilyIds.map((id) => id.toString());
          await notificationService.sendMissedMedicationAlert(
            familyIds,
            patient.nurseId.toString(),
            patient.name,
            med.name,
          );
          notified++;
        }
      }
    }
  }

  res.json({ checked: activeMeds.length, missedNotified: notified });
}
