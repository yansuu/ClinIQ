import { useMemo, useState } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import dayjs from "dayjs";
import {
  bookAppointment,
  BookAppointmentPayload,
  fetchPublicAvailability,
} from "../api/client";
import { AvailabilitySegment } from "@cliniq/shared";
import styles from "../styles/BookAppointmentPage.module.css";

const BookAppointmentPage = () => {
  const queryClient = useQueryClient();
  const [formValues, setFormValues] = useState<Omit<BookAppointmentPayload, "slotId" | "startTime">>({
    patientName: "",
    patientPhone: "",
  });
  const [selectedSegmentId, setSelectedSegmentId] = useState<string>("");
  const [feedback, setFeedback] = useState<string | null>(null);

  const availabilityQuery = useQuery({
    queryKey: ["publicAvailability"],
    queryFn: fetchPublicAvailability,
  });

  const mutation = useMutation({
    mutationFn: (payload: BookAppointmentPayload) => bookAppointment(payload),
    onSuccess: (_, variables) => {
      setFeedback("Appointment booked successfully. See you soon!");
      setFormValues({ patientName: "", patientPhone: "" });
      setSelectedSegmentId("");
      queryClient.invalidateQueries({ queryKey: ["publicAvailability"] });
      queryClient.invalidateQueries({ queryKey: ["doctorAppointments"] });
      queryClient.invalidateQueries({ queryKey: ["doctorAvailability"] });
    },
    onError: (error: Error) => {
      setFeedback(error.message);
    },
  });

  const segmentsById = useMemo(() => {
    if (!availabilityQuery.data) {
      return new Map<string, AvailabilitySegment>();
    }

    return new Map(availabilityQuery.data.map((segment) => [segment.id, segment]));
  }, [availabilityQuery.data]);

  const sortedSegments = useMemo(() => {
    if (!availabilityQuery.data) {
      return [];
    }
    return [...availabilityQuery.data].sort((a, b) =>
      dayjs(`${a.date} ${a.startTime}`).valueOf() - dayjs(`${b.date} ${b.startTime}`).valueOf(),
    );
  }, [availabilityQuery.data]);

  const handleSubmit = (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    setFeedback(null);

    if (!selectedSegmentId) {
      setFeedback("Please choose a slot before booking.");
      return;
    }

    const selectedSegment = segmentsById.get(selectedSegmentId);

    if (!selectedSegment) {
      setFeedback("Selected slot is no longer available.");
      return;
    }

    mutation.mutate({
      slotId: selectedSegment.slotId,
      startTime: selectedSegment.startTime,
      patientName: formValues.patientName.trim(),
      patientPhone: formValues.patientPhone.trim(),
    });
  };

  return (
    <section className={styles.wrapper}>
      <h2>Public Booking</h2>
      <p className={styles.subtitle}>
        Choose a slot and provide your contact information. We will confirm instantly.
      </p>

      {availabilityQuery.isLoading ? (
        <p>Loading available slots...</p>
      ) : (
        <form onSubmit={handleSubmit} className={styles.form}>
          <fieldset className={styles.slotList} disabled={mutation.isPending}>
            <legend>Choose an available slot</legend>
            {sortedSegments.length === 0 ? (
              <p>No availability published right now. Please check back later.</p>
            ) : (
              sortedSegments.map((segment) => (
                <label key={segment.id} className={styles.slotOption}>
                  <input
                    type="radio"
                    name="slot"
                    value={segment.id}
                    checked={selectedSegmentId === segment.id}
                    onChange={() => setSelectedSegmentId(segment.id)}
                  />
                  <span>
                    {dayjs(segment.date).format("MMM D, YYYY")} – {segment.startTime} to {segment.endTime}
                  </span>
                </label>
              ))
            )}
          </fieldset>

          <div className={styles.inputGroup}>
            <label htmlFor="patientName">Name</label>
            <input
              id="patientName"
              type="text"
              value={formValues.patientName}
              onChange={(event) =>
                setFormValues((prev) => ({ ...prev, patientName: event.target.value }))
              }
              required
              placeholder="Jane Doe"
            />
          </div>

          <div className={styles.inputGroup}>
            <label htmlFor="patientPhone">Phone number</label>
            <input
              id="patientPhone"
              type="tel"
              value={formValues.patientPhone}
              onChange={(event) =>
                setFormValues((prev) => ({ ...prev, patientPhone: event.target.value }))
              }
              required
              placeholder="+1 555 123 4567"
            />
          </div>

          <button type="submit" disabled={mutation.isPending || sortedSegments.length === 0}>
            {mutation.isPending ? "Booking..." : "Book Appointment"}
          </button>
        </form>
      )}

      {feedback && <p className={styles.feedback}>{feedback}</p>}
    </section>
  );
};

export default BookAppointmentPage;
