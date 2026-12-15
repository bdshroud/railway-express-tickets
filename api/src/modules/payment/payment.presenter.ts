import type { Payment } from "./payment.model.ts";

function toNumber(value: unknown): number {
  if (typeof value === "number") {
    return Number.isFinite(value) ? value : 0;
  }

  if (
    typeof value === "object" &&
    value !== null &&
    "toNumber" in value &&
    typeof (value as { toNumber?: unknown }).toNumber === "function"
  ) {
    return (value as { toNumber: () => number }).toNumber();
  }

  return 0;
}

/** Normalizes persisted payment documents (converting BSON Long/ObjectId/Date) to JSON. */
export function toPublicPayment(payment: Payment) {
  return {
    id: payment._id.toHexString(),
    bookingId: payment.bookingId.toHexString(),
    provider: payment.provider,
    providerTransactionId: payment.providerTransactionId,
    providerValidationId: payment.providerValidationId ?? null,
    status: payment.status,
    amount: {
      amountMinor: toNumber(payment.amount.amountMinor),
      currency: payment.amount.currency,
    },
    receivedAt: payment.receivedAt.toISOString(),
    createdAt: payment.createdAt.toISOString(),
    updatedAt: payment.updatedAt.toISOString(),
  };
}
