import { Schema, model, Document, Types } from "mongoose";

interface MedicationTime { time: string; taken: boolean; takenAt?: Date; }

export interface IMedication extends Document {
  patientId: Types.ObjectId;
  name: string;
  dose: string;
  unit: string;
  instructions: string;
  photoUrl?: string;
  schedule: MedicationTime[];
  startDate: Date;
  endDate?: Date;
  isOngoing: boolean;
  active: boolean;
}

const MedicationSchema = new Schema<IMedication>({
  patientId: { type: Schema.Types.ObjectId, ref: "Patient", required: true },
  name: { type: String, required: true },
  dose: { type: String, required: true },
  unit: { type: String, default: "mg" },
  instructions: { type: String, default: "" },
  photoUrl: String,
  schedule: [{ time: String, taken: { type: Boolean, default: false }, takenAt: Date }],
  startDate: { type: Date, required: true },
  endDate: Date,
  isOngoing: { type: Boolean, default: false },
  active: { type: Boolean, default: true },
}, { timestamps: true });

MedicationSchema.index({ patientId: 1, active: 1 });
export default model<IMedication>("Medication", MedicationSchema);
