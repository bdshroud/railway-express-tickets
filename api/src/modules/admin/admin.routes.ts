import { Router } from "express";

import { requireRole } from "../../middleware/require-role.ts";
import adminController from "./admin.controller.ts";

export const adminRouter = Router();

// Staff overview: Operator and Admin can already read the underlying trains
// and bookings, so the summary exposes no new data. No writes are performed.
adminRouter.get(
  "/dashboard/summary",
  requireRole("OPERATOR", "ADMIN"),
  adminController.getDashboardSummary
);
