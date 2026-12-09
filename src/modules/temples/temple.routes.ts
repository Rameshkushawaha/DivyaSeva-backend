import { Router } from "express";
import { requireStaffRole } from "../../middleware/auth";
import * as controller from "./temple.controller";

/**
 * Module wiring. Mounted at /api (server.ts), so this router registers
 * public directory paths AND the org-side management paths under /org.
 * Every /org endpoint requires a staff role; tenant scoping happens in
 * the service layer (org_admin sees their org, managers their temple).
 */
const router = Router();

/* --------------------------- public directory ----------------------------- */
router.get("/temples", controller.listPublic);
router.get("/temples/:slug", controller.getPublicBySlug);

/* ------------------------ org temple onboarding --------------------------- */
router.get("/org/temples", requireStaffRole("org_admin", "temple_manager"), controller.listManaged);
router.post("/org/temples", requireStaffRole("org_admin", "temple_manager"), controller.createTemple);
router.get("/org/temples/:id", requireStaffRole("org_admin", "temple_manager"), controller.getManagedDetail);
router.put("/org/temples/:id", requireStaffRole("org_admin", "temple_manager"), controller.updateTemple);
router.post("/org/temples/:id/kyc", requireStaffRole("org_admin", "temple_manager"), controller.submitKyc);

/* --------------------------- payment accounts ----------------------------- */
router.get("/org/payment-accounts", requireStaffRole("org_admin", "temple_manager"), controller.listPaymentAccounts);
router.post("/org/payment-accounts", requireStaffRole("org_admin", "temple_manager"), controller.createPaymentAccount);

export default router;
