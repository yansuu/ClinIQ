import {
  Appointment,
  AppointmentStatus,
  AvailabilitySegment,
  AvailabilitySlot,
} from "@cliniq/shared";

type HttpMethod = "GET" | "POST" | "PUT" | "PATCH" | "DELETE";

type RequestOptions = {
  method?: HttpMethod;
  body?: unknown;
  includeDoctorToken?: boolean;
};

const apiBaseUrl = import.meta.env.VITE_API_BASE_URL ?? "";
const doctorToken = import.meta.env.VITE_DOCTOR_TOKEN ?? "";

const buildUrl = (path: string) =>
  apiBaseUrl ? `${apiBaseUrl}${path}` : path;

const toJson = (body?: unknown) =>
  body !== undefined ? JSON.stringify(body) : undefined;

const request = async <T>(
  path: string,
  { method = "GET", body, includeDoctorToken = false }: RequestOptions = {},
): Promise<T> => {
  const headers: Record<string, string> = {
    "Content-Type": "application/json",
  };

  if (includeDoctorToken && doctorToken) {
    headers["x-cliniq-admin-token"] = doctorToken;
  }

  const response = await fetch(buildUrl(path), {
    method,
    headers,
    body: toJson(body),
  });

  if (!response.ok) {
    const errorPayload = await response.json().catch(() => ({}));
    throw new Error(errorPayload.message ?? "Request failed");
  }

  if (response.status === 204 || response.status === 205) {
    return undefined as T;
  }

  const responseText = await response.text();

  if (!responseText) {
    return undefined as T;
  }

  try {
    return JSON.parse(responseText) as T;
  } catch (error) {
    throw new Error("Failed to parse response body");
  }
};

export type CreateSlotPayload = {
  date: string;
  startTime: string;
  endTime: string;
};

export type BookAppointmentPayload = {
  slotId: string;
  startTime: string;
  patientName: string;
  patientPhone: string;
};

export const fetchPublicAvailability = () =>
  request<AvailabilitySegment[]>("/api/public/availability");

export const bookAppointment = (payload: BookAppointmentPayload) =>
  request("/api/public/appointments", {
    method: "POST",
    body: payload,
  });

export const fetchDoctorAvailability = () =>
  request<AvailabilitySlot[]>("/api/doctor/availability", {
    includeDoctorToken: true,
  });

export const createAvailabilitySlot = (payload: CreateSlotPayload) =>
  request<AvailabilitySlot>("/api/doctor/availability", {
    method: "POST",
    body: payload,
    includeDoctorToken: true,
  });

export const updateAvailabilitySlot = (id: string, payload: CreateSlotPayload) =>
  request<AvailabilitySlot>(`/api/doctor/availability/${id}`, {
    method: "PUT",
    body: payload,
    includeDoctorToken: true,
  });

export const deleteAvailabilitySlot = (id: string) =>
  request<void>(`/api/doctor/availability/${id}`, {
    method: "DELETE",
    includeDoctorToken: true,
  });

export const fetchDoctorAppointments = () =>
  request<(Appointment & { slot: AvailabilitySlot })[]>("/api/doctor/appointments", {
    includeDoctorToken: true,
  });

export const updateAppointmentStatus = (id: string, status: AppointmentStatus) =>
  request<(Appointment & { slot: AvailabilitySlot })>(`/api/doctor/appointments/${id}/status`, {
    method: "PATCH",
    body: { status },
    includeDoctorToken: true,
  });
