import { fromNodeHeaders } from "better-auth/node";
import type { NextFunction, Request, Response } from "express";

import { auth } from "../lib/auth.ts";
import { getRequestId, sendError } from "../lib/http-error.ts";
import { isRole, type Role } from "../lib/roles.ts";
import { logEvent } from "../platform/logging/logger.ts";

export interface SessionPayload {
  user?: {
    id?: unknown;
    role?: unknown;
    name?: unknown;
    email?: unknown;
  };
}

export type SessionResolver = (
  req: Request
) => Promise<SessionPayload | null | undefined>;

let sessionResolver: SessionResolver = (req) =>
  auth.api.getSession({
    headers: fromNodeHeaders(req.headers),
  });

/** Allows integration/contract tests to inject a deterministic session resolver. */
export function setSessionResolver(resolver: SessionResolver): void {
  sessionResolver = resolver;
}

export function resetSessionResolver(): void {
  sessionResolver = (req) =>
    auth.api.getSession({
      headers: fromNodeHeaders(req.headers),
    });
}

/**
 * Resolves the Better Auth session from the request cookies and allows the
 * request only when the persisted (server-owned) role is one of `allowed`.
 *
 * Never reads a role from headers, body, or query parameters.
 */
export function requireRole(...allowed: Role[]) {
  return async (req: Request, res: Response, next: NextFunction) => {
    try {
      const requestId = getRequestId(res);
      const session = await sessionResolver(req);

      if (!session?.user) {
        logEvent("warn", "access_denied", requestId, {
          reason: "UNAUTHENTICATED",
          method: req.method,
          path: req.originalUrl,
        });
        sendError(res, 401, "UNAUTHENTICATED", "Authentication required.");
        return;
      }

      const role = session.user.role;
      if (!isRole(role) || !allowed.includes(role)) {
        logEvent("warn", "access_denied", requestId, {
          reason: "FORBIDDEN",
          method: req.method,
          path: req.originalUrl,
          role: typeof role === "string" ? role : "unknown",
        });
        sendError(
          res,
          403,
          "FORBIDDEN",
          "You do not have permission to perform this action."
        );
        return;
      }

      res.locals.session = session;
      next();
    } catch (error) {
      next(error);
    }
  };
}
