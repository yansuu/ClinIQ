import dotenv from "dotenv";

dotenv.config();

const rawPort = process.env.PORT ?? "4000";

export const config = {
  port: Number.parseInt(rawPort, 10) || 4000,
  doctorToken: process.env.DOCTOR_ACCESS_TOKEN ?? "doctor-secret",
  corsOrigin: process.env.CORS_ORIGIN ?? "*",
};
