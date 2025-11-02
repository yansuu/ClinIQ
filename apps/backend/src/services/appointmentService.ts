import { Appointment, AppointmentStatus, AvailabilitySlot } from "@cliniq/shared";
import dayjs from "dayjs";
import { randomUUID } from "node:crypto";
import { db } from "../db";
import { HttpError } from "../utils/httpError";

type AppointmentCreateInput = {
  slotId: string;
  startTime: string;
  patientName: string;
  patientPhone: string;
};

export type AppointmentWithSlot = Appointment & {
  slot: AvailabilitySlot;
};

const SLOT_INTERVAL_MINUTES = 30;

const sortAppointments = (appointments: Appointment[]) =>
  [...appointments].sort((a, b) =>
    dayjs(b.createdAt).valueOf() - dayjs(a.createdAt).valueOf(),
  );

export const listAppointments = async (): Promise<AppointmentWithSlot[]> => {
  await db.read();

  const appointments = sortAppointments(db.data.appointments);
  const results: AppointmentWithSlot[] = [];

  for (const appointment of appointments) {
    const slot = db.data.availability.find((availability) => availability.id === appointment.slotId);

    if (!slot) {
      console.warn(
        `Appointment ${appointment.id} references missing slot ${appointment.slotId}. Skipping.`,
      );
      continue;
    }

    results.push({
      ...appointment,
      slot,
    });
  }

  return results;
};

export const bookAppointment = async (
  input: AppointmentCreateInput,
): Promise<AppointmentWithSlot> => {
  await db.read();

  const slot = db.data.availability.find((item) => item.id === input.slotId);

  if (!slot) {
    throw new HttpError(404, "Slot not found");
  }

  const segmentStart = dayjs(`${slot.date} ${input.startTime}`);

  if (!segmentStart.isValid()) {
    throw new HttpError(400, "Invalid start time");
  }

  const slotStart = dayjs(`${slot.date} ${slot.startTime}`);
  const slotEnd = dayjs(`${slot.date} ${slot.endTime}`);
  const segmentEnd = segmentStart.add(SLOT_INTERVAL_MINUTES, "minute");

  if (segmentStart.isBefore(slotStart) || segmentEnd.isAfter(slotEnd)) {
    throw new HttpError(400, "Selected time is outside the published availability");
  }

  const existingAppointment = db.data.appointments.find(
    (appointment) =>
      appointment.slotId === input.slotId &&
      appointment.segmentStartTime === segmentStart.format("HH:mm") &&
      appointment.status === "Scheduled",
  );

  if (existingAppointment) {
    throw new HttpError(400, "Chosen time is already booked");
  }

  const appointment: Appointment = {
    id: randomUUID(),
    slotId: input.slotId,
    segmentStartTime: segmentStart.format("HH:mm"),
    segmentEndTime: segmentEnd.format("HH:mm"),
    patientName: input.patientName,
    patientPhone: input.patientPhone,
    createdAt: new Date().toISOString(),
    status: "Scheduled",
  };

  db.data.appointments.push(appointment);
  await db.write();

  return {
    ...appointment,
    slot,
  };
};

export const updateAppointmentStatus = async (
  id: string,
  status: AppointmentStatus,
): Promise<AppointmentWithSlot> => {
  await db.read();

  const appointmentIndex = db.data.appointments.findIndex((item) => item.id === id);

  if (appointmentIndex === -1) {
    throw new HttpError(404, "Appointment not found");
  }

  db.data.appointments[appointmentIndex].status = status;
  await db.write();

  const appointment = db.data.appointments[appointmentIndex];
  const slot =
    db.data.availability.find((availability) => availability.id === appointment.slotId) ?? null;

  if (!slot) {
    throw new HttpError(500, "Slot referenced by appointment is missing");
  }

  return {
    ...appointment,
    slot,
  };
};
