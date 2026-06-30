import { Schema, model, Document, Types } from "mongoose";

export interface IMedicationLog extends Document {
  medicationId: Types.ObjectId;
  patientId: Types.ObjectId;
  scheduledTime: string;
  takenAt?: Date;
  status: "taken" | "missed" | "late";
  date: Date;
}

const MedicationLogSchema = new Schema<IMedicationLog>({
  medicationId: { type: Schema.Types.ObjectId, ref: "Medication", required: true },
  patientId: { type: Schema.Types.ObjectId, ref: "Patient", required: true },
  scheduledTime: { type: String, required: true },
  takenAt: Date,
  status: { type: String, enum: ["taken", "missed", "late"], required: true },
  date: { type: Date, required: true },
}, { timestamps: true });

MedicationLogSchema.index({ patientId: 1, date: -1 });
export default model<IMedicationLog>("MedicationLog", MedicationLogSchema);
