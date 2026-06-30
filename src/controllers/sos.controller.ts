import { Request, Response } from "express";
import SOSEvent from "../models/SOSEvent";
import Patient from "../models/Patient";
import { notificationService } from "../services/notification.service";

export async function triggerSOS(req: Request, res: Response) {
  const { patientId, location } = req.body;

  const patient = await Patient.findById(patientId);
  if (!patient) return res.status(404).json({ message: "Patient not found" });

  const event = await SOSEvent.create({
    patientId,
    location: location || null,
    triggeredAt: new Date(),
    resolved: false,
  });

  const familyIds = patient.linkedFamilyIds.map(id => id.toString());
  const nurseId   = patient.nurseId.toString();

  // Notify async — don't block
  notificationService
    .sendSOSAlert(patientId, familyIds, nurseId, location || null)
    .catch(console.error);

  event.contactsNotified = familyIds;
  await event.save();

  res.status(201).json({ event });
}

export async function getSOSHistory(req: Request, res: Response) {
  const events = await SOSEvent.find({ patientId: req.params.patientId })
    .sort({ triggeredAt: -1 })
    .limit(20);
  res.json({ events });
}

export async function resolveSOSEvent(req: Request, res: Response) {
  const event = await SOSEvent.findByIdAndUpdate(
    req.params.id,
    { resolved: true },
    { new: true }
  );
  if (!event) return res.status(404).json({ message: "SOS event not found" });
  res.json({ event });
}
