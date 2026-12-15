import type { Request, Response } from "express";

import { getRequestId, sendError, type ErrorIssue } from "../../lib/http-error.ts";
import { isRole } from "../../lib/roles.ts";
import {
  isValidYmdDate,
  OBJECT_ID_PATTERN,
} from "../../platform/contracts/constants.ts";
import { logEvent } from "../../platform/logging/logger.ts";
import { BOOKING_STATUSES, type BookingStatus } from "./booking.model.ts";
import { toPublicBooking } from "./booking.presenter.ts";
import bookingService, {
  BOOKING_SORT_OPTIONS,
  isBookingSort,
  isValidIdempotencyKey,
} from "./booking.service.ts";

const ALLOWED_FIELDS = new Set(["trainId", "quantity", "passengerNames"]);

type ValidationResult =
  | {
      ok: true;
      value: {
        trainId: string;
        quantity: number;
        passengerNames: string[];
      };
    }
  | {
      ok: false;
      code: "INVALID_REQUEST" | "VALIDATION_ERROR";
      message: string;
      issues: ErrorIssue[];
    };

function validateBody(body: Record<string, unknown>): ValidationResult {
  const unknownField = Object.keys(body).find(
    (field) => !ALLOWED_FIELDS.has(field)
  );
  if (unknownField) {
    const message = `Unknown field: ${unknownField}.`;
    return {
      ok: false,
      code: "VALIDATION_ERROR",
      message,
      issues: [{ path: unknownField, code: "UNRECOGNIZED_KEY", message }],
    };
  }

  const { trainId, quantity, passengerNames } = body;

  if (typeof trainId !== "string" || !OBJECT_ID_PATTERN.test(trainId)) {
    const message = "trainId must be a valid 24-character hexadecimal id.";
    return {
      ok: false,
      code: "INVALID_REQUEST",
      message,
      issues: [{ path: "trainId", code: "INVALID_ID", message }],
    };
  }

  if (
    typeof quantity !== "number" ||
    !Number.isSafeInteger(quantity) ||
    quantity < 1 ||
    quantity > 100
  ) {
    const message = "Quantity must be an integer between 1 and 100.";
    return {
      ok: false,
      code: "VALIDATION_ERROR",
      message,
      issues: [{ path: "quantity", code: "INVALID_RANGE", message }],
    };
  }

  if (!Array.isArray(passengerNames)) {
    const message = "passengerNames must be an array of passenger names.";
    return {
      ok: false,
      code: "VALIDATION_ERROR",
      message,
      issues: [{ path: "passengerNames", code: "INVALID_TYPE", message }],
    };
  }

  if (passengerNames.length !== quantity) {
    const message = "Passenger name count must equal ticket quantity.";
    return {
      ok: false,
      code: "VALIDATION_ERROR",
      message,
      issues: [{ path: "passengerNames", code: "COUNT_MISMATCH", message }],
    };
  }

  const names: string[] = [];
  for (let i = 0; i < passengerNames.length; i++) {
    const name = passengerNames[i];
    if (typeof name !== "string" || name.trim().length === 0) {
      const message = "Each passenger name must be a non-empty string.";
      return {
        ok: false,
        code: "VALIDATION_ERROR",
        message,
        issues: [
          { path: `passengerNames.${i}`, code: "INVALID_STRING", message },
        ],
      };
    }
    names.push(name.trim());
  }

  return {
    ok: true,
    value: { trainId, quantity, passengerNames: names },
  };
}

const createBooking = async (req: Request, res: Response) => {
  const requestId = getRequestId(res);
  const idempotencyKey = req.get("Idempotency-Key");
  if (!isValidIdempotencyKey(idempotencyKey)) {
    logEvent("warn", "booking_submission_rejected", requestId, {
      reason: "INVALID_IDEMPOTENCY_KEY",
    });
    sendError(
      res,
      400,
      "VALIDATION_ERROR",
      "Idempotency-Key header must be a UUIDv4.",
      {
        issues: [
          {
            path: "Idempotency-Key",
            code: "INVALID_IDEMPOTENCY_KEY",
            message: "Idempotency-Key header must be a UUIDv4.",
          },
        ],
      }
    );
    return;
  }

  const body = req.body;
  if (typeof body !== "object" || body === null || Array.isArray(body)) {
    logEvent("warn", "booking_submission_rejected", requestId, {
      reason: "INVALID_BODY",
    });
    sendError(res, 400, "VALIDATION_ERROR", "Request body must be a JSON object.");
    return;
  }

  const validated = validateBody(body as Record<string, unknown>);
  if (!validated.ok) {
    logEvent("warn", "booking_submission_rejected", requestId, {
      reason: validated.code,
    });
    sendError(res, 400, validated.code, validated.message, {
      issues: validated.issues,
    });
    return;
  }

  // Ownership always comes from the verified session, never the request body.
  const session = res.locals.session as
    | { user?: { id?: unknown } }
    | undefined;
  const userId =
    typeof session?.user?.id === "string" ? session.user.id : null;

  if (!userId) {
    sendError(res, 401, "UNAUTHENTICATED", "Authentication required.");
    return;
  }

  const result = await bookingService.createBooking({
    userId,
    trainId: validated.value.trainId,
    quantity: validated.value.quantity,
    tickets: validated.value.passengerNames.map((passengerName) => ({
      passengerName,
    })),
    idempotencyKey,
  });

  switch (result.status) {
    case "created":
      logEvent("info", "booking_submission_accepted", requestId, {
        bookingId: result.booking._id.toHexString(),
        trainId: validated.value.trainId,
        quantity: validated.value.quantity,
        replayed: false,
      });
      res.status(201).json({ booking: toPublicBooking(result.booking) });
      return;

    case "replayed":
      logEvent("info", "booking_submission_accepted", requestId, {
        bookingId: result.booking._id.toHexString(),
        trainId: validated.value.trainId,
        quantity: validated.value.quantity,
        replayed: true,
      });
      res.setHeader("Idempotency-Replayed", "true");
      res.status(201).json({ booking: toPublicBooking(result.booking) });
      return;

    case "train_not_found":
      logEvent("warn", "booking_submission_rejected", requestId, {
        reason: "TRAIN_NOT_FOUND",
        trainId: validated.value.trainId,
      });
      sendError(res, 404, "NOT_FOUND", "Train not found.");
      return;

    case "quantity_exceeds_availability":
      logEvent("warn", "booking_submission_rejected", requestId, {
        reason: "QUANTITY_EXCEEDS_AVAILABILITY",
        trainId: validated.value.trainId,
        quantity: validated.value.quantity,
        remainingSeats: result.remainingSeats,
      });
      sendError(
        res,
        409,
        "QUANTITY_EXCEEDS_AVAILABILITY",
        `Only ${result.remainingSeats} seat(s) remain. Availability is advisory until payment succeeds.`,
        {
          issues: [
            {
              path: "quantity",
              code: "EXCEEDS_AVAILABILITY",
              message: "Quantity must be between 1 and remaining seats.",
            },
          ],
        }
      );
      return;

    case "idempotency_key_reuse":
      logEvent("warn", "booking_submission_rejected", requestId, {
        reason: "IDEMPOTENCY_KEY_REUSE",
      });
      sendError(
        res,
        409,
        "IDEMPOTENCY_KEY_REUSE",
        "Idempotency key was already used with a different payload."
      );
      return;
  }
};

const DEFAULT_PAGE_SIZE = 20;
const MAX_PAGE_SIZE = 100;

const parsePositiveInteger = (
  value: unknown,
  fallback: number,
  max?: number
): number | null => {
  if (value === undefined) {
    return fallback;
  }

  if (typeof value !== "string" || !/^\d+$/.test(value)) {
    return null;
  }

  const parsed = Number.parseInt(value, 10);
  if (parsed < 1 || (max !== undefined && parsed > max)) {
    return null;
  }

  return parsed;
};

function isBookingStatusValue(value: unknown): value is BookingStatus {
  return (
    typeof value === "string" &&
    (BOOKING_STATUSES as readonly string[]).includes(value)
  );
}

const listBookings = async (req: Request, res: Response) => {
  const requestId = getRequestId(res);
  const session = res.locals.session as
    | { user?: { id?: unknown; role?: unknown } }
    | undefined;
  const userId =
    typeof session?.user?.id === "string" ? session.user.id : null;
  const role = session?.user?.role;

  if (!userId || !isRole(role)) {
    sendError(res, 401, "UNAUTHENTICATED", "Authentication required.");
    return;
  }

  const page = parsePositiveInteger(req.query.page, 1);
  const pageSize = parsePositiveInteger(
    req.query.pageSize,
    DEFAULT_PAGE_SIZE,
    MAX_PAGE_SIZE
  );

  if (page === null || pageSize === null) {
    sendError(
      res,
      400,
      "VALIDATION_ERROR",
      `page must be a positive integer and pageSize must be between 1 and ${MAX_PAGE_SIZE}.`
    );
    return;
  }

  const trainIdValue = req.params.trainId ?? req.query.trainId;
  let trainId: string | undefined;
  if (trainIdValue !== undefined && trainIdValue !== "") {
    if (
      typeof trainIdValue !== "string" ||
      !OBJECT_ID_PATTERN.test(trainIdValue)
    ) {
      sendError(
        res,
        400,
        "VALIDATION_ERROR",
        "trainId must be a valid 24-character hexadecimal id."
      );
      return;
    }
    trainId = trainIdValue;
  }

  const statusValue = req.query.status;
  let status: BookingStatus | undefined;
  if (statusValue !== undefined && statusValue !== "") {
    if (!isBookingStatusValue(statusValue)) {
      sendError(res, 400, "VALIDATION_ERROR", "Unsupported booking status filter.", {
        details: { allowedValues: [...BOOKING_STATUSES] },
      });
      return;
    }
    status = statusValue;
  }

  const fromDateValue = req.query.fromDate;
  let fromDate: string | undefined;
  if (fromDateValue !== undefined && fromDateValue !== "") {
    if (typeof fromDateValue !== "string" || !isValidYmdDate(fromDateValue)) {
      sendError(
        res,
        400,
        "VALIDATION_ERROR",
        "fromDate must use YYYY-MM-DD format."
      );
      return;
    }
    fromDate = fromDateValue;
  }

  const toDateValue = req.query.toDate;
  let toDate: string | undefined;
  if (toDateValue !== undefined && toDateValue !== "") {
    if (typeof toDateValue !== "string" || !isValidYmdDate(toDateValue)) {
      sendError(
        res,
        400,
        "VALIDATION_ERROR",
        "toDate must use YYYY-MM-DD format."
      );
      return;
    }
    toDate = toDateValue;
  }

  const filterUserIdValue = req.query.userId;
  let filterUserId: string | undefined;
  if (filterUserIdValue !== undefined && filterUserIdValue !== "") {
    if (role === "PASSENGER") {
      logEvent("warn", "access_denied", requestId, {
        reason: "PASSENGER_USERID_FILTER_FORBIDDEN",
      });
      sendError(
        res,
        403,
        "FORBIDDEN",
        "You do not have permission to filter bookings by userId."
      );
      return;
    }
    if (
      typeof filterUserIdValue !== "string" ||
      filterUserIdValue.trim().length === 0
    ) {
      sendError(res, 400, "VALIDATION_ERROR", "userId must be a non-empty string.");
      return;
    }
    filterUserId = filterUserIdValue.trim();
  }

  const sortValue = req.query.sort;
  const sort = sortValue === undefined ? "createdAt:desc" : sortValue;
  if (!isBookingSort(sort)) {
    sendError(res, 400, "VALIDATION_ERROR", "Unsupported sort value.", {
      details: { allowedValues: [...BOOKING_SORT_OPTIONS] },
    });
    return;
  }

  const result = await bookingService.listBookings({
    userId,
    role,
    page,
    pageSize,
    ...(trainId ? { trainId } : {}),
    ...(status ? { status } : {}),
    ...(fromDate ? { fromDate } : {}),
    ...(toDate ? { toDate } : {}),
    ...(filterUserId ? { filterUserId } : {}),
    sort,
  });
  const totalPages = Math.ceil(result.totalItems / pageSize);

  res.setHeader("Cache-Control", "no-store");
  res.json({
    data: result.bookings.map(toPublicBooking),
    pagination: {
      page,
      pageSize,
      totalItems: result.totalItems,
      totalPages,
      hasNext: page < totalPages,
    },
  });
};

const getBooking = async (req: Request, res: Response) => {
  const requestId = getRequestId(res);
  const bookingId = req.params.bookingId;
  if (typeof bookingId !== "string" || !OBJECT_ID_PATTERN.test(bookingId)) {
    sendError(
      res,
      400,
      "INVALID_REQUEST",
      "bookingId must be a valid 24-character hexadecimal id."
    );
    return;
  }

  const session = res.locals.session as
    | { user?: { id?: unknown; role?: unknown } }
    | undefined;
  const userId =
    typeof session?.user?.id === "string" ? session.user.id : null;
  const role = session?.user?.role;

  if (!userId || !isRole(role)) {
    sendError(res, 401, "UNAUTHENTICATED", "Authentication required.");
    return;
  }

  const result = await bookingService.getBooking(bookingId, { userId, role });
  if (result.status === "forbidden_other_owner") {
    logEvent("warn", "access_denied", requestId, {
      reason: "OTHER_PASSENGER_BOOKING",
      bookingId,
    });
    // Return 404 so existence is never exposed (BINV-014).
    sendError(res, 404, "NOT_FOUND", "Booking not found.");
    return;
  }

  if (result.status === "not_found") {
    sendError(res, 404, "NOT_FOUND", "Booking not found.");
    return;
  }

  res.setHeader("Cache-Control", "no-store");
  res.json({ booking: toPublicBooking(result.booking) });
};

export default {
  createBooking,
  listBookings,
  getBooking,
};
