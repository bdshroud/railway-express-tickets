import { Router } from "express";
import { trainRouter } from "../modules/train/train.routes.ts";
import { paymentRouter } from "../modules/payment/payment.routes.ts";
import { adminUserRouter } from "../modules/identity/user.routes.ts";
import { adminRouter } from "../modules/admin/admin.routes.ts";
import { bookingRouter } from "../modules/booking/booking.routes.ts";
import { chatRouter } from "../modules/chat/chat.routes.ts";

const router = Router();

router.use("/trains", trainRouter);
router.use("/bookings", bookingRouter);
router.use("/payments", paymentRouter);
router.use("/admin/users", adminUserRouter);
router.use("/admin", adminRouter);
router.use("/chats", chatRouter);

export default router;
