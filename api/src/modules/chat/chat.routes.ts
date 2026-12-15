import { Router } from "express";

import { requireRole } from "../../middleware/require-role.ts";
import chatController from "./chat.controller.ts";

export const chatRouter = Router();

// The assistant is part of the signed-in dashboard. Session identity is used
// for scoped booking/payment lookups and is never read from the request body.
chatRouter.post(
  "/general",
  requireRole("PASSENGER", "OPERATOR", "ADMIN"),
  chatController.postGeneral
);
