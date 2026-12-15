import express, {
  type Express,
  type NextFunction,
  type Request,
  type Response,
} from "express";
import { toNodeHandler } from "better-auth/node";

import { auth } from "./lib/auth.ts";
import { getRequestId, sendError } from "./lib/http-error.ts";
import { requestIdMiddleware } from "./middleware/request-id.ts";
import { logEvent } from "./platform/logging/logger.ts";
import router from "./routes/index.ts";

const app: Express = express();

app.use(requestIdMiddleware);

// Better Auth must be mounted before body parsers consume the request stream.
app.all("/api/auth/{*any}", toNodeHandler(auth));

const FORM_CAPABLE_PATHS = new Set([
  "/api/v1/payments/success",
  "/api/v1/payments/failure",
  "/api/v1/payments/cancel",
  "/api/v1/payments/ipn",
  "/api/v1/payments/sslcommerz/ipn",
  "/api/v1/payments/sslcommerz/callback",
]);

app.use("/api/v1", (req: Request, res: Response, next: NextFunction) => {
  if (req.method === "POST" || req.method === "PATCH" || req.method === "PUT") {
    const contentType = req.get("content-type")?.toLowerCase();
    if (contentType) {
      const isJson = contentType.includes("application/json");
      const isForm =
        FORM_CAPABLE_PATHS.has(req.originalUrl.split("?")[0] ?? "") &&
        contentType.includes("application/x-www-form-urlencoded");

      if (!isJson && !isForm) {
        sendError(
          res,
          415,
          "UNSUPPORTED_MEDIA_TYPE",
          "Unsupported Content-Type header."
        );
        return;
      }
    }
  }
  next();
});

// Parse URL-encoded bodies (e.g., HTML form submissions / SSLCommerz callbacks)
app.use(express.urlencoded({ extended: true }));

app.use(express.json());

// Catch malformed JSON payloads before hitting route handlers.
app.use(
  (error: unknown, _req: Request, res: Response, next: NextFunction) => {
    if (
      error instanceof SyntaxError &&
      "status" in error &&
      (error as { status?: unknown }).status === 400 &&
      "body" in error
    ) {
      sendError(res, 400, "INVALID_REQUEST", "Malformed JSON request body.");
      return;
    }
    next(error);
  }
);

app.use("/api/v1", router);

app.use("/api/v1", (_req: Request, res: Response) => {
  sendError(res, 404, "NOT_FOUND", "Endpoint not found.");
});

app.get("/", (_req: Request, res: Response) => {
  res.send("Hello Rail Buddy!");
});

// Global error fallback so internal stack traces never leak to callers.
app.use(
  (error: unknown, req: Request, res: Response, _next: NextFunction) => {
    const requestId = getRequestId(res);
    logEvent("error", "unhandled_error", requestId, {
      method: req.method,
      path: req.originalUrl,
      message: error instanceof Error ? error.message : "Unknown error",
    });
    if (!res.headersSent) {
      sendError(
        res,
        500,
        "INTERNAL_ERROR",
        "An unexpected error occurred. Please try again."
      );
    }
  }
);

export default app;
