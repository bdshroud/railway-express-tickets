import { ObjectId } from "mongodb";
import { db } from "../../config/db.ts";
import { ROLES, isRole, type Role } from "../../lib/roles.ts";

export { ROLES, isRole, type Role };

// Subset of the Better Auth `user` collection this module reads and writes.
export interface UserDocument {
  _id: ObjectId;
  name: string;
  email: string;
  emailVerified: boolean;
  image?: string | null;
  role: Role;
  createdAt: Date;
  updatedAt: Date;
}

export const userCollection = db.collection<UserDocument>("user");
