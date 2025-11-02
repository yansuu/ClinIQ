import { NextFunction, Request, Response } from "express";
import { config } from "../config";

export const requireDoctorToken = (req: Request, res: Response, next: NextFunction) => {
  const token = req.header("x-cliniq-admin-token");

  if (!token || token !== config.doctorToken) {
    return res.status(401).json({ message: "Unauthorized" });
  }

  return next();
};
