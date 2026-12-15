import { randomUUID } from "node:crypto";
import type { NextFunction, Request, Response } from "express";

/**
 * Assigns a correlation id to every request and echoes it on `X-Request-Id`.
 * Never trusts unbounded client headers; accepts short safe ids or generates one.
 */
const SAFE_REQUEST_ID = /^[a-zA-Z0-9_-]{8,64}$/;

export function requestIdMiddleware(
  req: Request,
  res: Response,
  next: NextFunction
) {
  const incoming = req.get("X-Request-Id");
  const requestId =
    typeof incoming === "string" && SAFE_REQUEST_ID.test(incoming)
      ? incoming
      : `req_${randomUUID()}`;

  res.locals.requestId = requestId;
  res.setHeader("X-Request-Id", requestId);
  next();
}
