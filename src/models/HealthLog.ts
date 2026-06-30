import { Schema, model, Document, Types } from "mongoose";

export interface IHealthLog extends Document {
  patientId: Types.ObjectId;
  date: Date;
  bp?: { systolic: number; diastolic: number };
  pulse?: number;
  bloodSugar?: number;
  weight?: number;
  notes?: string;
}

const HealthLogSchema = new Schema<IHealthLog>({
  patientId: { type: Schema.Types.ObjectId, ref: "Patient", required: true },
  date: { type: Date, required: true },
  bp: { systolic: Number, diastolic: Number },
  pulse: Number,
  bloodSugar: Number,
  weight: Number,
  notes: String,
}, { timestamps: true });

HealthLogSchema.index({ patientId: 1, date: -1 });
export default model<IHealthLog>("HealthLog", HealthLogSchema);
