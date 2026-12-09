import { Router } from "express";
import * as controller from "./home.controller";

/** Module wiring: GET /api/home and GET /api/search (public, guest-friendly). */
const router = Router();

router.get("/home", controller.getHome);
router.get("/search", controller.search);

export default router;
