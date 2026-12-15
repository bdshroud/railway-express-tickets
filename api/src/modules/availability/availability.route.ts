import { Router } from "express";

import availabilityController from "./availability.controller.ts";

export const availabilityRouter = Router({ mergeParams: true });

availabilityRouter.get("/", availabilityController.getTrainAvailability);
