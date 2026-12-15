import { runWithTransaction } from "@better-auth/core/context";
import { ObjectId, type Filter } from "mongodb";

import { auth } from "../../lib/auth.ts";
import {
  userCollection,
  type Role,
  type UserDocument,
} from "./user.model.ts";

export interface PublicUser {
  id: string;
  name: string;
  email: string;
  role: Role;
  image: string | null;
}

export interface CreateAdminUserInput {
  name: string;
  email: string;
  password: string;
  role: Role;
}

export type CreateAdminUserOutcome =
  | { status: "created"; user: PublicUser }
  | { status: "email_exists" };

const projection = {
  name: 1,
  email: 1,
  role: 1,
  image: 1,
} as const;

function toPublicUser(document: UserDocument): PublicUser {
  return {
    id: document._id.toString(),
    name: document.name,
    email: document.email,
    role: document.role,
    image: document.image ?? null,
  };
}

function userIdFilter(userId: string): Filter<UserDocument> {
  if (ObjectId.isValid(userId)) {
    return {
      $or: [
        { _id: new ObjectId(userId) },
        { _id: userId as unknown as ObjectId },
      ],
    };
  }
  return { _id: userId as unknown as ObjectId };
}

const listUsers = async (): Promise<PublicUser[]> => {
  const documents = await userCollection
    .find({}, { projection })
    .sort({ createdAt: 1 })
    .toArray();

  return documents.map(toPublicUser);
};

const findById = async (userId: string): Promise<PublicUser | null> => {
  const document = await userCollection.findOne(userIdFilter(userId), {
    projection,
  });
  return document ? toPublicUser(document) : null;
};

const createUserWithRole = async (
  input: CreateAdminUserInput
): Promise<CreateAdminUserOutcome> => {
  const ctx = await auth.$context;
  const existing = await ctx.internalAdapter.findUserByEmail(input.email);
  if (existing) {
    return { status: "email_exists" };
  }

  const hashedPassword = await ctx.password.hash(input.password);

  try {
    const created = await runWithTransaction(ctx.adapter, async () => {
      const user = await ctx.internalAdapter.createUser(
        {
          name: input.name,
          email: input.email,
          emailVerified: false,
          image: null,
          role: input.role,
        },
        { method: "admin" }
      );

      await ctx.internalAdapter.linkAccount({
        providerId: "credential",
        accountId: user.id,
        password: hashedPassword,
        userId: user.id,
      });

      return user;
    });

    return {
      status: "created",
      user: {
        id: created.id,
        name: created.name,
        email: created.email,
        role: input.role,
        image: created.image ?? null,
      },
    };
  } catch (error) {
    if (
      typeof error === "object" &&
      error !== null &&
      "code" in error &&
      (error as { code?: unknown }).code === 11000
    ) {
      return { status: "email_exists" };
    }
    throw error;
  }
};

const updateRole = async (
  userId: string,
  role: Role
): Promise<PublicUser | null> => {
  const document = await userCollection.findOneAndUpdate(
    userIdFilter(userId),
    { $set: { role, updatedAt: new Date() } },
    { returnDocument: "after", projection }
  );

  return document ? toPublicUser(document) : null;
};

export default {
  listUsers,
  findById,
  createUserWithRole,
  updateRole,
};
