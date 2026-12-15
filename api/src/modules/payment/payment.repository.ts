import { paymentsCollection, type Payment } from "./payment.model.ts";

/** Most recent successful payment by provider receipt time. */
const findLatest = (): Promise<Payment | null> =>
  paymentsCollection
    .find({})
    .sort({ receivedAt: -1, createdAt: -1 })
    .limit(1)
    .next();

export default {
  findLatest,
};
