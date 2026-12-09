import { query } from "../../db";
import type { Row } from "../../types";

/**
 * Public catalog reads (ported from v1 routes/catalog.js). Tenant-aware:
 * pujas may be platform templates (org NULL) or temple-scoped, so the
 * active flag alone drives visibility and the owning temple is joined.
 */

export interface PujaListRow extends Row {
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

export interface CampaignRow extends Row {
  slug: string;
  name: string;
  label: string;
  event_date: string | Date | null;
  event_date_label: string | null;
  deity: string | null;
  temple: string;
  type: string | null;
  occasion: string | null;
  location: string | null;
  amount: number;
  image: string;
  alt_text: string | null;
  categories: string[];
  description: string;
}

export interface CauseRow extends Row {
  slug: string;
  name: string;
  category: string;
  intention: string;
  suggested_amount: number;
  image: string;
  alt_text: string | null;
  description: string;
  detail?: string | null;
}

const PUJA_CARD_COLUMNS = `p.slug, p.name, p.category, p.popular_category, p.deity, p.price, p.duration,
       p.image, p.detail_image, p.temple_name, p.description, t.slug AS temple_slug`;

/* --------------------------------- pujas --------------------------------- */

export const listPujas = (category?: string, q?: string) => {
  const where = ["p.is_active"];
  const params: unknown[] = [];
  if (category) {
    params.push(category);
    where.push(`p.category = $${params.length}`);
  }
  if (q) {
    params.push(`%${q.toLowerCase()}%`);
    const i = params.length;
    where.push(
      `(LOWER(p.name) LIKE $${i} OR LOWER(p.deity) LIKE $${i} OR LOWER(p.description) LIKE $${i} OR LOWER(p.category) LIKE $${i})`,
    );
  }
  return query<PujaListRow>(
    `SELECT ${PUJA_CARD_COLUMNS}
     FROM pujas p
     LEFT JOIN temples t ON t.id = p.temple_id
     WHERE ${where.join(" AND ")}
     ORDER BY p.is_popular DESC, p.sort_order`,
    params,
  );
};

export const findPujaBySlug = (slug: string) =>
  query<PujaListRow & { full_description: string | null; temple_id: string | null }>(
    `SELECT ${PUJA_CARD_COLUMNS}, p.full_description, p.temple_id
     FROM pujas p
     LEFT JOIN temples t ON t.id = p.temple_id
     WHERE p.slug = $1 AND p.is_active`,
    [slug],
  );

/* ------------------------------- offerings -------------------------------- */

export const listOfferings = () =>
  query(
    `SELECT slug, name, category, price, image, description
     FROM offerings WHERE is_active ORDER BY sort_order`,
  );

/* -------------------------------- campaigns ------------------------------- */

const CAMPAIGN_COLUMNS = `slug, name, label, event_date, event_date_label, deity, temple, type, occasion,
       location, amount, image, alt_text, categories, description`;

export const listCampaigns = (category?: string, q?: string) => {
  const where = ["is_active"];
  const params: unknown[] = [];
  if (category) {
    params.push(category);
    where.push(`$${params.length} = ANY(categories)`);
  }
  if (q) {
    params.push(`%${q.toLowerCase()}%`);
    const i = params.length;
    where.push(
      `(LOWER(name) LIKE $${i} OR LOWER(description) LIKE $${i} OR LOWER(temple) LIKE $${i} OR
        LOWER(location) LIKE $${i} OR LOWER(type) LIKE $${i} OR LOWER(occasion) LIKE $${i} OR
        LOWER(deity) LIKE $${i} OR LOWER(COALESCE(event_date_label, '')) LIKE $${i} OR CAST(amount AS TEXT) LIKE $${i})`,
    );
  }
  // Upcoming events surface first; undated campaigns keep sort_order after them.
  return query<CampaignRow>(
    `SELECT ${CAMPAIGN_COLUMNS}
     FROM chadhava_campaigns WHERE ${where.join(" AND ")}
     ORDER BY event_date ASC NULLS LAST, sort_order`,
    params,
  );
};

export const findCampaignBySlug = (slug: string) =>
  query<CampaignRow>(`SELECT ${CAMPAIGN_COLUMNS} FROM chadhava_campaigns WHERE slug = $1 AND is_active`, [slug]);

export const campaignOfferings = (slug: string) =>
  query(
    `SELECT o.slug, o.name, o.category, o.price, o.image, o.description
     FROM campaign_offerings co
     JOIN offerings o ON o.id = co.offering_id AND o.is_active
     WHERE co.campaign_id = (SELECT id FROM chadhava_campaigns WHERE slug = $1)
     ORDER BY co.sort_order`,
    [slug],
  );

/* ---------------------------- donation causes ----------------------------- */

const CAUSE_COLUMNS = `slug, name, category, intention, suggested_amount, image, alt_text, description`;

export const listCauses = () =>
  query<CauseRow>(
    `SELECT ${CAUSE_COLUMNS} FROM donation_causes WHERE is_active ORDER BY sort_order`,
  );

export const findCauseBySlug = (slug: string) =>
  query<CauseRow & { detail: string | null }>(
    `SELECT ${CAUSE_COLUMNS}, detail FROM donation_causes WHERE slug = $1 AND is_active`,
    [slug],
  );

/* ------------------------ packages + time slots --------------------------- */

export const listPackages = () =>
  query(
    `SELECT code, name, default_devotees FROM puja_packages WHERE is_active ORDER BY sort_order`,
  );

export const listTimeSlots = () =>
  query(
    `SELECT id, start_time, label FROM puja_time_slots WHERE is_active ORDER BY sort_order`,
  );
