import { Router } from "express";

import { requireRole } from "../../middleware/require-role.ts";
import userController from "./user.controller.ts";

export const adminUserRouter = Router();

// UC-013 / PERM-009: only an authenticated ADMIN may list, create, or change
// roles. The guard resolves the role from the persisted session, never from
// the request body.
adminUserRouter.use(requireRole("ADMIN"));

adminUserRouter.get("/", userController.listUsers);
adminUserRouter.post("/", userController.createUser);
adminUserRouter.patch("/:userId/role", userController.changeRole);
