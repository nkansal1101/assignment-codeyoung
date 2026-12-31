import { IANAZone } from "luxon";
import { z } from "zod";

export const orderSchema = z.object({
  email: z.email("Invalid email").toLowerCase(),
  timezone: z.string().refine((timezone) => IANAZone.isValidZone(timezone), "Invalid timezone"),
  date: z.iso.date("Invalid date"),
  slot: z.string("Slot is required"),
});
