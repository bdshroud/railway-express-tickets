/**
 * Structured logging baseline (ADR-0009, API_DESIGN.md section 10).
 * Redacts credentials, tokens, secrets, card fields, and full passenger lists.
 */

export type LogLevel = "info" | "warn" | "error";

export type LogEventName =
  | "booking_submission_accepted"
  | "booking_submission_rejected"
  | "payment_callback_received"
  | "callback_verification_result"
  | "availability_check_result"
  | "booking_confirmed"
  | "refund_notice_shown"
  | "confirmation_email_requested"
  | "email_send_failed"
  | "access_denied"
  | "payment_write_conflict"
  | "payment_anomaly"
  | "payment_init_failed"
  | "user_role_changed"
  | "user_created_by_admin"
  | "unhandled_error";

const REDACTED_KEYS = new Set([
  "password",
  "pass",
  "store_passwd",
  "secret",
  "token",
  "sessiontoken",
  "authorization",
  "cookie",
  "set-cookie",
  "card_no",
  "card_issuer",
  "card_type",
  "cvv",
  "cvc",
  "pan",
  "passengernames",
  "tickets",
  "api_key",
  "apikey",
  "resend_api_key",
  "email_api_key",
  "better_auth_secret",
  "gemini_api_key",
  "sslcommerz_store_pass",
]);

function shouldRedactKey(key: string): boolean {
  const normalized = key.toLowerCase();
  if (REDACTED_KEYS.has(normalized)) {
    return true;
  }
  return (
    normalized.includes("password") ||
    normalized.includes("secret") ||
    normalized.includes("token") ||
    normalized.includes("card") ||
    normalized.includes("cookie") ||
    normalized.includes("passengername")
  );
}

export function redactLogData(value: unknown, depth = 0): unknown {
  if (value === null || value === undefined) {
    return value;
  }

  if (depth > 4) {
    return "[TRUNCATED]";
  }

  if (Array.isArray(value)) {
    return value.map((item) => redactLogData(item, depth + 1));
  }

  if (value instanceof Date) {
    return value.toISOString();
  }

  if (typeof value === "object") {
    const out: Record<string, unknown> = {};
    for (const [key, entry] of Object.entries(value)) {
      if (shouldRedactKey(key)) {
        out[key] = "[REDACTED]";
      } else {
        out[key] = redactLogData(entry, depth + 1);
      }
    }
    return out;
  }

  return value;
}

export interface LogEntry {
  timestamp: string;
  level: LogLevel;
  event: LogEventName;
  requestId?: string;
  data?: Record<string, unknown>;
}

export type LogSink = (line: string, level: LogLevel) => void;

let activeSink: LogSink = (line, level) => {
  if (level === "error") {
    console.error(line);
  } else if (level === "warn") {
    console.warn(line);
  } else {
    console.info(line);
  }
};

export function setLogSink(sink: LogSink): void {
  activeSink = sink;
}

export function formatLogEntry(
  level: LogLevel,
  event: LogEventName,
  requestId?: string,
  data?: Record<string, unknown>
): string {
  const payload: LogEntry = {
    timestamp: new Date().toISOString(),
    level,
    event,
    ...(requestId ? { requestId } : {}),
    ...(data ? { data: redactLogData(data) as Record<string, unknown> } : {}),
  };

  return JSON.stringify(payload);
}

export function logEvent(
  level: LogLevel,
  event: LogEventName,
  requestId?: string,
  data?: Record<string, unknown>
): void {
  activeSink(formatLogEntry(level, event, requestId, data), level);
}
