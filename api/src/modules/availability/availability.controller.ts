import type { Request, Response } from "express";

import { sendError } from "../../lib/http-error.ts";
import { OBJECT_ID_PATTERN } from "../../platform/contracts/constants.ts";
import availabilityService from "./availability.service.ts";

const getTrainAvailability = async (req: Request, res: Response) => {
  const trainId = req.params.trainId;
  if (typeof trainId !== "string" || !OBJECT_ID_PATTERN.test(trainId)) {
    sendError(
      res,
      400,
      "INVALID_REQUEST",
      "trainId must be a valid 24-character hexadecimal id."
    );
    return;
  }

  const snapshot = await availabilityService.getTrainAvailability(trainId);
  if (!snapshot) {
    sendError(res, 404, "NOT_FOUND", "Train not found.");
    return;
  }

  // Availability is derived live and never cached (SYSTEM_ARCHITECTURE AD-006).
  res.setHeader("Cache-Control", "no-store");
  res.json(snapshot);
};

export default {
  getTrainAvailability,
};
