import { Router } from "express";
import * as controller from "./content.controller";

/** Module wiring for /api content: gyan, rashifal, faqs, reviews, panchang, contact. */
const router = Router();

router.get("/gyan-articles", controller.listArticles);
router.get("/gyan-articles/:slug", controller.getArticle);
router.get("/rashifal", controller.rashifal);
router.get("/faqs", controller.faqs);
router.get("/reviews", controller.reviews);
router.get("/panchang", controller.panchang);
router.post("/contact", controller.contact);

export default router;
