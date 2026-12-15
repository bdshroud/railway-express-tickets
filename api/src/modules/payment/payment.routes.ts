import { Router } from "express";

import { requireRole } from "../../middleware/require-role.ts";
import paymentController from "./payment.controller.ts";

export const paymentRouter = Router();

// PERM-011: payment records are financial data and are visible to Admin only.
paymentRouter.get("/", requireRole("ADMIN"), paymentController.getAllPayments);

// PERM-010: any signed-in session may start a checkout. A Passenger is limited
// to their own booking; Staff may start it for any booking.
paymentRouter.post(
  "/init",
  requireRole("PASSENGER", "OPERATOR", "ADMIN"),
  paymentController.initPayment
);

// Browser redirect endpoints configured on SSLCommerz init.
paymentRouter.post("/success", paymentController.completePayment);
paymentRouter.post("/failure", paymentController.failPayment);
paymentRouter.post("/cancel", paymentController.cancelPayment);

// Server-to-server IPN & OpenAPI provider endpoints.
paymentRouter.post("/ipn", paymentController.receiveIpn);
paymentRouter.post("/sslcommerz/ipn", paymentController.receiveIpn);
paymentRouter.post("/sslcommerz/callback", paymentController.receiveCallback);
