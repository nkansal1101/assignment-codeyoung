import { IANAZone } from "luxon";
import { z } from "zod";

export const userSchema = z.object({
  email: z.email("Invalid email").toLowerCase(),
  otp: z.string("OTP is required"),
  name: z.string("Name is required").trim().min(1, "Name is required"),
  age: z.int("Invalid age").positive("Invalid age").optional(),
  timezone: z.string().refine((timezone) => IANAZone.isValidZone(timezone), "Invalid timezone"),
});
