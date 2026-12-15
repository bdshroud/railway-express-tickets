# Operational Runbook — Database Rollout & Index Verification (`T-041`)

**Scope:** MongoDB Atlas index deployment and verification matching `docs/database/INDEX_STRATEGY.md`.

---

## 1. Prerequisites

- MongoDB Atlas replica set or sharded cluster supporting multi-document ACID transactions.
- Database user has `readWrite` and `createIndex` privileges on `railwayDB`.
- Existing collections have no duplicate `providerTransactionId` or duplicate non-null `bookingReference` values.

---

## 2. Index rollout procedure

Run from `api/` before routing production traffic:

```bash
cd api
npm run db:indexes
```

This executes `src/scripts/ensure-indexes.ts` (`ensureApplicationIndexes`), which creates and verifies:
- `trains`: `{ origin: 1, destination: 1, departureTime: 1 }`
- `bookings`:
  - `{ providerTransactionId: 1 }` (`unique: true`)
  - `{ userId: 1, createdAt: -1 }`
  - `{ trainId: 1, status: 1 }`
  - `{ status: 1, createdAt: -1 }`
  - `{ createdAt: -1 }`
  - `{ bookingReference: 1 }` (`unique: true`, `partialFilterExpression: { bookingReference: { $type: "string" } }`)
- `payments`:
  - `{ providerTransactionId: 1 }` (`unique: true`)
  - `{ bookingId: 1 }`
- Verifies **zero TTL indexes** (`expireAfterSeconds`) exist on `trains`, `bookings`, or `payments`.
- Leaves Better Auth collections (`user`, `session`, `account`, `verification`) intact.

---

## 3. Rollback notes

- If an index build fails due to pre-existing duplicates in a populated environment, stop traffic, inspect duplicates using `aggregate` `$group`, clean invalid rows, and re-run `npm run db:indexes`.
- Dropping an incompatible new index is safe via `db.<collection>.dropIndex("<index_name>")`, except `providerTransactionId` unique indexes which are required before accepting payment callbacks.
