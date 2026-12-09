import { Router } from "express";
import { requireStaffRole } from "../../middleware/auth";
import * as controller from "./staff.controller";

/**
 * Module wiring for /api/staff. The whole workspace needs one of the
 * three staff roles; per-row tenant scoping lives in staff.service.ts.
 */
const router = Router();

router.use(requireStaffRole("org_admin", "temple_manager", "pujari"));

router.get("/overview", controller.overview);

/* bookings */
router.get("/pujaris", controller.listPujaris);
router.get("/bookings", controller.listBookings);
router.get("/bookings/:id", controller.getBooking);
router.patch("/bookings/:id/assign", controller.assignBooking);
router.patch("/bookings/:id/performance", controller.bookingPerformance);
router.patch("/bookings/:id/status", controller.bookingStatus);

/* chadhava requests */
router.get("/chadhava", controller.listChadhava);
router.get("/chadhava/:id", controller.getChadhava);
router.patch("/chadhava/:id/assign", controller.assignChadhava);
router.patch("/chadhava/:id/performance", controller.chadhavaPerformance);
router.patch("/chadhava/:id/status", controller.chadhavaStatus);

export default router;
