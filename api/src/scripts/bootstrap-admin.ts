import { runWithTransaction } from "@better-auth/core/context";

import { connectToMongoDB, db, disconnectFromMongoDB } from "../config/db.ts";
import { ensureApplicationIndexes } from "../infrastructure/mongodb/indexes.ts";
import { auth } from "../lib/auth.ts";
import { userCollection } from "../modules/identity/user.model.ts";

const name = process.env.BOOTSTRAP_ADMIN_NAME?.trim() || "Initial Admin";
const email = process.env.BOOTSTRAP_ADMIN_EMAIL?.trim().toLowerCase();
const password = process.env.BOOTSTRAP_ADMIN_PASSWORD;

if (!email || !password || password.length < 8) {
  console.error(
    "Set BOOTSTRAP_ADMIN_EMAIL and BOOTSTRAP_ADMIN_PASSWORD (min 8 chars) before running bootstrap."
  );
  process.exit(1);
}

await connectToMongoDB();

try {
  await ensureApplicationIndexes(db);

  const existingAdmin = await userCollection.findOne({ role: "ADMIN" });
  if (existingAdmin) {
    console.log(
      `An ADMIN account already exists (${existingAdmin.email}). No changes made.`
    );
    process.exit(0);
  }

  const ctx = await auth.$context;
  const existingUser = await ctx.internalAdapter.findUserByEmail(email);

  if (existingUser) {
    await ctx.internalAdapter.updateUser(existingUser.user.id, {
      role: "ADMIN",
    });
    console.log(`Promoted existing account ${email} to ADMIN.`);
  } else {
    const hashedPassword = await ctx.password.hash(password);
    await runWithTransaction(ctx.adapter, async () => {
      const created = await ctx.internalAdapter.createUser(
        {
          name,
          email,
          emailVerified: false,
          image: null,
          role: "ADMIN",
        },
        { method: "admin-bootstrap" }
      );
      await ctx.internalAdapter.linkAccount({
        providerId: "credential",
        accountId: created.id,
        password: hashedPassword,
        userId: created.id,
      });
    });
    console.log(`Bootstrapped initial ADMIN account for ${email}.`);
  }
} finally {
  await disconnectFromMongoDB();
}
