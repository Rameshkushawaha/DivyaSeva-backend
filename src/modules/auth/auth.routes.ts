import { Router } from "express";
import { requireAuth } from "../../middleware/auth";
import * as controller from "./auth.controller";

/**
 * Module wiring for /api/auth. OTP + staff login + refresh are public;
 * /me endpoints carry requireAuth.
 */
const router = Router();

router.post("/request-otp", controller.requestOtp);
router.post("/verify-otp", controller.verifyOtp);
router.post("/staff/login", controller.staffLogin);
router.post("/refresh", controller.refresh);
router.post("/logout", controller.logout);
router.get("/me", requireAuth, controller.me);
router.put("/me", requireAuth, controller.updateMe);

export default router;
