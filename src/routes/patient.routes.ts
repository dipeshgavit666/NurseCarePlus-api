import { Router } from "express";
import { createPatient, getPatients, getPatientById, linkFamily } from "../controllers/patient.controller";
import { protect, authorize } from "../middleware/auth";
import Patient from "../models/Patient";

const router = Router();
router.use(protect);

// Patient: get own profile
router.get("/me", async (req: any, res) => {
  const patient = await Patient.findOne({ userId: req.user._id });
  if (!patient) return res.status(404).json({ message: "Patient profile not found" });
  res.json({ patient });
});

// Family: get linked patient
router.get("/linked", async (req: any, res) => {
  const patient = await Patient.findOne({ linkedFamilyIds: req.user._id });
  if (!patient) return res.status(404).json({ message: "No linked patient found" });
  res.json({ patient });
});

// Nurse routes
router.post("/", authorize("nurse"), createPatient);
router.get("/", authorize("nurse"), getPatients);
router.get("/:id", getPatientById);

// Family links
router.post("/link-family", authorize("family"), linkFamily);

export default router;
