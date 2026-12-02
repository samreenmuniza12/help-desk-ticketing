import { Schema, model, type HydratedDocument } from "mongoose";

export const ROLES = ["customer", "agent"] as const;
export type Role = (typeof ROLES)[number];

export interface IUser {
  name: string;
  email: string;
  password: string;
  role: Role;
  createdAt: Date;
  updatedAt: Date;
}

const userSchema = new Schema<IUser>(
  {
    name: { type: String, required: true, trim: true, maxlength: 60 },
    email: {
      type: String,
      required: true,
      unique: true,
      lowercase: true,
      trim: true,
    },
    // Never returned by default. Use .select("+password") when logging in.
    password: { type: String, required: true, select: false },
    role: { type: String, enum: ROLES, default: "customer" },
  },
  { timestamps: true },
);

export const User = model<IUser>("User", userSchema);
export type UserDoc = HydratedDocument<IUser>;
