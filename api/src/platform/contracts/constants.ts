/** Approved MVP fixed constants from SRS, BUSINESS_RULES, and API_DESIGN. */

export const FIXED_TRAIN_CAPACITY = 100 as const;

export const TRAIN_TIMEZONE = "Asia/Dhaka" as const;

export const CURRENCY_BDT = "BDT" as const;

export const REFUND_NOTICE_CODE = "REFUND_48H" as const;

/** Exact approved message from BUSINESS_RULES.md BINV-010 / UC-008. */
export const REFUND_NOTICE_MESSAGE =
  "Ticket is not available anymore. Your money will be refunded in 48 hours." as const;

export const ADVISORY_AVAILABILITY_NOTE =
  "Availability is advisory until payment succeeds." as const;

export const OBJECT_ID_PATTERN = /^[a-fA-F0-9]{24}$/;

export const TIME_24H_PATTERN = /^([01]\d|2[0-3]):[0-5]\d$/;

export const DATE_YMD_PATTERN = /^\d{4}-\d{2}-\d{2}$/;

export const UUID_V4_PATTERN =
  /^[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i;

export function isValidYmdDate(value: string): boolean {
  if (!DATE_YMD_PATTERN.test(value)) {
    return false;
  }

  const [yearStr, monthStr, dayStr] = value.split("-");
  const year = Number(yearStr);
  const month = Number(monthStr);
  const day = Number(dayStr);

  if (
    !Number.isInteger(year) ||
    !Number.isInteger(month) ||
    !Number.isInteger(day) ||
    month < 1 ||
    month > 12 ||
    day < 1 ||
    day > 31
  ) {
    return false;
  }

  const probe = new Date(Date.UTC(year, month - 1, day));
  return (
    probe.getUTCFullYear() === year &&
    probe.getUTCMonth() === month - 1 &&
    probe.getUTCDate() === day
  );
}
