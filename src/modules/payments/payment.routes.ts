import { Router } from "express";
import { requireAuth } from "../../middleware/auth";
import * as controller from "./payment.controller";

/**
 * Module wiring for /api/payments. /select and the webhook are public
 * (guests pay too); /mine requires a login; the reference lookup is the
 * status-page read and stays open like v1.
 */
const router = Router();

router.post("/select", controller.select);
router.post("/mock-confirm", controller.mockConfirm);
router.post("/webhook/:provider", controller.webhook);
router.get("/mine", requireAuth, controller.mine);
router.get("/:referenceNo", controller.byReference);

export default router;
