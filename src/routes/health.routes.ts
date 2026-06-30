import { Router } from "express";
import { logHealth, getHealthLogs, getTodayLog, getHealthSummary } from "../controllers/health.controller";
import { protect } from "../middleware/auth";

const router = Router();
router.use(protect);

router.post("/", logHealth);
router.get("/patient/:patientId", getHealthLogs);
router.get("/patient/:patientId/today", getTodayLog);
router.get("/patient/:patientId/summary", getHealthSummary);

export default router;
