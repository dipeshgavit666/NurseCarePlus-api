import { Request, Response } from "express";
import bcrypt from "bcryptjs";
import * as jwt from "jsonwebtoken";
import QRCode from "qrcode";
import User from "../models/User";
import Patient from "../models/Patient";
// import { AuthRequest } from "@/types/express";

function signToken(id: string) {
  const secret: string = process.env.JWT_SECRET || "secret";
  // process.env values are strings; cast expiresIn to any to satisfy jwt type expectations
  const options: jwt.SignOptions = {
    expiresIn: (process.env.JWT_EXPIRES_IN || "30d") as any,
  };
  return jwt.sign({ id }, secret, options);
}

export async function register(req: Request, res: Response) {
  const { name, email, password, role, phone } = req.body;
  const exists = await User.findOne({ email });
  if (exists)
    return res.status(400).json({ message: "Email already registered" });

  const hashed = await bcrypt.hash(password, 12);
  const user = await User.create({
    name,
    email,
    password: hashed,
    role,
    phone,
  });
  const token = signToken(user._id.toString());

  res
    .status(201)
    .json({ user: { _id: user._id, name, email, role, phone }, token });
}

export async function login(req: Request, res: Response) {
  const { email, password } = req.body;
  const user = await User.findOne({ email });
  if (!user || !(await bcrypt.compare(password, user.password))) {
    return res.status(401).json({ message: "Invalid credentials" });
  }
  const token = signToken(user._id.toString());
  res.json({
    user: { _id: user._id, name: user.name, email, role: user.role },
    token,
  });
}

export async function qrLogin(req: Request, res: Response) {
  // QR encodes: { patientId, code }
  const { qrData } = req.body;
  const { patientId } = JSON.parse(qrData);
  const patient = await Patient.findById(patientId).populate("userId");
  if (!patient) return res.status(404).json({ message: "Invalid QR code" });

  const user = patient.userId as any;
  const token = signToken(user._id.toString());
  res.json({
    user: {
      _id: user._id,
      name: user.name,
      email: user.email,
      role: user.role,
    },
    token,
  });
}

export async function getMe(req: Request, res: Response) {
  res.json({ user: req.user });
}
