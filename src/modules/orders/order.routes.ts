import { Router } from "express";
import { requireAuth } from "../../middleware/auth";
import * as bookingController from "./booking.controller";
import * as chadhavaController from "./chadhava.controller";
import * as donationController from "./donation.controller";

/**
 * Order module wiring. server.ts mounts the three routers at
 * /api/bookings, /api/chadhava-requests and /api/donations; creation is
 * guest-friendly (optionalAuth attaches the user globally), history
 * endpoints require login.
 */

const bookingRouter = Router();
bookingRouter.post("/", bookingController.create);
bookingRouter.get("/mine", requireAuth, bookingController.mine);

const chadhavaRouter = Router();
chadhavaRouter.post("/", chadhavaController.create);
chadhavaRouter.get("/mine", requireAuth, chadhavaController.mine);

const donationRouter = Router();
donationRouter.post("/", donationController.create);
donationRouter.get("/mine", requireAuth, donationController.mine);

export { bookingRouter, chadhavaRouter, donationRouter };

// server.ts mounts `orderRoutes.bookingRouter` etc. via the default import.
export default { bookingRouter, chadhavaRouter, donationRouter };
