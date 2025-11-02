import cors from "cors";
import express from "express";
import doctorRouter from "./routes/doctorRoutes";
import publicRouter from "./routes/publicRoutes";
import { errorHandler } from "./middleware/errorHandler";
import { requireDoctorToken } from "./middleware/requireDoctorToken";
import { config } from "./config";

export const app = express();

app.use(
  cors({
    origin: config.corsOrigin === "*" ? undefined : config.corsOrigin,
  }),
);
app.use(express.json());

app.get("/health", (_req, res) => res.json({ status: "ok" }));

app.use("/api/public", publicRouter);
app.use("/api/doctor", requireDoctorToken, doctorRouter);

app.use(errorHandler);
