import { resetDatabase } from "../src/db";
import { createAvailability } from "../src/services/availabilityService";
import {
  bookAppointment,
  listAppointments,
  updateAppointmentStatus,
} from "../src/services/appointmentService";
import { HttpError } from "../src/utils/httpError";

describe("Appointment service", () => {
  beforeEach(async () => {
    await resetDatabase();
  });

  const createSlot = async () =>
    createAvailability({
      date: "2025-01-01",
      startTime: "10:00",
      endTime: "12:00",
    });

  it("books an appointment for an available slot", async () => {
    const slot = await createSlot();

    const appointment = await bookAppointment({
      slotId: slot.id,
      startTime: "10:00",
      patientName: "Test Patient",
      patientPhone: "+123456789",
    });

    expect(appointment.status).toBe("Scheduled");
    expect(appointment.slot.id).toBe(slot.id);
  });

  it("prevents double booking of the same slot", async () => {
    const slot = await createSlot();

    await bookAppointment({
      slotId: slot.id,
      startTime: "10:00",
      patientName: "Test Patient",
      patientPhone: "+123456789",
    });

    await expect(
      bookAppointment({
        slotId: slot.id,
        startTime: "10:00",
        patientName: "Other Patient",
        patientPhone: "+987654321",
      }),
    ).rejects.toThrow(HttpError);
  });

  it("allows booking a different 30-minute segment within the same availability", async () => {
    const slot = await createSlot();

    const first = await bookAppointment({
      slotId: slot.id,
      startTime: "10:00",
      patientName: "Test Patient",
      patientPhone: "+123456789",
    });

    const second = await bookAppointment({
      slotId: slot.id,
      startTime: "10:30",
      patientName: "Other Patient",
      patientPhone: "+987654321",
    });

    expect(first.slot.id).toBe(slot.id);
    expect(second.slot.id).toBe(slot.id);
    expect(first.segmentStartTime).toBe("10:00");
    expect(second.segmentStartTime).toBe("10:30");
  });

  it("updates appointment status", async () => {
    const slot = await createSlot();
    const appointment = await bookAppointment({
      slotId: slot.id,
      startTime: "10:00",
      patientName: "Test Patient",
      patientPhone: "+123456789",
    });

    const updated = await updateAppointmentStatus(appointment.id, "Completed");

    expect(updated.status).toBe("Completed");

    const [first] = await listAppointments();
    expect(first.status).toBe("Completed");
  });
});
