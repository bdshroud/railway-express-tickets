import type { Request, Response } from "express";

import { sendError } from "../../lib/http-error.ts";
import { isRole } from "../../lib/roles.ts";
import { answerChatMessage } from "./chat.service.ts";

const MAX_MESSAGE_LENGTH = 2000;

const postGeneral = async (req: Request, res: Response) => {
  const message =
    typeof req.body?.message === "string" ? req.body.message.trim() : "";

  if (!message) {
    sendError(res, 400, "VALIDATION_ERROR", "Message is required.");
    return;
  }

  if (message.length > MAX_MESSAGE_LENGTH) {
    sendError(
      res,
      400,
      "VALIDATION_ERROR",
      `Message must be ${MAX_MESSAGE_LENGTH} characters or fewer.`
    );
    return;
  }

  // Identity and role always come from the verified session, never the body.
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

  try {
    const reply = await answerChatMessage(message, { userId, role });
    res.send({ message: reply });
  } catch (error) {
    console.error("chat reply failed", error);
    sendError(
      res,
      502,
      "UPSTREAM_ERROR",
      "The assistant is unavailable. Please try again."
    );
  }
};

export default {
  postGeneral,
};
