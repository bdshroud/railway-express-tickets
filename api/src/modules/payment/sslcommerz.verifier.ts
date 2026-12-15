import { createHash, timingSafeEqual } from "node:crypto";

function md5Hex(input: string): string {
  return createHash("md5").update(input).digest("hex");
}

function safeHexEqual(left: string, right: string): boolean {
  const a = Buffer.from(left.toLowerCase(), "utf8");
  const b = Buffer.from(right.toLowerCase(), "utf8");
  if (a.length !== b.length) {
    return false;
  }
  return timingSafeEqual(a, b);
}

/**
 * Verifies the SSLCommerz `verify_sign` + `verify_key` MD5 signature against
 * `storePassword` before any database write (API_DESIGN.md section 4.4).
 */
export function verifySslCommerzHash(
  payload: Record<string, unknown>,
  storePassword: string
): boolean {
  const verifySign = payload.verify_sign;
  const verifyKey = payload.verify_key;

  if (
    typeof verifySign !== "string" ||
    verifySign.trim().length === 0 ||
    typeof verifyKey !== "string" ||
    verifyKey.trim().length === 0
  ) {
    return false;
  }

  const keys = verifyKey
    .split(",")
    .map((key) => key.trim())
    .filter(Boolean);
  if (keys.length === 0) {
    return false;
  }

  const fields: Record<string, string> = {};
  for (const key of keys) {
    const raw = payload[key];
    fields[key] = raw === undefined || raw === null ? "" : String(raw);
  }
  fields.store_passwd = md5Hex(storePassword);

  const hashString = Object.keys(fields)
    .sort()
    .map((key) => `${key}=${fields[key]}`)
    .join("&");

  const expected = md5Hex(hashString);
  return safeHexEqual(expected, verifySign.trim());
}

/**
 * Helper for signing simulated SSLCommerz notifications in tests and sandbox
 * replay verification.
 */
export function signSslCommerzPayload(
  payload: Record<string, string | number>,
  storePassword: string
): Record<string, string> {
  const keys = Object.keys(payload).sort();
  const verifyKey = keys.join(",");
  const fields: Record<string, string> = {};
  for (const key of keys) {
    fields[key] = String(payload[key]);
  }
  fields.store_passwd = md5Hex(storePassword);

  const hashString = Object.keys(fields)
    .sort()
    .map((key) => `${key}=${fields[key]}`)
    .join("&");

  const signed: Record<string, string> = {};
  for (const key of keys) {
    signed[key] = String(payload[key]);
  }
  signed.verify_key = verifyKey;
  signed.verify_sign = md5Hex(hashString);
  return signed;
}
