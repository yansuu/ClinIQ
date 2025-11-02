import { useMemo, useState } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import dayjs from "dayjs";
import {
  createAvailabilitySlot,
  deleteAvailabilitySlot,
  fetchDoctorAppointments,
  fetchDoctorAvailability,
  updateAppointmentStatus,
  updateAvailabilitySlot,
} from "../api/client";
import { AppointmentStatus, AvailabilitySlot } from "@cliniq/shared";
import styles from "../styles/DoctorDashboardPage.module.css";

const doctorToken = import.meta.env.VITE_DOCTOR_TOKEN ?? "";

type SlotFormState = {
  date: string;
  startTime: string;
  endTime: string;
};

const emptySlotForm: SlotFormState = {
  date: "",
  startTime: "",
  endTime: "",
};

const DoctorDashboardPage = () => {
  const queryClient = useQueryClient();
  const [slotForm, setSlotForm] = useState<SlotFormState>(emptySlotForm);
  const [editingSlot, setEditingSlot] = useState<string | null>(null);
  const [editValues, setEditValues] = useState<SlotFormState>(emptySlotForm);

  const availabilityQuery = useQuery({
    queryKey: ["doctorAvailability"],
    queryFn: fetchDoctorAvailability,
    enabled: Boolean(doctorToken),
  });

  const appointmentsQuery = useQuery({
    queryKey: ["doctorAppointments"],
    queryFn: fetchDoctorAppointments,
    enabled: Boolean(doctorToken),
  });

  const createMutation = useMutation({
    mutationFn: createAvailabilitySlot,
    onSuccess: () => {
      setSlotForm(emptySlotForm);
      queryClient.invalidateQueries({ queryKey: ["doctorAvailability"] });
      queryClient.invalidateQueries({ queryKey: ["publicAvailability"] });
    },
  });

  const updateMutation = useMutation({
    mutationFn: ({ id, values }: { id: string; values: SlotFormState }) =>
      updateAvailabilitySlot(id, values),
    onSuccess: () => {
      setEditingSlot(null);
      queryClient.invalidateQueries({ queryKey: ["doctorAvailability"] });
      queryClient.invalidateQueries({ queryKey: ["publicAvailability"] });
    },
  });

  const deleteMutation = useMutation({
    mutationFn: deleteAvailabilitySlot,
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["doctorAvailability"] });
      queryClient.invalidateQueries({ queryKey: ["publicAvailability"] });
    },
  });

  const statusMutation = useMutation({
    mutationFn: ({ id, status }: { id: string; status: AppointmentStatus }) =>
      updateAppointmentStatus(id, status),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["doctorAppointments"] });
    },
  });

  const sortedAvailability = useMemo(() => {
    if (!availabilityQuery.data) {
      return [];
    }

    return [...availabilityQuery.data].sort((a, b) =>
      dayjs(`${a.date} ${a.startTime}`).valueOf() - dayjs(`${b.date} ${b.startTime}`).valueOf(),
    );
  }, [availabilityQuery.data]);

  const sortedAppointments = useMemo(() => {
    if (!appointmentsQuery.data) {
      return [];
    }

    return [...appointmentsQuery.data].sort(
      (a, b) => dayjs(b.createdAt).valueOf() - dayjs(a.createdAt).valueOf(),
    );
  }, [appointmentsQuery.data]);

  const upcomingAppointments = useMemo(
    () => sortedAppointments.filter((appointment) => appointment.status === "Scheduled"),
    [sortedAppointments],
  );

  const pastAppointments = useMemo(
    () => sortedAppointments.filter((appointment) => appointment.status !== "Scheduled"),
    [sortedAppointments],
  );

  const handleCreateSlot = (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    createMutation.mutate(slotForm);
  };

  const handleEditSlot = (slot: AvailabilitySlot) => {
    setEditingSlot(slot.id);
    setEditValues({
      date: slot.date,
      startTime: slot.startTime,
      endTime: slot.endTime,
    });
  };

  const handleUpdateSlot = (event: React.FormEvent<HTMLFormElement>, slotId: string) => {
    event.preventDefault();
    updateMutation.mutate({ id: slotId, values: editValues });
  };

  const handleStatusChange = (id: string, value: AppointmentStatus) => {
    statusMutation.mutate({ id, status: value });
  };

  return (
    <section className={styles.wrapper}>
      <h2>Doctor Dashboard</h2>
      <p className={styles.subtitle}>
        Manage published availability and keep track of appointments.
      </p>

      {!doctorToken && (
        <div className={styles.alert}>
          <strong>Heads up:</strong> Set <code>VITE_DOCTOR_TOKEN</code> in the frontend environment
          file to enable doctor actions.
        </div>
      )}

      <div className={styles.grid}>
        <div>
          <h3>Availability</h3>
          {availabilityQuery.isLoading ? (
            <p>Loading availability...</p>
          ) : (
            <>
              <form onSubmit={handleCreateSlot} className={styles.form}>
                <div className={styles.fieldRow}>
                  <div className={styles.fieldRowTopRow}>
                    <label>
                      Date
                      <input
                        type="date"
                        value={slotForm.date}
                        onChange={(event) =>
                          setSlotForm((prev) => ({ ...prev, date: event.target.value }))
                        }
                        required
                      />
                    </label>
                  </div>
                  <div className={styles.fieldRowBottomRow}>
                    <label>
                      Start
                      <input
                        type="text"
                        value={slotForm.startTime}
                        placeholder="HH:MM"
                        inputMode="numeric"
                        pattern="^(0[0-9]|1[0-9]|2[0-3]):[0-5][0-9]$"
                        onChange={(event) =>
                          setSlotForm((prev) => ({ ...prev, startTime: event.target.value }))
                        }
                        required
                      />
                    </label>
                    <label>
                      End
                      <input
                        type="text"
                        value={slotForm.endTime}
                        placeholder="HH:MM"
                        inputMode="numeric"
                        pattern="^(0[0-9]|1[0-9]|2[0-3]):[0-5][0-9]$"
                        onChange={(event) =>
                          setSlotForm((prev) => ({ ...prev, endTime: event.target.value }))
                        }
                        required
                      />
                    </label>
                  </div>
                </div>
                <button type="submit" disabled={createMutation.isPending || !doctorToken}>
                  {createMutation.isPending ? "Saving..." : "Add Slot"}
                </button>
              </form>

              <ul className={styles.list}>
                {sortedAvailability.map((slot) => (
                  <li key={slot.id} className={styles.listItem}>
                    {editingSlot === slot.id ? (
                      <form onSubmit={(event) => handleUpdateSlot(event, slot.id)}>
                        <div className={styles.fieldRow}>
                          <div className={styles.fieldRowTopRow}>
                            <label>
                              <input
                                type="date"
                                value={editValues.date}
                                onChange={(event) =>
                                  setEditValues((prev) => ({ ...prev, date: event.target.value }))
                                }
                                required
                              />
                            </label>
                          </div>
                          <div className={styles.fieldRowBottomRow}>
                            <label>
                              <input
                                type="text"
                                value={editValues.startTime}
                                placeholder="HH:MM"
                                inputMode="numeric"
                                pattern="^(0[0-9]|1[0-9]|2[0-3]):[0-5][0-9]$"
                                onChange={(event) =>
                                  setEditValues((prev) => ({
                                    ...prev,
                                    startTime: event.target.value,
                                  }))
                                }
                                required
                              />
                            </label>
                            <label>
                              <input
                                type="text"
                                value={editValues.endTime}
                                placeholder="HH:MM"
                                inputMode="numeric"
                                pattern="^(0[0-9]|1[0-9]|2[0-3]):[0-5][0-9]$"
                                onChange={(event) =>
                                  setEditValues((prev) => ({
                                    ...prev,
                                    endTime: event.target.value,
                                  }))
                                }
                                required
                              />
                            </label>
                          </div>
                        </div>
                        <div className={styles.actions}>
                          <button
                            type="submit"
                            disabled={!doctorToken || updateMutation.isPending}
                          >
                            Save
                          </button>
                          <button
                            type="button"
                            className={styles.secondaryButton}
                            onClick={() => setEditingSlot(null)}
                          >
                            Cancel
                          </button>
                        </div>
                      </form>
                    ) : (
                        <div className={styles.listContent}>
                          <span>
                            {dayjs(slot.date).format("MMM D, YYYY")} – {slot.startTime} to{" "}
                            {slot.endTime}
                          </span>
                          <div className={styles.actions}>
                            <button
                              type="button"
                              onClick={() => handleEditSlot(slot)}
                              disabled={!doctorToken}
                            >
                              Edit
                            </button>
                            <button
                              type="button"
                              className={styles.dangerButton}
                              onClick={() => deleteMutation.mutate(slot.id)}
                              disabled={!doctorToken || deleteMutation.isPending}
                            >
                              Delete
                            </button>
                          </div>
                        </div>
                    )}
                  </li>
                ))}

                {sortedAvailability.length === 0 && <li>No availability defined yet.</li>}
              </ul>
            </>
          )}
        </div>

        <div className={styles.appointmentsColumn}>
          <h3>Appointments</h3>
          {appointmentsQuery.isLoading ? (
            <p>Loading appointments...</p>
          ) : (
            <>
              {upcomingAppointments.length > 0 && (
                <>
                  <h4 className={styles.sectionTitle}>Upcoming</h4>
                  <ul className={styles.list}>
                    {upcomingAppointments.map((appointment) => (
                      <li key={appointment.id} className={styles.listItem}>
                        <div className={styles.listContent}>
                          <div>
                            <strong>{appointment.patientName}</strong> — {appointment.patientPhone}
                            <div className={styles.meta}>
                              {dayjs(appointment.slot.date).format("MMM D, YYYY")} at {" "}
                              {appointment.segmentStartTime} - {appointment.segmentEndTime} (
                              {dayjs(appointment.createdAt).format("MMM D, YYYY HH:mm")})
                            </div>
                          </div>
                          <select
                            value={appointment.status}
                            onChange={(event) =>
                              handleStatusChange(
                                appointment.id,
                                event.target.value as AppointmentStatus,
                              )
                            }
                            disabled={!doctorToken || statusMutation.isPending}
                          >
                            <option value="Scheduled">Scheduled</option>
                            <option value="Completed">Completed</option>
                            <option value="No-show">No-show</option>
                          </select>
                        </div>
                      </li>
                    ))}
                  </ul>
                </>
              )}

              {pastAppointments.length > 0 && (
                <>
                  <h4 className={styles.sectionTitle}>History</h4>
                  <ul className={styles.list}>
                    {pastAppointments.map((appointment) => (
                      <li key={appointment.id} className={styles.listItem}>
                        <div className={styles.listContent}>
                          <div>
                            <strong>{appointment.patientName}</strong> — {appointment.patientPhone}
                            <div className={styles.meta}>
                              {dayjs(appointment.slot.date).format("MMM D, YYYY")} at {" "}
                              {appointment.segmentStartTime} - {appointment.segmentEndTime} (
                              {dayjs(appointment.createdAt).format("MMM D, YYYY HH:mm")})
                            </div>
                          </div>
                          <select
                            value={appointment.status}
                            onChange={(event) =>
                              handleStatusChange(
                                appointment.id,
                                event.target.value as AppointmentStatus,
                              )
                            }
                            disabled={!doctorToken || statusMutation.isPending}
                          >
                            <option value="Scheduled">Scheduled</option>
                            <option value="Completed">Completed</option>
                            <option value="No-show">No-show</option>
                          </select>
                        </div>
                      </li>
                    ))}
                  </ul>
                </>
              )}

              {sortedAppointments.length === 0 && <p>No appointments yet.</p>}
            </>
          )}
        </div>
      </div>
    </section>
  );
};

export default DoctorDashboardPage;
