import { Router } from "express";
import {
  createMedication,
  getPatientMedications,
  markAsTaken,
  getMedicationHistory,
  uploadMedicinePhoto,
  checkMissedDoses,
  upload,
} from "../controllers/medication.controller";
import { protect, authorize } from "../middleware/auth";

const router = Router();
router.use(protect);

// Nurse
router.post("/", authorize("nurse"), createMedication);

// Patient / shared
router.get("/patient/:patientId", getPatientMedications);
router.post("/:medicationId/taken", markAsTaken);
router.get("/patient/:patientId/history", getMedicationHistory);

// Photo upload (nurse)
router.post(
  "/:medicationId/photo",
  authorize("nurse"),
  upload.single("photo"),
  uploadMedicinePhoto
);

// Missed dose check — called by cron or system
router.post("/check-missed", checkMissedDoses);

export default router;
