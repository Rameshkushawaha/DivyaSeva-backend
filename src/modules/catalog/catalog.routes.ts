import { Router } from "express";
import * as controller from "./catalog.controller";

/**
 * Module wiring for the public catalog. Mounted at /api; temple routes
 * live in the temples module, so no /temples paths here.
 */
const router = Router();

router.get("/pujas", controller.listPujas);
router.get("/pujas/:slug", controller.getPuja);
router.get("/offerings", controller.listOfferings);
router.get("/campaigns", controller.listCampaigns);
router.get("/campaigns/:slug", controller.getCampaign);
router.get("/donation-causes", controller.listCauses);
router.get("/donation-causes/:slug", controller.getCause);
router.get("/puja-packages", controller.listPackages);
router.get("/puja-time-slots", controller.listTimeSlots);

export default router;
