import { Router } from "express";
import { requireStaffRole } from "../../middleware/auth";
import * as controller from "./org.controller";

/**
 * Module wiring for /api/org (server.ts mounts orgRoutes here). Temple
 * + payment-account management lives in the temples module; this router
 * covers the overview, staff and catalog CRUD surfaces.
 */
const router = Router();

router.use(requireStaffRole("org_admin", "temple_manager"));

router.get("/overview", controller.overview);

/* staff */
router.get("/staff", controller.listStaff);
router.post("/staff", controller.createStaff);
router.patch("/staff/:userId", controller.patchStaff);

/* pujas (incl. drafts) */
router.get("/pujas", controller.listPujas);
router.post("/pujas", controller.createPuja);
router.put("/pujas/:id", controller.updatePuja);
router.delete("/pujas/:id", controller.deletePuja);

/* chadhava campaigns */
router.get("/campaigns", controller.listCampaigns);
router.post("/campaigns", controller.createCampaign);
router.put("/campaigns/:id", controller.updateCampaign);
router.delete("/campaigns/:id", controller.deleteCampaign);

/* donation causes */
router.get("/causes", controller.listCauses);
router.post("/causes", controller.createCause);
router.put("/causes/:id", controller.updateCause);
router.delete("/causes/:id", controller.deleteCause);

export default router;
