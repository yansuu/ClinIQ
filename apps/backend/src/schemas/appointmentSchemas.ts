import { z } from "zod";

export const appointmentCreateInput = z.object({
  slotId: z.string().min(1, "Slot is required"),
  startTime: z
    .string()
    .regex(/^(0[0-9]|1[0-9]|2[0-3]):[0-5][0-9]$/, "Start time must be HH:MM"),
  patientName: z.string().min(1, "Name is required"),
  patientPhone: z
    .string()
    .regex(/^[+\d\s()-]{7,}$/, "Phone number must contain at least 7 digits/symbols"),
});

export const appointmentStatusUpdateInput = z.object({
  status: z.enum(["Scheduled", "Completed", "No-show"]),
});
