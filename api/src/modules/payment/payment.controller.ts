import type { Request, Response } from "express";

import { getRequestId, sendError } from "../../lib/http-error.ts";
import { isRole } from "../../lib/roles.ts";
import { OBJECT_ID_PATTERN } from "../../platform/contracts/constants.ts";
import { logEvent } from "../../platform/logging/logger.ts";
import { toPublicPayment } from "./payment.presenter.ts";
import paymentService from "./payment.service.ts";

const clientBaseUrl = () =>
  process.env.CLIENT_HOST_URL?.trim() || "http://localhost:3000";

const getAllPayments = async (_req: Request, res: Response) => {
  const payments = await paymentService.loadAllPayments();
  res.setHeader("Cache-Control", "no-store");
  res.send({
    data: payments.map(toPublicPayment),
  });
};

const initPayment = async (req: Request, res: Response) => {
  const requestId = getRequestId(res);
  const body =
    typeof req.body === "object" && req.body !== null && !Array.isArray(req.body)
      ? (req.body as Record<string, unknown>)
      : {};

  const unknownField = Object.keys(body).find((key) => key !== "bookingId");
  if (unknownField) {
    sendError(res, 400, "VALIDATION_ERROR", `Unknown field: ${unknownField}.`);
    return;
  }

  const bookingId = body.bookingId;
  if (typeof bookingId !== "string" || !OBJECT_ID_PATTERN.test(bookingId)) {
    sendError(res, 400, "VALIDATION_ERROR", "A valid bookingId is required.");
    return;
  }

  // Identity, role, and profile always come from the verified session.
  const session = res.locals.session as
    | {
        user?: {
          id?: unknown;
          role?: unknown;
          name?: unknown;
          email?: unknown;
        };
      }
    | undefined;
  const userId =
    typeof session?.user?.id === "string" ? session.user.id : null;
  const role = session?.user?.role;

  if (!userId || !isRole(role)) {
    sendError(res, 401, "UNAUTHENTICATED", "Authentication required.");
    return;
  }

  const result = await paymentService.initPayment(
    bookingId,
    {
      userId,
      role,
      name: typeof session?.user?.name === "string" ? session.user.name : null,
      email:
        typeof session?.user?.email === "string" ? session.user.email : null,
    },
    requestId
  );

  switch (result.status) {
    case "ready":
      res.send({ success: true, url: result.gatewayUrl });
      return;

    case "not_found":
      sendError(res, 404, "NOT_FOUND", "Booking not found.");
      return;

    case "booking_not_payable":
      sendError(
        res,
        409,
        "BOOKING_NOT_PAYABLE",
        `Booking is ${result.bookingStatus} and cannot be paid again.`
      );
      return;

    case "train_not_found":
      sendError(res, 404, "NOT_FOUND", "Train not found.");
      return;

    case "misconfigured":
      sendError(
        res,
        503,
        "PAYMENT_UNAVAILABLE",
        "Payments are temporarily unavailable. Please try again later."
      );
      return;

    case "provider_error":
      sendError(
        res,
        502,
        "UPSTREAM_UNAVAILABLE",
        "The payment provider is unavailable. Please try again."
      );
      return;
  }
};

function parseBodyObject(req: Request): Record<string, unknown> {
  return typeof req.body === "object" &&
    req.body !== null &&
    !Array.isArray(req.body)
    ? (req.body as Record<string, unknown>)
    : {};
}

/** Browser-facing SSLCommerz success redirect target (`success_url`). */
const completePayment = async (req: Request, res: Response) => {
  const requestId = getRequestId(res);
  const body = parseBodyObject(req);

  logEvent("info", "payment_callback_received", requestId, {
    channel: "success_redirect",
    hasTranId: typeof body.tran_id === "string",
  });

  const result = await paymentService.completePayment(body, {
    requestId,
    requireSignedOrValidated: true,
  });

  if (result.outcome === "CONFIRMED") {
    res.redirect(
      303,
      `${clientBaseUrl()}/payment/success?bookingId=${encodeURIComponent(result.bookingId)}`
    );
    return;
  }

  if (result.outcome === "PAID_UNCONFIRMED") {
    res.redirect(
      303,
      `${clientBaseUrl()}/payment/refund-notice?bookingId=${encodeURIComponent(result.bookingId)}`
    );
    return;
  }

  res.redirect(303, `${clientBaseUrl()}/payment/failure`);
};

/** Browser-facing SSLCommerz failure redirect target (`fail_url`). */
const failPayment = (req: Request, res: Response) => {
  const requestId = getRequestId(res);
  const body = parseBodyObject(req);
  logEvent("info", "payment_callback_received", requestId, {
    channel: "failure_redirect",
    outcome: "NO_OP",
    hasTranId: typeof body.tran_id === "string",
  });
  res.redirect(303, `${clientBaseUrl()}/payment/failure`);
};

/** Browser-facing SSLCommerz cancel redirect target (`cancel_url`). */
const cancelPayment = (req: Request, res: Response) => {
  const requestId = getRequestId(res);
  const body = parseBodyObject(req);
  logEvent("info", "payment_callback_received", requestId, {
    channel: "cancel_redirect",
    outcome: "NO_OP",
    hasTranId: typeof body.tran_id === "string",
  });
  res.redirect(303, `${clientBaseUrl()}/payment/cancel`);
};

/** Server-to-server SSLCommerz IPN handler (`POST /payments/sslcommerz/ipn` & `/ipn`). */
const receiveIpn = async (req: Request, res: Response) => {
  const requestId = getRequestId(res);
  const body = parseBodyObject(req);

  logEvent("info", "payment_callback_received", requestId, {
    channel: "ipn",
    hasTranId: typeof body.tran_id === "string",
  });

  const result = await paymentService.completePayment(body, {
    requestId,
    requireSignedOrValidated: true,
  });

  if (result.status === "verification_failed") {
    sendError(
      res,
      401,
      "PROVIDER_VERIFICATION_FAILED",
      "Provider verification failed."
    );
    return;
  }

  res.status(200).json({
    received: true,
    duplicate: "duplicate" in result ? result.duplicate : false,
    outcome: result.outcome,
  });
};

/**
 * OpenAPI browser-return JSON callback (`POST /payments/sslcommerz/callback`).
 * Shares the same verified, idempotent operation as IPN and adds `clientResultPath`.
 */
const receiveCallback = async (req: Request, res: Response) => {
  const requestId = getRequestId(res);
  const body = parseBodyObject(req);

  logEvent("info", "payment_callback_received", requestId, {
    channel: "callback",
    hasTranId: typeof body.tran_id === "string",
  });

  const result = await paymentService.completePayment(body, {
    requestId,
    requireSignedOrValidated: true,
  });

  if (result.status === "verification_failed") {
    sendError(
      res,
      401,
      "PROVIDER_VERIFICATION_FAILED",
      "Provider verification failed."
    );
    return;
  }

  let clientResultPath = "/payment/failure";
  if (result.outcome === "CONFIRMED") {
    clientResultPath = `/payment/success?bookingId=${encodeURIComponent(result.bookingId)}`;
  } else if (result.outcome === "PAID_UNCONFIRMED") {
    clientResultPath = `/payment/refund-notice?bookingId=${encodeURIComponent(result.bookingId)}`;
  }

  res.status(200).json({
    received: true,
    duplicate: "duplicate" in result ? result.duplicate : false,
    outcome: result.outcome,
    clientResultPath,
  });
};

export default {
  getAllPayments,
  initPayment,
  completePayment,
  failPayment,
  cancelPayment,
  receiveIpn,
  receiveCallback,
};
