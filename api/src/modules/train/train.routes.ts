import { Router } from "express";

import { requireRole } from "../../middleware/require-role.ts";
import { availabilityRouter } from "../availability/availability.route.ts";
import trainController from "./train.controller.ts";

export const trainRouter = Router();

// Public train search stays open to everyone.
trainRouter.get("/", trainController.getAllTrains);

// Advisory availability read (GET /api/v1/trains/:trainId/availability).
trainRouter.use("/:trainId/availability", availabilityRouter);

// Public single-train catalog read. No session, no confirmedCount.
trainRouter.get("/:trainId", trainController.getTrain);

// PERM-007: Operator and Admin create trains. The creator is taken from the
// session and stored with the train.
trainRouter.post(
  "/",
  requireRole("OPERATOR", "ADMIN"),
  trainController.createTrain
);

// PERM-007: Operator and Admin update schedule fields and fare only.
// Capacity and confirmedCount are rejected by the controller (PERM-008).
trainRouter.patch(
  "/:trainId",
  requireRole("OPERATOR", "ADMIN"),
  trainController.updateTrain
);
