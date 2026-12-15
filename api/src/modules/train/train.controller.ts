import type { Request, Response } from "express";

import { sendError, type ErrorIssue } from "../../lib/http-error.ts";
import {
  CURRENCY_BDT,
  isValidYmdDate,
  OBJECT_ID_PATTERN,
  TIME_24H_PATTERN,
} from "../../platform/contracts/constants.ts";
import { toPublicTrainDetail, toPublicTrainSummary } from "./train.presenter.ts";
import trainService, {
  isTrainSort,
  TRAIN_SORT_OPTIONS,
  type TrainUpdate,
} from "./train.service.ts";
import type { NewTrain } from "./train.model.ts";

const DEFAULT_PAGE_SIZE = 20;
const MAX_PAGE_SIZE = 100;

const ALLOWED_TRAIN_FIELDS = new Set([
  "name",
  "number",
  "origin",
  "destination",
  "departureTime",
  "arrivalTime",
  "fare",
]);

type ValidationResult =
  | { ok: true; value: NewTrain }
  | { ok: false; message: string; issues: ErrorIssue[] };

type TextResult = { ok: true; value: string } | { ok: false; error: string };

function text(value: unknown, label: string, maxLength: number): TextResult {
  if (typeof value !== "string" || value.trim().length === 0) {
    return { ok: false, error: `${label} is required.` };
  }
  if (value.trim().length > maxLength) {
    return {
      ok: false,
      error: `${label} must be ${maxLength} characters or fewer.`,
    };
  }
  return { ok: true, value: value.trim() };
}

function validateFareObject(
  fare: unknown
): { ok: true; value: { amountMinor: number; currency: "BDT" } } | { ok: false; message: string } {
  if (typeof fare !== "object" || fare === null || Array.isArray(fare)) {
    return { ok: false, message: "Fare must include amountMinor and currency." };
  }

  const fareObj = fare as Record<string, unknown>;
  const extraFareKey = Object.keys(fareObj).find(
    (key) => key !== "amountMinor" && key !== "currency"
  );
  if (extraFareKey) {
    return { ok: false, message: `Unknown fare field: ${extraFareKey}.` };
  }

  const { amountMinor, currency } = fareObj;
  if (
    typeof amountMinor !== "number" ||
    !Number.isSafeInteger(amountMinor) ||
    amountMinor <= 0
  ) {
    return { ok: false, message: "Fare amountMinor must be a positive integer." };
  }

  if (currency !== CURRENCY_BDT) {
    return { ok: false, message: "Fare currency must be BDT." };
  }

  return { ok: true, value: { amountMinor, currency: CURRENCY_BDT } };
}

function validateTrain(body: Record<string, unknown>): ValidationResult {
  const unknownField = Object.keys(body).find(
    (field) => !ALLOWED_TRAIN_FIELDS.has(field)
  );
  if (unknownField) {
    return {
      ok: false,
      message: `Unknown field: ${unknownField}.`,
      issues: [
        {
          path: unknownField,
          code: "UNRECOGNIZED_KEY",
          message: `Unknown field: ${unknownField}.`,
        },
      ],
    };
  }

  const name = text(body.name, "Train name", 80);
  if (!name.ok) {
    return {
      ok: false,
      message: name.error,
      issues: [{ path: "name", code: "VALIDATION_ERROR", message: name.error }],
    };
  }

  const number = text(body.number, "Train number", 40);
  if (!number.ok) {
    return {
      ok: false,
      message: number.error,
      issues: [{ path: "number", code: "VALIDATION_ERROR", message: number.error }],
    };
  }

  const origin = text(body.origin, "Origin", 80);
  if (!origin.ok) {
    return {
      ok: false,
      message: origin.error,
      issues: [{ path: "origin", code: "VALIDATION_ERROR", message: origin.error }],
    };
  }

  const destination = text(body.destination, "Destination", 80);
  if (!destination.ok) {
    return {
      ok: false,
      message: destination.error,
      issues: [
        { path: "destination", code: "VALIDATION_ERROR", message: destination.error },
      ],
    };
  }

  if (
    typeof body.departureTime !== "string" ||
    !TIME_24H_PATTERN.test(body.departureTime)
  ) {
    const message = "Departure time must use HH:mm (24-hour).";
    return {
      ok: false,
      message,
      issues: [{ path: "departureTime", code: "INVALID_TIME", message }],
    };
  }

  if (
    typeof body.arrivalTime !== "string" ||
    !TIME_24H_PATTERN.test(body.arrivalTime)
  ) {
    const message = "Arrival time must use HH:mm (24-hour).";
    return {
      ok: false,
      message,
      issues: [{ path: "arrivalTime", code: "INVALID_TIME", message }],
    };
  }

  const fare = validateFareObject(body.fare);
  if (!fare.ok) {
    return {
      ok: false,
      message: fare.message,
      issues: [{ path: "fare", code: "INVALID_FARE", message: fare.message }],
    };
  }

  return {
    ok: true,
    value: {
      name: name.value,
      number: number.value,
      origin: origin.value,
      destination: destination.value,
      departureTime: body.departureTime,
      arrivalTime: body.arrivalTime,
      fare: fare.value,
    },
  };
}

type UpdateValidationResult =
  | { ok: true; value: TrainUpdate }
  | { ok: false; message: string; issues: ErrorIssue[] };

/**
 * Validates a partial staff update. Unknown fields are rejected so clients
 * cannot attempt mass assignment.
 */
function validateTrainUpdate(
  body: Record<string, unknown>
): UpdateValidationResult {
  const unknownField = Object.keys(body).find(
    (field) => !ALLOWED_TRAIN_FIELDS.has(field)
  );
  if (unknownField) {
    return {
      ok: false,
      message: `Unknown field: ${unknownField}.`,
      issues: [
        {
          path: unknownField,
          code: "UNRECOGNIZED_KEY",
          message: `Unknown field: ${unknownField}.`,
        },
      ],
    };
  }

  const value: TrainUpdate = {};
  const textFields = [
    ["name", "Train name", 80],
    ["number", "Train number", 40],
    ["origin", "Origin", 80],
    ["destination", "Destination", 80],
  ] as const;

  for (const [key, label, maxLength] of textFields) {
    if (!(key in body)) continue;
    const parsed = text(body[key], label, maxLength);
    if (!parsed.ok) {
      return {
        ok: false,
        message: parsed.error,
        issues: [{ path: key, code: "VALIDATION_ERROR", message: parsed.error }],
      };
    }
    value[key] = parsed.value;
  }

  if ("departureTime" in body) {
    if (
      typeof body.departureTime !== "string" ||
      !TIME_24H_PATTERN.test(body.departureTime)
    ) {
      const message = "Departure time must use HH:mm (24-hour).";
      return {
        ok: false,
        message,
        issues: [{ path: "departureTime", code: "INVALID_TIME", message }],
      };
    }
    value.departureTime = body.departureTime;
  }

  if ("arrivalTime" in body) {
    if (
      typeof body.arrivalTime !== "string" ||
      !TIME_24H_PATTERN.test(body.arrivalTime)
    ) {
      const message = "Arrival time must use HH:mm (24-hour).";
      return {
        ok: false,
        message,
        issues: [{ path: "arrivalTime", code: "INVALID_TIME", message }],
      };
    }
    value.arrivalTime = body.arrivalTime;
  }

  if ("fare" in body) {
    const fare = validateFareObject(body.fare);
    if (!fare.ok) {
      return {
        ok: false,
        message: fare.message,
        issues: [{ path: "fare", code: "INVALID_FARE", message: fare.message }],
      };
    }
    value.fare = fare.value;
  }

  if (Object.keys(value).length === 0) {
    const message = "Provide at least one field to update.";
    return {
      ok: false,
      message,
      issues: [{ path: "", code: "EMPTY_UPDATE", message }],
    };
  }

  return { ok: true, value };
}

const queryText = (value: unknown) =>
  typeof value === "string" && value.trim().length > 0
    ? value.trim()
    : null;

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

const getAllTrains = async (req: Request, res: Response) => {
  const originValue = req.query.origin;
  const destinationValue = req.query.destination;
  const departureDateValue = req.query.departureDate;
  const sortValue = req.query.sort;

  if (
    (originValue !== undefined && typeof originValue !== "string") ||
    (destinationValue !== undefined && typeof destinationValue !== "string") ||
    (departureDateValue !== undefined && typeof departureDateValue !== "string")
  ) {
    sendError(
      res,
      400,
      "VALIDATION_ERROR",
      "origin, destination, and departureDate must be strings."
    );
    return;
  }

  const origin = queryText(originValue);
  const destination = queryText(destinationValue);
  const departureDate = queryText(departureDateValue);

  if (departureDate && !isValidYmdDate(departureDate)) {
    sendError(
      res,
      400,
      "VALIDATION_ERROR",
      "departureDate must use YYYY-MM-DD format."
    );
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

  const sort = sortValue === undefined ? "departureTime:asc" : sortValue;
  if (!isTrainSort(sort)) {
    sendError(res, 400, "VALIDATION_ERROR", "Unsupported sort value.", {
      details: { allowedValues: [...TRAIN_SORT_OPTIONS] },
    });
    return;
  }

  const { trains, totalItems } = await trainService.loadTrains({
    ...(origin ? { origin } : {}),
    ...(destination ? { destination } : {}),
    ...(departureDate ? { departureDate } : {}),
    page,
    pageSize,
    sort,
  });

  const totalPages = Math.ceil(totalItems / pageSize);

  res.setHeader("Cache-Control", "no-store");
  res.send({
    data: trains.map(toPublicTrainSummary),
    pagination: {
      page,
      pageSize,
      totalItems,
      totalPages,
      hasNext: page < totalPages,
    },
  });
};

const createTrain = async (req: Request, res: Response) => {
  const body = req.body;
  if (typeof body !== "object" || body === null || Array.isArray(body)) {
    sendError(res, 400, "VALIDATION_ERROR", "Request body must be a JSON object.");
    return;
  }

  // Capacity and confirmedCount are server-owned (BINV-001).
  if ("capacity" in body || "confirmedCount" in body) {
    sendError(
      res,
      403,
      "CAPACITY_CHANGE_FORBIDDEN",
      "Train capacity is fixed at 100 and cannot be set or changed."
    );
    return;
  }

  const validated = validateTrain(body as Record<string, unknown>);
  if (!validated.ok) {
    sendError(res, 400, "VALIDATION_ERROR", validated.message, {
      issues: validated.issues,
    });
    return;
  }

  const session = res.locals.session as
    | { user?: { id?: unknown } }
    | undefined;
  const createdBy =
    typeof session?.user?.id === "string" ? session.user.id : null;

  if (!createdBy) {
    sendError(res, 401, "UNAUTHENTICATED", "Authentication required.");
    return;
  }

  const train = await trainService.createTrain(validated.value, createdBy);
  res.status(201).json({ data: toPublicTrainDetail(train) });
};

const getTrain = async (req: Request, res: Response) => {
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

  const train = await trainService.loadTrainById(trainId);
  if (!train) {
    sendError(res, 404, "NOT_FOUND", "Train not found.");
    return;
  }

  res.setHeader("Cache-Control", "no-store");
  res.json({ data: toPublicTrainDetail(train) });
};

const updateTrain = async (req: Request, res: Response) => {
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

  const body = req.body;
  if (typeof body !== "object" || body === null || Array.isArray(body)) {
    sendError(res, 400, "VALIDATION_ERROR", "Request body must be a JSON object.");
    return;
  }

  // Capacity and confirmedCount are server-owned (BINV-001, PERM-008).
  if ("capacity" in body || "confirmedCount" in body) {
    sendError(
      res,
      403,
      "CAPACITY_CHANGE_FORBIDDEN",
      "Train capacity is fixed at 100 and cannot be set or changed."
    );
    return;
  }

  const validated = validateTrainUpdate(body as Record<string, unknown>);
  if (!validated.ok) {
    sendError(res, 400, "VALIDATION_ERROR", validated.message, {
      issues: validated.issues,
    });
    return;
  }

  const train = await trainService.updateTrain(trainId, validated.value);
  if (!train) {
    sendError(res, 404, "NOT_FOUND", "Train not found.");
    return;
  }

  res.json({ data: toPublicTrainDetail(train) });
};

export default {
  getAllTrains,
  getTrain,
  createTrain,
  updateTrain,
};
