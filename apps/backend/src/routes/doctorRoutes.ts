import { Router } from "express";
import { availabilitySlotInput } from "../schemas/availabilitySchemas";
import { appointmentStatusUpdateInput } from "../schemas/appointmentSchemas";
import {
  createAvailability,
  deleteAvailability,
  listAvailability,
  updateAvailability,
} from "../services/availabilityService";
import { asyncHandler } from "../utils/asyncHandler";
import { listAppointments, updateAppointmentStatus } from "../services/appointmentService";

const doctorRouter = Router();

doctorRouter.get(
  "/availability",
  asyncHandler(async (_req, res) => {
    const slots = await listAvailability();
    return res.json(slots);
  }),
);

doctorRouter.post(
  "/availability",
  asyncHandler(async (req, res) => {
    const payload = availabilitySlotInput.parse(req.body);
    const slot = await createAvailability(payload);
    return res.status(201).json(slot);
  }),
);

doctorRouter.put(
  "/availability/:id",
  asyncHandler(async (req, res) => {
    const payload = availabilitySlotInput.parse(req.body);
    const slot = await updateAvailability(req.params.id, payload);
    return res.json(slot);
  }),
);

doctorRouter.delete(
  "/availability/:id",
  asyncHandler(async (req, res) => {
    await deleteAvailability(req.params.id);
    return res.status(204).send();
  }),
);

doctorRouter.get(
  "/appointments",
  asyncHandler(async (_req, res) => {
    const appointments = await listAppointments();
    return res.json(appointments);
  }),
);

doctorRouter.patch(
  "/appointments/:id/status",
  asyncHandler(async (req, res) => {
    const { status } = appointmentStatusUpdateInput.parse(req.body);
    const appointment = await updateAppointmentStatus(req.params.id, status);
    return res.json(appointment);
  }),
);

export default doctorRouter;
