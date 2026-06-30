import { Request, Response } from "express";
import bcrypt from "bcryptjs";
import QRCode from "qrcode";
import User from "../models/User";
import Patient from "../models/Patient";
// import { AuthRequest } from "../middleware/auth";

function generateInviteCode(): string {
  return Math.random().toString(36).substring(2, 8).toUpperCase();
}

export async function createPatient(req: Request, res: Response) {
  const { name, age, diagnosis, diagnosisDetails, emergencyContacts } = req.body;

  if (!req.user) {
    return res.status(401).json({ message: "Unauthorized" });
  }
  const userId = req.user._id;
  // Create a user account for the patient
  const tempPassword = await bcrypt.hash(Math.random().toString(36), 10);
  const email = `patient_${Date.now()}@nursecare.internal`;
  const userDoc = await User.create({ name, email, password: tempPassword, role: "patient" });

  const inviteCode = generateInviteCode();
  const patient = await Patient.create({
    userId: userDoc._id,
    name, age, diagnosis, diagnosisDetails,
    nurseId: req.user._id,
    inviteCode,
    emergencyContacts: emergencyContacts || [],
  });

  // Generate QR code
  const qrPayload = JSON.stringify({ patientId: patient._id, code: inviteCode });
  const qrCode = await QRCode.toDataURL(qrPayload);
  patient.qrCode = qrCode;
  await patient.save();

  res.status(201).json({ patient, qrCode });
}

export async function getPatients(req: Request, res: Response) {
  if (!req.user) {
    return res.status(401).json({ message: "Unauthorized" });
  }

  const patients = await Patient.find({ nurseId: req.user._id }).sort({ createdAt: -1 });
  res.json({ patients });
}

export async function getPatientById(req: Request, res: Response) {
  const patient = await Patient.findById(req.params.id);
  if (!patient) return res.status(404).json({ message: "Patient not found" });
  res.json({ patient });
}

export async function linkFamily(req: Request, res: Response) {
  const { inviteCode } = req.body;
  const patient = await Patient.findOne({ inviteCode });
  if (!patient) return res.status(404).json({ message: "Invalid invite code" });

  if (!req.user) {
    return res.status(401).json({ message: "Unauthorized" });
  }

  if (!patient.linkedFamilyIds.includes(req.user._id)) {
    patient.linkedFamilyIds.push(req.user._id);
    await patient.save();
  }
  res.json({ patient });
}
