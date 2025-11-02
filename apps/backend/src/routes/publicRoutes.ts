import { Router } from "express";
import { AvailabilitySegment, AvailabilitySlot } from "@cliniq/shared";
import dayjs from "dayjs";
import { appointmentCreateInput } from "../schemas/appointmentSchemas";
import { asyncHandler } from "../utils/asyncHandler";
import { bookAppointment } from "../services/appointmentService";
import { db } from "../db";
import { listAvailability } from "../services/availabilityService";

const publicRouter = Router();

const SLOT_INTERVAL_MINUTES = 30;

const getBookableSegments = async (): Promise<AvailabilitySegment[]> => {
  await db.read();
  const slots = await listAvailability();
  const bookedSegments = new Set(
    db.data.appointments
      .filter((appointment) => appointment.status === "Scheduled")
      .map((appointment) => `${appointment.slotId}:${appointment.segmentStartTime}`),
  );

  return slots.flatMap((slot) => {
    const start = dayjs(`${slot.date} ${slot.startTime}`);
    const end = dayjs(`${slot.date} ${slot.endTime}`);
    const segments: AvailabilitySegment[] = [];

    let cursor = start;

    while (cursor.isBefore(end)) {
      const segmentStart = cursor;
      const segmentEnd = cursor.add(SLOT_INTERVAL_MINUTES, "minute");

      if (segmentEnd.isAfter(end)) {
        break;
      }

      const segmentKey = `${slot.id}:${segmentStart.format("HH:mm")}`;

      if (!bookedSegments.has(segmentKey)) {
        segments.push({
          id: segmentKey,
          slotId: slot.id,
          date: slot.date,
          startTime: segmentStart.format("HH:mm"),
          endTime: segmentEnd.format("HH:mm"),
          createdAt: slot.createdAt,
        });
      }

      cursor = segmentEnd;
    }

    return segments;
  });
};

publicRouter.get(
  "/availability",
  asyncHandler(async (_req, res) => {
    const segments = await getBookableSegments();
    return res.json(segments);
  }),
);

publicRouter.post(
  "/appointments",
  asyncHandler(async (req, res) => {
    const payload = appointmentCreateInput.parse(req.body);
    const appointment = await bookAppointment(payload);
    return res.status(201).json(appointment);
  }),
);

export default publicRouter;
