import { Router } from "express";
import { triggerSOS, getSOSHistory, resolveSOSEvent } from "../controllers/sos.controller";
import { protect } from "../middleware/auth";

const router = Router();
router.use(protect);
router.post("/", triggerSOS);
router.get("/patient/:patientId", getSOSHistory);
router.patch("/:id/resolve", resolveSOSEvent);
export default router;
