import { query } from "../../db";
import type { Row } from "../../types";

/**
 * Data access for the home dashboard + universal search (ported 1:1
 * from v1 routes/home.js, with v2 tenancy: temples must be LIVE and
 * pujas expose the owning temple slug for tenant-aware deep links).
 */

export interface HomePujaRow extends Row {
  slug: string;
  name: string;
  category: string;
  popular_category: string | null;
  deity: string;
  price: number;
  duration: string;
  image: string;
  detail_image: string | null;
  temple_name: string;
  description: string;
  temple_slug: string | null;
}

export interface HomeOfferingRow extends Row {
  slug: string;
  name: string;
  category: string;
  price: number;
  image: string;
  description: string;
}

export interface HomeTempleRow extends Row {
  slug: string;
  name: string;
  city: string;
  state: string;
  region: string;
  deity: string;
  image: string;
  image_fallback: string | null;
  description: string;
}

export interface PanchangRow extends Row {
  entry_date: string | Date;
  city: string;
  samvat_label: string;
  tithi: string | null;
  nakshatra: string | null;
  sunrise: string | null;
  sunset: string | null;
  muhurat: string | null;
}

export interface FaqRow extends Row {
  question: string;
  answer: string;
}

/** Popular pujas for the home rail (8 slots in v2, temple slug joined). */
export const homePujas = () =>
  query<HomePujaRow>(
    `SELECT p.slug, p.name, p.category, p.popular_category, p.deity, p.price, p.duration,
            p.image, p.detail_image, p.temple_name, p.description, t.slug AS temple_slug
     FROM pujas p
     LEFT JOIN temples t ON t.id = p.temple_id
     WHERE p.is_active AND p.is_popular
     ORDER BY p.sort_order
     LIMIT 8`,
  );

export const homeOfferings = () =>
  query<HomeOfferingRow>(
    `SELECT slug, name, category, price, image, description
     FROM offerings WHERE is_active ORDER BY sort_order`,
  );

/** Home directory shows live temples only (onboarding state machine). */
export const homeTemples = () =>
  query<HomeTempleRow>(
    `SELECT slug, name, city, state, region, deity, image, image_fallback, description
     FROM temples WHERE is_active AND status = 'live'
     ORDER BY sort_order
     LIMIT 6`,
  );

/** Latest panchang entry on or before the requested day (UNIQUE(entry_date, city)). */
export const panchangFor = (city: string, beforeDate: string) =>
  query<PanchangRow>(
    `SELECT entry_date, city, samvat_label, tithi, nakshatra, sunrise, sunset, muhurat
     FROM panchang_entries
     WHERE city = $1 AND entry_date <= $2::date
     ORDER BY entry_date DESC
     LIMIT 1`,
    [city, beforeDate],
  );

/** Platform-level home FAQs (org_id NULL = platform content). */
export const homeFaqs = () =>
  query<FaqRow>(
    `SELECT question, answer FROM faqs
     WHERE scope = 'home' AND is_active AND org_id IS NULL
     ORDER BY sort_order`,
  );

/* -------------------------------- search --------------------------------- */

const likeMatcher = (columns: string[]): string =>
  `(${columns.map((c) => `LOWER(COALESCE(${c}, '')) LIKE $1`).join(" OR ")})`;

export const searchPujas = (like: string | null) =>
  query(
    `SELECT p.slug, p.name, p.category, p.deity, p.price, p.image, p.description, t.slug AS temple_slug
     FROM pujas p
     LEFT JOIN temples t ON t.id = p.temple_id
     WHERE p.is_active AND ${like ? likeMatcher(["p.name", "p.description", "p.category", "p.deity"]) : "TRUE"}`,
    like ? [like] : [],
  );

export const searchOfferings = (like: string | null) =>
  query(
    `SELECT slug, name, category, price, image, description
     FROM offerings WHERE is_active AND ${like ? likeMatcher(["name", "description", "category"]) : "TRUE"}`,
    like ? [like] : [],
  );

export const searchTemples = (like: string | null) =>
  query(
    `SELECT slug, name, city, state, region, deity, image, image_fallback, description
     FROM temples
     WHERE is_active AND status = 'live' AND ${like ? likeMatcher(["name", "description", "city", "state", "deity"]) : "TRUE"}`,
    like ? [like] : [],
  );
