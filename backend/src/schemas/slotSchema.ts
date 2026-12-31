import { IANAZone } from "luxon";
import { z } from "zod";

export const slotSchema = z.object({
  timezone: z.string().refine((timezone) => IANAZone.isValidZone(timezone), "Invalid timezone"),
});
