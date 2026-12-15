import type { Request, Response } from "express";

import { getRequestId, sendError } from "../../lib/http-error.ts";
import { logEvent } from "../../platform/logging/logger.ts";
import userService from "./user.service.ts";
import { isRole } from "./user.model.ts";

const EMAIL_PATTERN = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
const CREATE_ALLOWED_FIELDS = new Set(["name", "email", "password", "role"]);
const ROLE_ALLOWED_FIELDS = new Set(["role"]);

const listUsers = async (_req: Request, res: Response) => {
  const users = await userService.listUsers();
  res.setHeader("Cache-Control", "no-store");
  res.json({ data: users });
};

const createUser = async (req: Request, res: Response) => {
  const requestId = getRequestId(res);
  const body = req.body;
  if (typeof body !== "object" || body === null || Array.isArray(body)) {
    sendError(res, 400, "VALIDATION_ERROR", "Request body must be a JSON object.");
    return;
  }

  const record = body as Record<string, unknown>;
  const unknownField = Object.keys(record).find(
    (field) => !CREATE_ALLOWED_FIELDS.has(field)
  );
  if (unknownField) {
    sendError(res, 400, "VALIDATION_ERROR", `Unknown field: ${unknownField}.`, {
      issues: [
        {
          path: unknownField,
          code: "UNRECOGNIZED_KEY",
          message: `Unknown field: ${unknownField}.`,
        },
      ],
    });
    return;
  }

  const name = typeof record.name === "string" ? record.name.trim() : "";
  const email =
    typeof record.email === "string" ? record.email.trim().toLowerCase() : "";
  const password = typeof record.password === "string" ? record.password : "";
  const role = record.role;

  if (name.length < 2 || name.length > 80) {
    sendError(
      res,
      400,
      "VALIDATION_ERROR",
      "Name must be between 2 and 80 characters.",
      {
        issues: [
          {
            path: "name",
            code: "INVALID_STRING",
            message: "Name must be between 2 and 80 characters.",
          },
        ],
      }
    );
    return;
  }

  if (!EMAIL_PATTERN.test(email) || email.length > 254) {
    sendError(res, 400, "VALIDATION_ERROR", "Enter a valid email address.", {
      issues: [
        {
          path: "email",
          code: "INVALID_EMAIL",
          message: "Enter a valid email address.",
        },
      ],
    });
    return;
  }

  if (password.length < 8 || password.length > 128) {
    sendError(
      res,
      400,
      "VALIDATION_ERROR",
      "Password must be between 8 and 128 characters.",
      {
        issues: [
          {
            path: "password",
            code: "INVALID_PASSWORD",
            message: "Password must be between 8 and 128 characters.",
          },
        ],
      }
    );
    return;
  }

  if (!isRole(role)) {
    sendError(
      res,
      400,
      "VALIDATION_ERROR",
      "Role must be PASSENGER, OPERATOR, or ADMIN.",
      {
        issues: [
          {
            path: "role",
            code: "INVALID_ENUM_VALUE",
            message: "Role must be PASSENGER, OPERATOR, or ADMIN.",
          },
        ],
      }
    );
    return;
  }

  const result = await userService.createUser({
    name,
    email,
    password,
    role,
  });

  if (result.status === "email_exists") {
    sendError(
      res,
      409,
      "EMAIL_ALREADY_EXISTS",
      "An account already exists with that email address."
    );
    return;
  }

  logEvent("info", "user_created_by_admin", requestId, {
    createdUserId: result.user.id,
    role: result.user.role,
  });
  res.status(201).json({ data: result.user });
};

const changeRole = async (req: Request, res: Response) => {
  const requestId = getRequestId(res);
  const userId = req.params.userId;
  if (typeof userId !== "string" || userId.trim().length === 0) {
    sendError(res, 400, "INVALID_REQUEST", "Invalid user id.");
    return;
  }

  const body = req.body;
  if (typeof body !== "object" || body === null || Array.isArray(body)) {
    sendError(res, 400, "VALIDATION_ERROR", "Request body must be a JSON object.");
    return;
  }

  const record = body as Record<string, unknown>;
  const unknownField = Object.keys(record).find(
    (field) => !ROLE_ALLOWED_FIELDS.has(field)
  );
  if (unknownField) {
    sendError(res, 400, "VALIDATION_ERROR", `Unknown field: ${unknownField}.`, {
      issues: [
        {
          path: unknownField,
          code: "UNRECOGNIZED_KEY",
          message: `Unknown field: ${unknownField}.`,
        },
      ],
    });
    return;
  }

  const result = await userService.changeRole(userId.trim(), record.role);

  if (result.status === "invalid_role") {
    sendError(
      res,
      400,
      "VALIDATION_ERROR",
      "Role must be PASSENGER, OPERATOR, or ADMIN.",
      {
        issues: [
          {
            path: "role",
            code: "INVALID_ENUM_VALUE",
            message: "Role must be PASSENGER, OPERATOR, or ADMIN.",
          },
        ],
      }
    );
    return;
  }

  if (result.status === "not_found") {
    sendError(res, 404, "NOT_FOUND", "User not found.");
    return;
  }

  logEvent("info", "user_role_changed", requestId, {
    targetUserId: result.user.id,
    role: result.user.role,
  });
  res.json({ data: result.user });
};

export default {
  listUsers,
  createUser,
  changeRole,
};
