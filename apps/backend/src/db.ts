import { AvailabilitySlot, Appointment } from "@cliniq/shared";
import dayjs from "dayjs";
import fs from "node:fs";
import path from "node:path";

export type DatabaseSchema = {
  availability: AvailabilitySlot[];
  appointments: Appointment[];
};

const defaultData: DatabaseSchema = {
  availability: [],
  appointments: [],
};

const dataDir = path.resolve(process.cwd(), "data");
const dataFile = path.join(dataDir, "db.json");

const ensureDataDirectory = () => {
  if (!fs.existsSync(dataDir)) {
    fs.mkdirSync(dataDir, { recursive: true });
  }
};

const cloneDefault = () => JSON.parse(JSON.stringify(defaultData)) as DatabaseSchema;

const readFromDisk = (): DatabaseSchema => {
  ensureDataDirectory();

  if (!fs.existsSync(dataFile)) {
    const initial = cloneDefault();
    fs.writeFileSync(dataFile, JSON.stringify(initial, null, 2), "utf-8");
    return initial;
  }

  try {
    const fileContents = fs.readFileSync(dataFile, "utf-8");
    const parsed = JSON.parse(fileContents) as Partial<DatabaseSchema>;
    const availability = parsed.availability ?? [];
    const appointments = (parsed.appointments ?? []).map((appointment) => {
      const slot = availability.find((item) => item.id === appointment.slotId);
      const fallbackStart = slot?.startTime ?? "00:00";
      const fallbackEnd = slot?.endTime ?? fallbackStart;

      return {
        ...appointment,
        segmentStartTime: appointment.segmentStartTime ?? fallbackStart,
        segmentEndTime:
          appointment.segmentEndTime ??
          dayjs(`${slot?.date ?? "2000-01-01"} ${fallbackStart}`)
            .add(30, "minute")
            .format("HH:mm"),
      };
    });

    return {
      availability,
      appointments,
    };
  } catch (error) {
    console.error("Failed to read database file. Recreating from defaults.", error);
    return cloneDefault();
  }
};

const writeToDisk = (data: DatabaseSchema) => {
  ensureDataDirectory();
  fs.writeFileSync(dataFile, JSON.stringify(data, null, 2), "utf-8");
};

export const db = {
  data: readFromDisk(),
  async read() {
    this.data = readFromDisk();
  },
  async write() {
    writeToDisk(this.data);
  },
};

export const resetDatabase = async () => {
  db.data = cloneDefault();
  await db.write();
};
