import type { Request, Response } from "express";
import { asyncRoute } from "../../utils";
import * as data from "./home.data";

/**
 * Controller for the home dashboard + search. Reads only, so validation
 * is a simple query-string coercion; responses keep the v1 wrapper keys.
 */

const TODAY = (): string => new Date().toISOString().slice(0, 10);

export const getHome = asyncRoute(async (req: Request, res: Response) => {
  const rawCity = req.query.city;
  const city = typeof rawCity === "string" && rawCity.trim() ? rawCity.trim() : "Varanasi";
  const [pujas, offerings, temples, panchang, faqs] = await Promise.all([
    data.homePujas(),
    data.homeOfferings(),
    data.homeTemples(),
    data.panchangFor(city, TODAY()),
    data.homeFaqs(),
  ]);
  res.json({
    pujas,
    offerings,
    temples,
    panchang: panchang[0] || null,
    faqs,
  });
});

export const search = asyncRoute(async (req: Request, res: Response) => {
  const raw = typeof req.query.q === "string" ? req.query.q.trim() : "";
  const like = raw ? `%${raw.toLowerCase()}%` : null;
  const [pujas, offerings, temples] = await Promise.all([
    data.searchPujas(like),
    data.searchOfferings(like),
    data.searchTemples(like),
  ]);
  res.json({ query: raw, pujas, offerings, temples });
});
