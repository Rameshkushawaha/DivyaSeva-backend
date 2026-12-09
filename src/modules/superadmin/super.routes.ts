import { Router, type RequestHandler } from "express";
import { requireSuperAdmin } from "../../middleware/auth";
import { forbidden, unauthorized } from "../../utils";
import * as controller from "./super.controller";

/** Module wiring for /api/superadmin — everything is platform-admin only. */
const router = Router();

/**
 * requireSuperAdmin (shared middleware) signals non-super callers with a
 * generic Error, which the error layer maps to 500. The contract wants a
 * clean 403, so this local guard answers first; the middleware stays in
 * the chain unchanged as defense in depth.
 */
const superAdminOnly: RequestHandler = (req, _res, next) => {
  if (!req.auth) {
    next(unauthorized());
    return;
  }
  if (!req.auth.isSuperAdmin) {
    next(forbidden("Super admin access required."));
    return;
  }
  next();
};

router.use(superAdminOnly);
router.use(requireSuperAdmin);

router.get("/overview", controller.overview);

/* organizations */
router.get("/organizations", controller.listOrganizations);
router.get("/organizations/:id", controller.getOrganization);
router.post("/organizations", controller.createOrganization);
router.patch("/organizations/:id", controller.patchOrganization);

/* users + scoped roles */
router.get("/users", controller.listUsers);
router.post("/users", controller.createUser);
router.patch("/users/:id", controller.patchUser);
router.patch("/users/:id/roles", controller.patchUserRoles);

/* temples + onboarding */
router.get("/temples", controller.listTemples);
router.get("/temples/:id", controller.getTemple);
router.patch("/kyc/:documentId", controller.reviewKyc);
router.patch("/payment-accounts/:id/verify", controller.verifyPaymentAccount);
router.patch("/temples/:id/go-live", controller.goLive);
router.patch("/temples/:id/status", controller.setTempleStatus);

/* audit trail */
router.get("/audit-logs", controller.auditLogs);
router.get("/login-logs", controller.loginLogs);

export default router;
