import { z } from "zod";

export const availabilitySchema = z.enum(["available", "busy", "on_leave"]);
export type StudioAvailability = z.infer<typeof availabilitySchema>;
export const STUDIO_AVAILABILITY: Record<StudioAvailability, string> = {
  available: "Available", busy: "Busy", on_leave: "On Leave",
};
