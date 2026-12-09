import { query } from "../../db";
import type { Row } from "../../types";

/**
 * Platform content (gyan, rashifal, faqs, reviews, panchang, contact).
 * Ported 1:1 from v1 routes/content.js — these tables stay global.
 */

export interface ArticleRow extends Row {
  slug: string;
  title: string;
  category: string;
  excerpt: string;
  image: string;
}

export const listArticles = (category?: string, q?: string) => {
  const where = ["is_published"];
  const params: unknown[] = [];
  if (category) {
    params.push(category);
    where.push(`category = $${params.length}`);
  }
  if (q) {
    params.push(`%${q.toLowerCase()}%`);
    const i = params.length;
    where.push(`(LOWER(title) LIKE $${i} OR LOWER(excerpt) LIKE $${i})`);
  }
  return query<ArticleRow>(
    `SELECT slug, title, category, excerpt, image
     FROM gyan_articles WHERE ${where.join(" AND ")} ORDER BY sort_order`,
    params,
  );
};

export const findArticleBySlug = (slug: string) =>
  query<ArticleRow & { created_at: Date; updated_at: Date }>(
    `SELECT slug, title, category, excerpt, image, created_at, updated_at
     FROM gyan_articles WHERE slug = $1 AND is_published`,
    [slug],
  );

export interface SignRow extends Row {
  slug: string;
  name_en: string;
  name_hi: string;
  symbol: string;
  sort_order: number;
  text_en: string | null;
  text_hi: string | null;
}

/** Twelve signs + the latest applicable reading, evergreen (NULL date) fallback. */
export const listZodiacSigns = () =>
  query<SignRow>(
    `SELECT z.slug, z.name_en, z.name_hi, z.symbol, z.sort_order,
            COALESCE(latest.text_en, evergreen.text_en) AS text_en,
            COALESCE(latest.text_hi, evergreen.text_hi) AS text_hi
     FROM zodiac_signs z
     LEFT JOIN LATERAL (
       SELECT text_en, text_hi FROM rashifal_readings r
       WHERE r.sign_id = z.id AND r.reading_date IS NOT NULL AND r.reading_date <= CURRENT_DATE
       ORDER BY r.reading_date DESC LIMIT 1
     ) latest ON TRUE
     LEFT JOIN LATERAL (
       SELECT text_en, text_hi FROM rashifal_readings r
       WHERE r.sign_id = z.id AND r.reading_date IS NULL
       LIMIT 1
     ) evergreen ON TRUE
     ORDER BY z.sort_order`,
  );

export const listFaqs = (scope: string) =>
  query(
    `SELECT question, answer FROM faqs WHERE scope = $1 AND is_active ORDER BY sort_order`,
    [scope],
  );

export const listReviews = (scope: string) =>
  query(
    `SELECT author_name, author_city, rating, comment FROM reviews
     WHERE scope = $1 AND is_approved ORDER BY sort_order`,
    [scope],
  );

export const findPanchang = (city: string, beforeDate: string) =>
  query(
    `SELECT entry_date, city, samvat_label, tithi, nakshatra, sunrise, sunset, muhurat
     FROM panchang_entries
     WHERE city = $1 AND entry_date <= $2::date
     ORDER BY entry_date DESC
     LIMIT 1`,
    [city, beforeDate],
  );

export const insertContactMessage = (name: string, email: string, message: string) =>
  query("INSERT INTO contact_messages (name, email, message) VALUES ($1,$2,$3)", [name, email, message]);
