import { fireEvent, render, screen, waitFor } from "@testing-library/react";
import { vi } from "vitest";
import BookAppointmentPage from "./BookAppointmentPage";
import { renderWithClient } from "../test/utils/renderWithClient";

const apiMocks = vi.hoisted(() => ({
  fetchPublicAvailability: vi.fn(),
  bookAppointment: vi.fn(),
}));

vi.mock("../api/client", () => apiMocks);

const { fetchPublicAvailability, bookAppointment } = apiMocks;

describe("BookAppointmentPage", () => {
  afterEach(() => {
    vi.clearAllMocks();
  });

  beforeEach(() => {
    fetchPublicAvailability.mockResolvedValue([
      {
        slotId: "slot-1",
        id: "slot-1",
        date: "2025-01-01",
        startTime: "09:00",
        endTime: "09:30",
        createdAt: "2024-12-01T10:00:00Z",
      },
    ]);

    bookAppointment.mockResolvedValue({});
  });

  it("submits appointment details when a slot is selected", async () => {
    const { wrapper } = renderWithClient();

    render(<BookAppointmentPage />, { wrapper });

    const slotOption = await screen.findByLabelText(/Jan 1, 2025/i);
    fireEvent.click(slotOption);

    fireEvent.change(screen.getByLabelText(/Name/i), { target: { value: "Test Patient" } });
    fireEvent.change(screen.getByLabelText(/Phone number/i), { target: { value: "+123456789" } });

    fireEvent.click(screen.getByRole("button", { name: /Book Appointment/i }));

    await waitFor(() => {
      expect(bookAppointment).toHaveBeenCalledWith({
        slotId: "slot-1",
        startTime: "09:00",
        patientName: "Test Patient",
        patientPhone: "+123456789",
      });
    });
  });
});
