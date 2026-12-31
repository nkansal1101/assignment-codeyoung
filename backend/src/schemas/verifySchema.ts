import { z } from "zod";

export const verifySchema = z.object({
  email: z.email("Invalid email").toLowerCase(),
  otp: z.string("OTP is required"),
});
