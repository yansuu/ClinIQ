export type AvailabilitySlot = {
  id: string;
  date: string;
  startTime: string;
  endTime: string;
  createdAt: string;
};

export type AvailabilitySegment = {
  id: string;
  slotId: string;
  date: string;
  startTime: string;
  endTime: string;
  createdAt: string;
};

export type AppointmentStatus = "Scheduled" | "Completed" | "No-show";

export type Appointment = {
  id: string;
  slotId: string;
  segmentStartTime: string;
  segmentEndTime: string;
  patientName: string;
  patientPhone: string;
  createdAt: string;
  status: AppointmentStatus;
};

export type SlotWithAppointments = AvailabilitySlot & {
  appointments: Appointment[];
};
