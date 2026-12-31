import { Document, Schema, model } from "mongoose";

export interface IUser extends Document {
  email: string;
  timezone?: string;
  name: string;
  age?: number;
}

const UserSchema = new Schema<IUser>(
  {
    email: { type: String, required: true, unique: true, lowercase: true },
    timezone: { type: String },
    name: { type: String, required: true },
    age: { type: Number },
  },
  { collection: "users", versionKey: false },
);

export const User = model<IUser>("User", UserSchema);
