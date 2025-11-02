import dayjs from "dayjs";
import { z } from "zod";

const timePattern = /^([01]\d|2[0-3]):[0-5]\d$/;

export const availabilitySlotInput = z
  .object({
    date: z.string().regex(/^\d{4}-\d{2}-\d{2}$/, "Date must use YYYY-MM-DD format"),
    startTime: z.string().regex(timePattern, "Time must use HH:mm in 24h format"),
    endTime: z.string().regex(timePattern, "Time must use HH:mm in 24h format"),
  })
  .refine(
    ({ date, startTime, endTime }) => {
      const start = dayjs(`${date} ${startTime}`);
      const end = dayjs(`${date} ${endTime}`);
      return end.isAfter(start);
    },
    {
      message: "End time must be after start time",
      path: ["endTime"],
    },
  );

export const availabilitySlotUpdateInput = availabilitySlotInput;
