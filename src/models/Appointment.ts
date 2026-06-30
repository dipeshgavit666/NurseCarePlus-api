import { Schema, model, Document, Types } from "mongoose";

export interface IAppointment extends Document {
  patientId: Types.ObjectId;
  type: "follow_up" | "lab_test" | "hospital_visit";
  title: string;
  doctorName?: string;
  facilityName: string;
  address: string;
  dateTime: Date;
  notes?: string;
  notifyBefore: number[];
  completed: boolean;
}

const AppointmentSchema = new Schema<IAppointment>({
  patientId: { type: Schema.Types.ObjectId, ref: "Patient", required: true },
  type: { type: String, enum: ["follow_up", "lab_test", "hospital_visit"], required: true },
  title: { type: String, required: true },
  doctorName: String,
  facilityName: { type: String, required: true },
  address: { type: String, required: true },
  dateTime: { type: Date, required: true },
  notes: String,
  notifyBefore: { type: [Number], default: [1440, 120] },
  completed: { type: Boolean, default: false },
}, { timestamps: true });

AppointmentSchema.index({ patientId: 1, dateTime: 1 });
export default model<IAppointment>("Appointment", AppointmentSchema);
