import { randomUUID } from "node:crypto";
import type { Response } from "express";

export interface ErrorIssue {
  path: string;
  code: string;
  message: string;
}

export interface ErrorOptions {
  issues?: ErrorIssue[];
  details?: Record<string, unknown>;
}

export function getRequestId(res: Response): string {
  const existing = res.locals.requestId;
  if (typeof existing === "string" && existing.length > 0) {
    return existing;
  }

  const generated = `req_${randomUUID()}`;
  res.locals.requestId = generated;
  return generated;
}

/**
 * Sends the API error envelope defined in `docs/api/API_DESIGN.md`:
 * `{ error: { code, message, requestId, issues?, details? } }`.
 */
export function sendError(
  res: Response,
  status: number,
  code: string,
  message: string,
  options?: ErrorOptions
) {
  const requestId = getRequestId(res);
  res.setHeader("X-Request-Id", requestId);
  res.status(status).json({
    error: {
      code,
      message,
      requestId,
      ...(options?.issues && options.issues.length > 0
        ? { issues: options.issues }
        : {}),
      ...(options?.details ? { details: options.details } : {}),
    },
  });
}
