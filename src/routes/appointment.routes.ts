import { Router, RequestHandler } from "express";
import { protect } from "../middleware/auth";

const router = Router();
router.use(protect);

// GET /appointments/patient/:patientId/upcoming
router.get("/patient/:patientId/upcoming", async (req, res) => {
  const Appointment = (await import("../models/Appointment")).default;
  const appointments = await Appointment.find({
    patientId: req.params.patientId,
    dateTime: { $gte: new Date() },
    completed: false,
  })
    .sort({ dateTime: 1 })
    .limit(5);
  res.json({ appointments });
});

// GET /appointments/patient/:patientId
router.get("/patient/:patientId", async (req, res) => {
  const Appointment = (await import("../models/Appointment")).default;
  const appointments = await Appointment.find({
    patientId: req.params.patientId,
  }).sort({ dateTime: 1 });
  res.json({ appointments });
});

// POST /appointments
router.post("/", async (req, res) => {
  const Appointment = (await import("../models/Appointment")).default;
  const appt = await Appointment.create(req.body);
  res.status(201).json({ appointment: appt });
});

// PATCH /appointments/:id/complete
router.patch("/:id/complete", async (req, res) => {
  const Appointment = (await import("../models/Appointment")).default;
  const appt = await Appointment.findByIdAndUpdate(
    req.params.id,
    { completed: true },
    { new: true },
  );
  res.json({ appointment: appt });
});

export default router;
