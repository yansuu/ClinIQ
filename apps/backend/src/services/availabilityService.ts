import { AvailabilitySlot } from "@cliniq/shared";
import dayjs from "dayjs";
import { randomUUID } from "node:crypto";
import { db } from "../db";
import { HttpError } from "../utils/httpError";

type AvailabilityInput = {
  date: string;
  startTime: string;
  endTime: string;
};

const SLOT_INTERVAL_MINUTES = 30;

const normalizeInput = (input: AvailabilityInput): AvailabilityInput => {
  const start = dayjs(`${input.date} ${input.startTime}`);
  const end = dayjs(`${input.date} ${input.endTime}`);

  if (!start.isValid() || !end.isValid()) {
    throw new HttpError(400, "Invalid date or time provided");
  }

  if (!start.isBefore(end)) {
    throw new HttpError(400, "End time must be after start time");
  }

  const difference = end.diff(start, "minute");

  if (difference % SLOT_INTERVAL_MINUTES !== 0) {
    throw new HttpError(400, "Availability duration must be in 30-minute increments");
  }

  return {
    date: start.format("YYYY-MM-DD"),
    startTime: start.format("HH:mm"),
    endTime: end.format("HH:mm"),
  };
};

const slotOverlaps = (input: AvailabilityInput, excludeId?: string) => {
  const { date, startTime, endTime } = input;
  const proposedStart = dayjs(`${date} ${startTime}`);
  const proposedEnd = dayjs(`${date} ${endTime}`);

  return db.data.availability.some((slot) => {
    if (slot.date !== date || slot.id === excludeId) {
      return false;
    }

    const slotStart = dayjs(`${slot.date} ${slot.startTime}`);
    const slotEnd = dayjs(`${slot.date} ${slot.endTime}`);

    const overlaps =
      proposedStart.isBefore(slotEnd) && proposedEnd.isAfter(slotStart);

    return overlaps;
  });
};

const sortSlots = (slots: AvailabilitySlot[]) =>
  [...slots].sort((a, b) => {
    const aTime = dayjs(`${a.date} ${a.startTime}`).valueOf();
    const bTime = dayjs(`${b.date} ${b.startTime}`).valueOf();
    return aTime - bTime;
  });

export const listAvailability = async (): Promise<AvailabilitySlot[]> => {
  await db.read();
  return sortSlots(db.data.availability);
};

export const createAvailability = async (
  input: AvailabilityInput,
): Promise<AvailabilitySlot> => {
  await db.read();

  const normalized = normalizeInput(input);

  if (slotOverlaps(normalized)) {
    throw new HttpError(400, "Slot overlaps with an existing availability");
  }

  const newSlot: AvailabilitySlot = {
    id: randomUUID(),
    ...normalized,
    createdAt: new Date().toISOString(),
  };

  db.data.availability.push(newSlot);
  await db.write();

  return newSlot;
};

export const updateAvailability = async (
  id: string,
  input: AvailabilityInput,
): Promise<AvailabilitySlot> => {
  await db.read();

  const slotIndex = db.data.availability.findIndex((slot) => slot.id === id);

  if (slotIndex === -1) {
    throw new HttpError(404, "Slot not found");
  }

  const normalized = normalizeInput(input);

  if (slotOverlaps(normalized, id)) {
    throw new HttpError(400, "Slot overlaps with an existing availability");
  }

  const hasAppointments = db.data.appointments.some(
    (appointment) => appointment.slotId === id && appointment.status === "Scheduled",
  );

  if (hasAppointments) {
    throw new HttpError(
      400,
      "Cannot update slot with scheduled appointments. Mark or cancel appointments first.",
    );
  }

  const updatedSlot: AvailabilitySlot = {
    ...db.data.availability[slotIndex],
    ...normalized,
  };

  db.data.availability[slotIndex] = updatedSlot;
  await db.write();

  return updatedSlot;
};

export const deleteAvailability = async (id: string): Promise<void> => {
  await db.read();

  const slotIndex = db.data.availability.findIndex((slot) => slot.id === id);

  if (slotIndex === -1) {
    throw new HttpError(404, "Slot not found");
  }

  const hasAppointments = db.data.appointments.some(
    (appointment) => appointment.slotId === id && appointment.status === "Scheduled",
  );

  if (hasAppointments) {
    throw new HttpError(
      400,
      "Cannot delete slot with scheduled appointments. Mark or cancel appointments first.",
    );
  }

  db.data.availability.splice(slotIndex, 1);
  await db.write();
};
