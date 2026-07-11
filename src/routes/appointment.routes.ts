import { Router } from "express";
import mongoose from "mongoose";
import { protect } from "../middleware/auth";

const router = Router();
router.use(protect);

router.get("/patient/:patientId/upcoming", async (req, res) => {
  try {
    const Appointment = (await import("../models/Appointment")).default;
    const appointments = await Appointment.find({
      patientId: req.params.patientId,
      dateTime: { $gte: new Date() },
      completed: false,
    })
      .sort({ dateTime: 1 })
      .limit(5);
    res.json({ appointments });
  } catch (err: any) {
    res
      .status(400)
      .json({ message: err.message || "Failed to load appointments" });
  }
});

router.get("/patient/:patientId", async (req, res) => {
  try {
    const Appointment = (await import("../models/Appointment")).default;
    const appointments = await Appointment.find({
      patientId: req.params.patientId,
    }).sort({ dateTime: 1 });
    res.json({ appointments });
  } catch (err: any) {
    res
      .status(400)
      .json({ message: err.message || "Failed to load appointments" });
  }
});

router.post("/", async (req, res) => {
  try {
    const { patientId, title, facilityName, address, dateTime, type } =
      req.body;
    if (!patientId || !mongoose.Types.ObjectId.isValid(patientId)) {
      return res.status(400).json({ message: "A valid patientId is required" });
    }
    if (!title || !facilityName || !address || !dateTime || !type) {
      return res
        .status(400)
        .json({
          message: "Type, title, facility, address and date/time are required",
        });
    }
    const Appointment = (await import("../models/Appointment")).default;
    const appt = await Appointment.create(req.body);
    res.status(201).json({ appointment: appt });
  } catch (err: any) {
    console.error("create appointment error:", err);
    res
      .status(400)
      .json({ message: err.message || "Failed to create appointment" });
  }
});

router.patch("/:id/complete", async (req, res) => {
  try {
    const Appointment = (await import("../models/Appointment")).default;
    const appt = await Appointment.findByIdAndUpdate(
      req.params.id,
      { completed: true },
      { new: true },
    );
    if (!appt)
      return res.status(404).json({ message: "Appointment not found" });
    res.json({ appointment: appt });
  } catch (err: any) {
    res
      .status(400)
      .json({ message: err.message || "Failed to update appointment" });
  }
});

export default router;
