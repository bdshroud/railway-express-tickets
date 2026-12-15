import { connectToMongoDB, db, disconnectFromMongoDB } from "../config/db.ts";
import { ensureApplicationIndexes } from "../infrastructure/mongodb/indexes.ts";

await connectToMongoDB();

try {
  const created = await ensureApplicationIndexes(db);
  console.log("Application indexes verified:", JSON.stringify(created, null, 2));

  for (const collectionName of ["trains", "bookings", "payments"]) {
    const indexes = await db.collection(collectionName).indexes();
    const hasTtl = indexes.some(
      (idx) => typeof idx.expireAfterSeconds === "number"
    );
    if (hasTtl) {
      throw new Error(
        `Unexpected TTL index detected on ${collectionName} (violates IDX-P-005).`
      );
    }
  }
} finally {
  await disconnectFromMongoDB();
}
