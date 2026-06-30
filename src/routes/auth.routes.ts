import { Router, RequestHandler } from "express";
import {
  register,
  login,
  qrLogin,
  getMe,
} from "../controllers/auth.controller";
import { protect } from "../middleware/auth";

const router = Router();
router.post("/register", register);
router.post("/login", login);
router.post("/qr-login", qrLogin);
router.get("/me", protect, getMe);
export default router;
