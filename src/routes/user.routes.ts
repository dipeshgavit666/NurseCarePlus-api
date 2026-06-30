import { Router } from "express";
import { protect } from "../middleware/auth";
import { notificationService } from "../services/notification.service";


const router = Router();
router.use(protect);


router.post("/push-token", async (req, res) => {
  if (!req.user) {
    return res.status(401).json({ message: "Unauthorized" });
  }
  const { token } = req.body;
  if (!token) return res.status(400).json({ message: "Token required" });
  await notificationService.savePushToken(req.user._id.toString(), token);
  res.json({ success: true });
});

export default router;
