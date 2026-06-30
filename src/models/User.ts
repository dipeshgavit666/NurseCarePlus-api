import { Schema, model, Document } from "mongoose";

export interface IUser extends Document {
  name: string;
  email: string;
  password: string;
  role: "nurse" | "patient" | "family";
  phone?: string;
  pushToken?: string;
  createdAt: Date;
}

const UserSchema = new Schema<IUser>(
  {
    name: {
      type: String,
      required: true,
      trim: true,
    },
    email: {
      type: String,
      required: true,
      unique: true,
      lowercase: true,
    },
    password: {
      type: String,
      required: true,
    },
    role: {
      type: String,
      enum: ["nurse", "patient", "family"],
      required: true,
    },
    phone: String,
    pushToken: String,
  },
  { timestamps: true },
);

export default model<IUser>("User", UserSchema);
