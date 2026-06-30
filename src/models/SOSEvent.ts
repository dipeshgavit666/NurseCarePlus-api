import { Schema, model, Document, Types } from "mongoose";

export interface ISOSEvent extends Document {
  patientId: Types.ObjectId;
  triggeredAt: Date;
  location?: { latitude: number; longitude: number };
  contactsNotified: string[];
  resolved: boolean;
}

const SOSEventSchema = new Schema<ISOSEvent>({
  patientId: { type: Schema.Types.ObjectId, ref: "Patient", required: true },
  triggeredAt: { type: Date, default: Date.now },
  location: { latitude: Number, longitude: Number },
  contactsNotified: [String],
  resolved: { type: Boolean, default: false },
}, { timestamps: true });

export default model<ISOSEvent>("SOSEvent", SOSEventSchema);
