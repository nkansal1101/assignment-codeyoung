import { Document, Schema, model } from "mongoose";

export interface IMentor extends Document {
  name: string;
  email: string;
  timezone: string;
  shift_start: string;
  shift_end: string;
}

const MentorSchema = new Schema<IMentor>(
  {
    name: { type: String, required: true },
    email: { type: String, required: true, unique: true },
    timezone: { type: String, required: true },
    shift_start: { type: String, required: true },
    shift_end: { type: String, required: true },
  },
  { collection: "mentors", versionKey: false },
);

export const Mentor = model<IMentor>("Mentor", MentorSchema);
