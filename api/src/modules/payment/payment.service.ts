import { randomUUID } from "node:crypto";

import { Long, ObjectId, type ClientSession } from "mongodb";
// sslcommerz-lts ships no declaration file of its own; the ambient types live in
// src/types/sslcommerz-lts.d.ts. Ignore the missing-declaration error so a build
// that does not include that file still compiles (typing falls back to `any`).
// @ts-ignore -- TS7016: module has no declaration file
import SSLCommerzPayment from "sslcommerz-lts";

import { client } from "../../config/db.ts";
import type { Role } from "../../lib/roles.ts";
import {
  CURRENCY_BDT,
  REFUND_NOTICE_CODE,
} from "../../platform/contracts/constants.ts";
import { logEvent } from "../../platform/logging/logger.ts";
import bookingRepository from "../booking/booking.repository.ts";
import {
  bookingsCollection,
  type Booking,
  type BookingStatus,
} from "../booking/booking.model.ts";
import notificationService from "../notification/notification.service.ts";
import { trainCollection, type Train } from "../train/train.model.ts";
import trainService from "../train/train.service.ts";
import paymentRepository from "./payment.repository.ts";
import { paymentsCollection, type Payment } from "./payment.model.ts";
import { verifySslCommerzHash } from "./sslcommerz.verifier.ts";

export type SSLCommerzClient = Pick<
  InstanceType<typeof SSLCommerzPayment>,
  "init" | "validate"
>;

export type SslCommerzFactory = () => SSLCommerzClient | null;

const defaultSslCommerzFactory: SslCommerzFactory = () => {
  const storeId = process.env.SSLCOMMERZ_STORE_ID?.trim();
  const storePassword = process.env.SSLCOMMERZ_STORE_PASS?.trim();
  if (!storeId || !storePassword) {
    return null;
  }

  return new SSLCommerzPayment(
    storeId,
    storePassword,
    process.env.SSLCOMMERZ_STORE_IS_LIVE === "true"
  );
};

let activeSslCommerzFactory: SslCommerzFactory = defaultSslCommerzFactory;

export function setSslCommerzFactory(factory: SslCommerzFactory): void {
  activeSslCommerzFactory = factory;
}

export function resetSslCommerzFactory(): void {
  activeSslCommerzFactory = defaultSslCommerzFactory;
}

export type PaymentOutcome = "CONFIRMED" | "PAID_UNCONFIRMED" | "NO_OP";

export type PaymentCompletionResult =
  | {
      status: "confirmed";
      bookingId: string;
      outcome: "CONFIRMED";
      duplicate: false;
    }
  | {
      status: "paid_unconfirmed";
      bookingId: string;
      outcome: "PAID_UNCONFIRMED";
      duplicate: false;
    }
  | {
      status: "duplicate";
      bookingId: string;
      outcome: "CONFIRMED" | "PAID_UNCONFIRMED";
      duplicate: true;
    }
  | {
      status: "no_op";
      bookingId: string | null;
      outcome: "NO_OP";
      duplicate: false;
      reason: string;
    }
  | {
      status: "verification_failed";
      outcome: "NO_OP";
      reason: string;
    };

export interface PaymentTransactionContext {
  insertPayment: (payment: Payment) => Promise<void>;
  tryReserveTrainSeats: (trainId: string, quantity: number) => Promise<boolean>;
  markBookingTerminal: (params: {
    bookingId: ObjectId;
    status: "CONFIRMED" | "PAID_UNCONFIRMED";
    bookingReference: string | null;
    confirmedAt: Date | null;
    refundNotice: { code: "REFUND_48H"; shownAt: Date } | null;
    totalPaid: { amountMinor: number; currency: "BDT" };
    paymentSucceededAt: Date;
    now: Date;
  }) => Promise<boolean>;
}

export interface PaymentStorePort {
  findAllPayments: () => Promise<Payment[]>;
  findLatestPayment: () => Promise<Payment | null>;
  findBookingById: (bookingId: ObjectId) => Promise<Booking | null>;
  findBookingByTransactionId: (tranId: string) => Promise<Booking | null>;
  findPaymentByTransactionId: (tranId: string) => Promise<Payment | null>;
  runInTransaction: <T>(
    work: (tx: PaymentTransactionContext) => Promise<T>,
    requestId?: string
  ) => Promise<T>;
}

const MAX_TRANSACTION_RETRIES = 5;
const MAX_TRANSACTION_WINDOW_MS = 10_000;

function isDuplicateKey(error: unknown): boolean {
  return (
    typeof error === "object" &&
    error !== null &&
    "code" in error &&
    (error as { code?: unknown }).code === 11000
  );
}

function isTransientTransactionError(error: unknown): boolean {
  if (typeof error !== "object" || error === null) {
    return false;
  }

  const maybeMongo = error as {
    code?: unknown;
    errorLabels?: unknown;
    hasErrorLabel?: (label: string) => boolean;
  };

  if (typeof maybeMongo.hasErrorLabel === "function") {
    if (
      maybeMongo.hasErrorLabel("TransientTransactionError") ||
      maybeMongo.hasErrorLabel("UnknownTransactionCommitResult")
    ) {
      return true;
    }
  }

  if (Array.isArray(maybeMongo.errorLabels)) {
    if (
      maybeMongo.errorLabels.includes("TransientTransactionError") ||
      maybeMongo.errorLabels.includes("UnknownTransactionCommitResult")
    ) {
      return true;
    }
  }

  // MongoDB WriteConflict (112) or LockTimeout (24)
  return maybeMongo.code === 112 || maybeMongo.code === 24;
}

function makeMongoTxContext(
  session: ClientSession
): PaymentTransactionContext {
  return {
    insertPayment: async (payment) => {
      await paymentsCollection.insertOne(payment, { session });
    },
    tryReserveTrainSeats: async (trainId, quantity) => {
      const capacity = await trainCollection.updateOne(
        {
          _id: trainId,
          $expr: {
            $lte: [{ $add: ["$confirmedCount", quantity] }, "$capacity"],
          },
        },
        { $inc: { confirmedCount: quantity } },
        { session }
      );
      return capacity.modifiedCount === 1;
    },
    markBookingTerminal: async ({
      bookingId,
      status,
      bookingReference,
      confirmedAt,
      refundNotice,
      totalPaid,
      paymentSucceededAt,
      now,
    }) => {
      const updated = await bookingsCollection.updateOne(
        { _id: bookingId, status: "PENDING_PAYMENT" },
        {
          $set: {
            status,
            bookingReference,
            confirmedAt,
            refundNotice,
            totalPaid,
            paymentSucceededAt,
            updatedAt: now,
          },
        },
        { session }
      );
      return updated.modifiedCount === 1;
    },
  };
}

const mongoPaymentStore: PaymentStorePort = {
  findAllPayments: () => paymentsCollection.find().toArray(),
  findLatestPayment: () => paymentRepository.findLatest(),
  findBookingById: (bookingId) => bookingRepository.findById(bookingId),
  findBookingByTransactionId: (tranId) =>
    bookingRepository.findByProviderTransactionId(tranId),
  findPaymentByTransactionId: (tranId) =>
    paymentsCollection.findOne({ providerTransactionId: tranId }),
  runInTransaction: async (work, requestId) => {
    const startedAt = Date.now();
    let attempt = 0;

    while (true) {
      attempt += 1;
      const session = client.startSession();
      try {
        session.startTransaction({
          readConcern: { level: "snapshot" },
          writeConcern: { w: "majority" },
        });
        const result = await work(makeMongoTxContext(session));
        await session.commitTransaction();
        return result;
      } catch (error) {
        if (session.inTransaction()) {
          await session.abortTransaction().catch(() => undefined);
        }

        const withinWindow = Date.now() - startedAt < MAX_TRANSACTION_WINDOW_MS;
        if (
          isTransientTransactionError(error) &&
          attempt < MAX_TRANSACTION_RETRIES &&
          withinWindow
        ) {
          logEvent("warn", "payment_write_conflict", requestId, {
            attempt,
          });
          continue;
        }
        throw error;
      } finally {
        await session.endSession();
      }
    }
  },
};

let activeStore: PaymentStorePort = mongoPaymentStore;

export function setPaymentStore(store: PaymentStorePort): void {
  activeStore = store;
}

export function resetPaymentStore(): void {
  activeStore = mongoPaymentStore;
}

const loadAllPayments = () => activeStore.findAllPayments();

export interface LatestPayment {
  payment: Payment;
  booking: Booking | null;
}

/** Most recent payment plus its booking, for staff-scoped chat answers. */
const loadLatestPayment = async (): Promise<LatestPayment | null> => {
  const payment = await activeStore.findLatestPayment();
  if (!payment) {
    return null;
  }

  const booking = await activeStore.findBookingById(payment.bookingId);
  return { payment, booking };
};

const isProviderSuccessStatus = (status: unknown): boolean =>
  status === "VALID" || status === "VALIDATED";

/**
 * Verifies a provider notification, then runs the approved payment-success
 * transaction: payment record, capacity guard, and terminal booking status.
 * Duplicate notifications are no-ops. Side effects run strictly after commit.
 */
const completePayment = async (
  notification: Record<string, unknown>,
  options: { requestId?: string; requireSignedOrValidated?: boolean } = {}
): Promise<PaymentCompletionResult> => {
  const { requestId, requireSignedOrValidated = true } = options;
  const storePassword = process.env.SSLCOMMERZ_STORE_PASS?.trim();

  const hasSignatureFields =
    "verify_sign" in notification || "verify_key" in notification;

  if (hasSignatureFields) {
    if (!storePassword || !verifySslCommerzHash(notification, storePassword)) {
      logEvent("warn", "callback_verification_result", requestId, {
        verified: false,
        reason: "HASH_MISMATCH",
      });
      return { status: "verification_failed", outcome: "NO_OP", reason: "HASH_MISMATCH" };
    }
  }

  const reportedStatus =
    typeof notification.status === "string"
      ? notification.status.toUpperCase()
      : null;

  const valId =
    typeof notification.val_id === "string" && notification.val_id.trim().length > 0
      ? notification.val_id.trim()
      : null;

  // An unsigned notification with no val_id cannot be verified.
  if (requireSignedOrValidated && !hasSignatureFields && !valId) {
    logEvent("warn", "callback_verification_result", requestId, {
      verified: false,
      reason: "MISSING_PROOF",
    });
    return { status: "verification_failed", outcome: "NO_OP", reason: "MISSING_PROOF" };
  }

  // Non-success verified provider statuses (FAILED, CANCELLED, PENDING, etc.)
  // are acknowledged as NO_OP with zero database mutations (AMB-002).
  if (reportedStatus && !isProviderSuccessStatus(reportedStatus)) {
    logEvent("info", "callback_verification_result", requestId, {
      verified: true,
      providerStatus: reportedStatus,
      outcome: "NO_OP",
    });
    return {
      status: "no_op",
      bookingId: null,
      outcome: "NO_OP",
      duplicate: false,
      reason: `NON_SUCCESS_STATUS_${reportedStatus}`,
    };
  }

  if (!valId) {
    logEvent("warn", "callback_verification_result", requestId, {
      verified: false,
      reason: "MISSING_VAL_ID",
    });
    return { status: "verification_failed", outcome: "NO_OP", reason: "MISSING_VAL_ID" };
  }

  const sslcz = activeSslCommerzFactory();
  if (!sslcz) {
    logEvent("error", "callback_verification_result", requestId, {
      verified: false,
      reason: "SSLCOMMERZ_NOT_CONFIGURED",
    });
    return {
      status: "verification_failed",
      outcome: "NO_OP",
      reason: "SSLCOMMERZ_NOT_CONFIGURED",
    };
  }

  let validation;
  try {
    validation = await sslcz.validate({ val_id: valId });
  } catch (error) {
    logEvent("error", "callback_verification_result", requestId, {
      verified: false,
      reason: error instanceof Error ? error.message : "VALIDATION_CALL_FAILED",
    });
    return {
      status: "verification_failed",
      outcome: "NO_OP",
      reason: "VALIDATION_CALL_FAILED",
    };
  }

  if (!isProviderSuccessStatus(validation?.status)) {
    // If the payload was already hash-signed and provider validation API says
    // non-success (e.g. FAILED/CANCELLED), return NO_OP; if unsigned, reject 401.
    if (!hasSignatureFields) {
      logEvent("warn", "callback_verification_result", requestId, {
        verified: false,
        reason: "PROVIDER_VALIDATION_NOT_VALID",
      });
      return {
        status: "verification_failed",
        outcome: "NO_OP",
        reason: "PROVIDER_VALIDATION_NOT_VALID",
      };
    }

    logEvent("info", "callback_verification_result", requestId, {
      verified: true,
      outcome: "NO_OP",
      reason: "VALIDATION_STATUS_NON_SUCCESS",
    });
    return {
      status: "no_op",
      bookingId: null,
      outcome: "NO_OP",
      duplicate: false,
      reason: "VALIDATION_STATUS_NON_SUCCESS",
    };
  }

  logEvent("info", "callback_verification_result", requestId, {
    verified: true,
    providerStatus: validation.status,
  });

  const tranId =
    typeof validation.tran_id === "string" && validation.tran_id.length > 0
      ? validation.tran_id
      : typeof notification.tran_id === "string" &&
          notification.tran_id.length > 0
        ? notification.tran_id
        : null;
  if (!tranId) {
    logEvent("warn", "payment_anomaly", requestId, {
      reason: "MISSING_TRAN_ID",
    });
    return {
      status: "no_op",
      bookingId: null,
      outcome: "NO_OP",
      duplicate: false,
      reason: "MISSING_TRAN_ID",
    };
  }

  const booking = await activeStore.findBookingByTransactionId(tranId);
  if (!booking) {
    logEvent("warn", "payment_anomaly", requestId, {
      reason: "UNKNOWN_TRANSACTION",
      providerTransactionId: tranId,
    });
    return {
      status: "no_op",
      bookingId: null,
      outcome: "NO_OP",
      duplicate: false,
      reason: "UNKNOWN_TRANSACTION",
    };
  }

  const bookingId = booking._id.toHexString();

  if (booking.status === "CONFIRMED") {
    return {
      status: "duplicate",
      bookingId,
      outcome: "CONFIRMED",
      duplicate: true,
    };
  }
  if (booking.status === "PAID_UNCONFIRMED") {
    return {
      status: "duplicate",
      bookingId,
      outcome: "PAID_UNCONFIRMED",
      duplicate: true,
    };
  }

  const train = await trainService.loadTrainById(
    booking.trainId.toHexString()
  );
  if (!train) {
    logEvent("error", "payment_anomaly", requestId, {
      reason: "TRAIN_NOT_FOUND",
      bookingId,
    });
    return {
      status: "no_op",
      bookingId,
      outcome: "NO_OP",
      duplicate: false,
      reason: "TRAIN_NOT_FOUND",
    };
  }

  const amountMinor = train.fare.amountMinor * booking.quantity;
  const reportedAmount = Number(validation.amount);
  const reportedCurrency = validation.currency ?? validation.currency_type;
  if (
    !Number.isSafeInteger(amountMinor) ||
    amountMinor <= 0 ||
    !Number.isFinite(reportedAmount) ||
    Math.round(reportedAmount * 100) !== amountMinor ||
    reportedCurrency !== CURRENCY_BDT
  ) {
    logEvent("warn", "payment_anomaly", requestId, {
      reason: "AMOUNT_OR_CURRENCY_MISMATCH",
      bookingId,
      expectedMinor: amountMinor,
      reportedCurrency,
    });
    return {
      status: "verification_failed",
      outcome: "NO_OP",
      reason: "AMOUNT_OR_CURRENCY_MISMATCH",
    };
  }

  if (await activeStore.findPaymentByTransactionId(tranId)) {
    const refreshed = await activeStore.findBookingByTransactionId(tranId);
    const terminalOutcome =
      refreshed?.status === "PAID_UNCONFIRMED"
        ? "PAID_UNCONFIRMED"
        : "CONFIRMED";
    return {
      status: "duplicate",
      bookingId,
      outcome: terminalOutcome,
      duplicate: true,
    };
  }

  type TxResult =
    | { outcome: "CONFIRMED"; bookingReference: string; now: Date }
    | { outcome: "PAID_UNCONFIRMED"; now: Date }
    | { outcome: "NOT_PENDING" };

  let txResult: TxResult;
  try {
    txResult = await activeStore.runInTransaction(async (tx) => {
      const now = new Date();

      await tx.insertPayment({
        _id: new ObjectId(),
        bookingId: booking._id,
        provider: "SSLCOMMERZ",
        providerTransactionId: tranId,
        providerValidationId: valId,
        status: "SUCCEEDED",
        amount: {
          amountMinor: Long.fromNumber(amountMinor),
          currency: CURRENCY_BDT,
        },
        receivedAt: now,
        createdAt: now,
        updatedAt: now,
      });

      const reserved = await tx.tryReserveTrainSeats(
        train._id,
        booking.quantity
      );

      if (reserved) {
        const bookingReference = `REF-${randomUUID()}`;
        const updated = await tx.markBookingTerminal({
          bookingId: booking._id,
          status: "CONFIRMED",
          bookingReference,
          confirmedAt: now,
          refundNotice: null,
          totalPaid: { amountMinor, currency: CURRENCY_BDT },
          paymentSucceededAt: now,
          now,
        });

        if (!updated) {
          throw new Error("BOOKING_NOT_PENDING");
        }

        return { outcome: "CONFIRMED", bookingReference, now };
      }

      const updated = await tx.markBookingTerminal({
        bookingId: booking._id,
        status: "PAID_UNCONFIRMED",
        bookingReference: null,
        confirmedAt: null,
        refundNotice: { code: REFUND_NOTICE_CODE, shownAt: now },
        totalPaid: { amountMinor, currency: CURRENCY_BDT },
        paymentSucceededAt: now,
        now,
      });

      if (!updated) {
        throw new Error("BOOKING_NOT_PENDING");
      }

      return { outcome: "PAID_UNCONFIRMED", now };
    }, requestId);
  } catch (error) {
    if (isDuplicateKey(error)) {
      const refreshed = await activeStore.findBookingByTransactionId(tranId);
      const terminalOutcome =
        refreshed?.status === "PAID_UNCONFIRMED"
          ? "PAID_UNCONFIRMED"
          : "CONFIRMED";
      return {
        status: "duplicate",
        bookingId,
        outcome: terminalOutcome,
        duplicate: true,
      };
    }

    if (error instanceof Error && error.message === "BOOKING_NOT_PENDING") {
      const refreshed = await activeStore.findBookingByTransactionId(tranId);
      const terminalOutcome =
        refreshed?.status === "PAID_UNCONFIRMED"
          ? "PAID_UNCONFIRMED"
          : "CONFIRMED";
      return {
        status: "duplicate",
        bookingId,
        outcome: terminalOutcome,
        duplicate: true,
      };
    }

    throw error;
  }

  // Strictly post-commit logging and side effects only!
  if (txResult.outcome === "CONFIRMED") {
    logEvent("info", "availability_check_result", requestId, {
      bookingId,
      trainId: train._id,
      sufficient: true,
      quantity: booking.quantity,
    });
    logEvent("info", "booking_confirmed", requestId, {
      bookingId,
      trainId: train._id,
      bookingReference: txResult.bookingReference,
    });

    const confirmedBooking: Booking = {
      ...booking,
      status: "CONFIRMED",
      bookingReference: txResult.bookingReference,
      totalPaid: { amountMinor, currency: CURRENCY_BDT },
      paymentSucceededAt: txResult.now,
      confirmedAt: txResult.now,
      refundNotice: null,
      updatedAt: txResult.now,
    };

    await notificationService.sendBookingConfirmationEmail({
      booking: confirmedBooking,
      train: train as Train,
      requestId,
    });

    return {
      status: "confirmed",
      bookingId,
      outcome: "CONFIRMED",
      duplicate: false,
    };
  }

  if (txResult.outcome === "PAID_UNCONFIRMED") {
    logEvent("info", "availability_check_result", requestId, {
      bookingId,
      trainId: train._id,
      sufficient: false,
      quantity: booking.quantity,
    });
    logEvent("warn", "refund_notice_shown", requestId, {
      bookingId,
      trainId: train._id,
      code: REFUND_NOTICE_CODE,
    });

    return {
      status: "paid_unconfirmed",
      bookingId,
      outcome: "PAID_UNCONFIRMED",
      duplicate: false,
    };
  }

  return {
    status: "no_op",
    bookingId,
    outcome: "NO_OP",
    duplicate: false,
    reason: "BOOKING_NOT_PENDING",
  };
};

export interface InitPaymentViewer {
  /** Better Auth user id from the verified session. */
  userId: string;
  role: Role;
  /** Session profile details, used only to prefill the provider checkout. */
  name?: string | null;
  email?: string | null;
}

export type InitPaymentResult =
  | { status: "ready"; gatewayUrl: string }
  | { status: "not_found" }
  | { status: "booking_not_payable"; bookingStatus: BookingStatus }
  | { status: "train_not_found" }
  | { status: "misconfigured" }
  | { status: "provider_error" };

const PAYABLE_BOOKING_STATUS: BookingStatus = "PENDING_PAYMENT";

/**
 * Starts an SSLCommerz checkout for one booking. Only an authenticated session
 * may call this; a Passenger is limited to their own booking (BINV-014), while
 * Staff may start it for any booking. Only an unpaid booking is payable.
 */
const initPayment = async (
  bookingId: string,
  viewer: InitPaymentViewer,
  requestId?: string
): Promise<InitPaymentResult> => {
  const booking = await activeStore.findBookingById(new ObjectId(bookingId));
  if (!booking) {
    return { status: "not_found" };
  }

  // Same 404 as a missing booking so ownership is never revealed.
  if (viewer.role === "PASSENGER" && booking.userId !== viewer.userId) {
    return { status: "not_found" };
  }

  // A terminal booking is never charged twice.
  if (booking.status !== PAYABLE_BOOKING_STATUS) {
    return { status: "booking_not_payable", bookingStatus: booking.status };
  }

  const train = await trainService.loadTrainById(
    booking.trainId.toHexString()
  );
  if (!train) {
    return { status: "train_not_found" };
  }

  const serverHostUrl = process.env.SERVER_HOST_URL?.trim();
  const sslcz = activeSslCommerzFactory();
  if (!serverHostUrl || !sslcz) {
    logEvent("error", "payment_init_failed", requestId, {
      bookingId,
      reason: "MISCONFIGURED",
    });
    return { status: "misconfigured" };
  }

  const amountMinor = train.fare.amountMinor * booking.quantity;
  if (!Number.isSafeInteger(amountMinor) || amountMinor <= 0) {
    logEvent("error", "payment_init_failed", requestId, {
      bookingId,
      reason: "INVALID_AMOUNT",
    });
    return { status: "misconfigured" };
  }

  try {
    const response = await sslcz.init({
      // Amount is derived server-side from the approved fare, never the client.
      total_amount: Number((amountMinor / 100).toFixed(2)),
      currency: CURRENCY_BDT,
      tran_id: booking.providerTransactionId, // correlates the callback to this booking
      success_url: `${serverHostUrl}/api/v1/payments/success`,
      fail_url: `${serverHostUrl}/api/v1/payments/failure`,
      cancel_url: `${serverHostUrl}/api/v1/payments/cancel`,
      ipn_url: `${serverHostUrl}/api/v1/payments/ipn`,
      shipping_method: "Courier",
      product_name: `${train.name} ticket`,
      product_category: "Travel",
      product_profile: "general",
      cus_name: viewer.name?.trim() || "Passenger",
      cus_email: viewer.email?.trim() || "passenger@example.com",
      cus_add1: "Dhaka",
      cus_add2: "Dhaka",
      cus_city: "Dhaka",
      cus_state: "Dhaka",
      cus_postcode: "1000",
      cus_country: "Bangladesh",
      cus_phone: "01711111111",
      cus_fax: "01711111111",
      ship_name: viewer.name?.trim() || "Passenger",
      ship_add1: "Dhaka",
      ship_add2: "Dhaka",
      ship_city: "Dhaka",
      ship_state: "Dhaka",
      ship_postcode: 1000,
      ship_country: "Bangladesh",
    });

    const gatewayUrl = response?.GatewayPageURL;
    if (typeof gatewayUrl !== "string" || gatewayUrl.length === 0) {
      logEvent("error", "payment_init_failed", requestId, {
        bookingId,
        reason: "MISSING_GATEWAY_URL",
      });
      return { status: "provider_error" };
    }

    return { status: "ready", gatewayUrl };
  } catch (error) {
    logEvent("error", "payment_init_failed", requestId, {
      bookingId,
      reason: error instanceof Error ? error.message : "PROVIDER_ERROR",
    });
    return { status: "provider_error" };
  }
};

export default {
  loadAllPayments,
  loadLatestPayment,
  completePayment,
  initPayment,
};
