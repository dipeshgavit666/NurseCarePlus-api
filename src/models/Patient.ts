import { Schema, model, Document, Types } from "mongoose";

export interface IPatient extends Document {
  userId: Types.ObjectId;
  name: string;
  age: number;
  diagnosis: "hypertension" | "diabetes" | "heart_disease" | "other";
  diagnosisDetails: string;
  healthStatus: "stable" | "monitor" | "critical";
  qrCode: string;
  inviteCode: string;
  nurseId: Types.ObjectId;
  linkedFamilyIds: Types.ObjectId[];
  emergencyContacts: { name: string; phone: string; relation: string }[];
  customDiet?: { eat: string[]; avoid: string[] };
  createdAt: Date;
}

const PatientSchema = new Schema<IPatient>(
  {
    userId: { type: Schema.Types.ObjectId, ref: "User", required: true },
    name: { type: String, required: true },
    age: { type: Number, required: true },
    diagnosis: {
      type: String,
      enum: ["hypertension", "diabetes", "heart_disease", "other"],
      required: true,
    },
    diagnosisDetails: { type: String, default: "" },
    healthStatus: {
      type: String,
      enum: ["stable", "monitor", "critical"],
      default: "stable",
    },
    qrCode: { type: String, unique: true },
    inviteCode: { type: String, unique: true },
    nurseId: { type: Schema.Types.ObjectId, ref: "User", required: true },
    linkedFamilyIds: [{ type: Schema.Types.ObjectId, ref: "User" }],
    emergencyContacts: [{ name: String, phone: String, relation: String }],
    customDiet: {
      eat: { type: [String], default: undefined },
      avoid: { type: [String], default: undefined },
    },
  },
  { timestamps: true },
);

export default model<IPatient>("Patient", PatientSchema);
