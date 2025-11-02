import { resetDatabase } from "../src/db";
import {
  createAvailability,
  listAvailability,
  updateAvailability,
} from "../src/services/availabilityService";
import { bookAppointment } from "../src/services/appointmentService";
import { HttpError } from "../src/utils/httpError";

describe("Availability service", () => {
  beforeEach(async () => {
    await resetDatabase();
  });

  it("creates and lists availability slots in chronological order", async () => {
    await createAvailability({
      date: "2025-01-02",
      startTime: "09:00",
      endTime: "09:30",
    });

    await createAvailability({
      date: "2025-01-01",
      startTime: "10:00",
      endTime: "10:30",
    });

    const slots = await listAvailability();

    expect(slots).toHaveLength(2);
    expect(slots[0].date).toBe("2025-01-01");
  });

  it("throws when attempting to create overlapping slots", async () => {
    await createAvailability({
      date: "2025-01-01",
      startTime: "09:00",
      endTime: "09:30",
    });

    await expect(
      createAvailability({
        date: "2025-01-01",
        startTime: "09:15",
        endTime: "09:45",
      }),
    ).rejects.toThrow(HttpError);
  });

  it("prevents updating a slot that has scheduled appointments", async () => {
    const slot = await createAvailability({
      date: "2025-01-01",
      startTime: "10:00",
      endTime: "10:30",
    });

    await bookAppointment({
      slotId: slot.id,
      startTime: "10:00",
      patientName: "Test Patient",
      patientPhone: "+123456789",
    });

    await expect(
      updateAvailability(slot.id, {
        date: "2025-01-01",
        startTime: "11:00",
        endTime: "11:30",
      }),
    ).rejects.toThrow(HttpError);
  });
});
