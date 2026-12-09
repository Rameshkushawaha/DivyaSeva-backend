import { query, withTransaction, type PoolClient } from "../../db";
import type { Row } from "../../types";
import type { OrgScope } from "./org.data";

/**
 * Org admin catalog CRUD (pujas / chadhava campaigns / donation causes).
 * Rows are tenant-owned (org_id + temple_id), list queries filter on the
 * caller's scope, mutations re-verify the row's org in the service layer.
 */

const scopeClause = (alias: string, scope: OrgScope, params: unknown[]): string => {
  // null/null = super admin -> unrestricted; empty ids -> fail-closed.
  if (scope.orgIds === null && scope.templeIds === null) return "TRUE";
  const parts: string[] = [];
  if (scope.orgIds?.length) {
    params.push(scope.orgIds);
    parts.push(`${alias}.org_id = ANY($${params.length}::uuid[])`);
  }
  if (scope.templeIds?.length) {
    params.push(scope.templeIds);
    parts.push(`${alias}.temple_id = ANY($${params.length}::uuid[])`);
  }
  return parts.length ? `(${parts.join(" OR ")})` : "FALSE";
};

const findInScope = (table: string, alias: string, id: string, scope: OrgScope) => {
  const params: unknown[] = [id];
  const where = scopeClause(alias, scope, params);
  return query<Row>(`SELECT * FROM ${table} ${alias} WHERE ${alias}.id = $1 AND ${where}`, params);
};

/* --------------------------------- pujas ---------------------------------- */

export const listPujas = (scope: OrgScope) => {
  const params: unknown[] = [];
  const where = scopeClause("p", scope, params);
  return query<Row>(
    `SELECT p.*, t.name AS scoped_temple_name, t.slug AS temple_slug
     FROM pujas p LEFT JOIN temples t ON t.id = p.temple_id
     WHERE ${where} ORDER BY p.created_at DESC`,
    params,
  );
};

export const findPuja = (id: string, scope: OrgScope) => findInScope("pujas", "p", id, scope);

export const insertPuja = async (
  client: PoolClient,
  values: {
    templeId: string;
    orgId: string;
    slug: string;
    name: string;
    category: string;
    deity: string;
    price: number;
    duration: string;
    image: string;
    templeName: string;
    description: string;
    fullDescription: string | null;
    isPopular: boolean;
  },
) =>
  (
    await client.query<Row>(
      `INSERT INTO pujas (slug, name, category, deity, price, duration, image, temple_name,
       description, full_description, is_popular, org_id, temple_id)
     VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10,$11,$12,$13) RETURNING *`,
      [values.slug, values.name, values.category, values.deity, values.price, values.duration, values.image,
       values.templeName, values.description, values.fullDescription, values.isPopular, values.orgId, values.templeId],
    )
  ).rows;

const PUJA_COLUMNS = [
  "slug", "name", "category", "deity", "price", "duration", "image", "temple_name",
  "description", "full_description", "is_popular", "is_active",
] as const;

export const updatePuja = async (client: PoolClient, id: string, fields: Record<string, unknown>) => {
  const keys = Object.keys(fields).filter((k) => (PUJA_COLUMNS as readonly string[]).includes(k));
  if (!keys.length) return query<Row>("SELECT * FROM pujas WHERE id = $1", [id]);
  const sets = keys.map((k, i) => `${k} = $${i + 2}`).join(", ");
  return (await client.query<Row>(`UPDATE pujas SET ${sets} WHERE id = $1 RETURNING *`, [id, ...keys.map((k) => fields[k])])).rows;
};

export const deactivatePuja = async (client: PoolClient, id: string) =>
  (await client.query<Row>("UPDATE pujas SET is_active = FALSE WHERE id = $1 RETURNING id, is_active", [id])).rows;

/* ------------------------------- campaigns -------------------------------- */

export const listCampaigns = (scope: OrgScope) => {
  const params: unknown[] = [];
  const where = scopeClause("c", scope, params);
  return query<Row>(
    `SELECT c.*, t.name AS scoped_temple_name, t.slug AS temple_slug
     FROM chadhava_campaigns c LEFT JOIN temples t ON t.id = c.temple_id
     WHERE ${where} ORDER BY c.created_at DESC`,
    params,
  );
};

export const findCampaign = (id: string, scope: OrgScope) =>
  findInScope("chadhava_campaigns", "c", id, scope);

export const insertCampaign = async (
  client: PoolClient,
  values: {
    templeId: string;
    orgId: string;
    slug: string;
    name: string;
    label: string;
    eventDate: string | null;
    eventDateLabel: string | null;
    deity: string | null;
    temple: string;
    type: string | null;
    occasion: string | null;
    location: string | null;
    amount: number;
    image: string;
    altText: string | null;
    categories: string[];
    description: string;
  },
) =>
  (
    await client.query<Row>(
      `INSERT INTO chadhava_campaigns (slug, name, label, event_date, event_date_label, deity, temple,
       type, occasion, location, amount, image, alt_text, categories, description, org_id, temple_id)
     VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10,$11,$12,$13,$14,$15,$16,$17) RETURNING *`,
      [values.slug, values.name, values.label, values.eventDate, values.eventDateLabel, values.deity,
       values.temple, values.type, values.occasion, values.location, values.amount, values.image,
       values.altText, values.categories, values.description, values.orgId, values.templeId],
    )
  ).rows;

const CAMPAIGN_COLUMNS = [
  "slug", "name", "label", "event_date", "event_date_label", "deity", "temple", "type",
  "occasion", "location", "amount", "image", "alt_text", "categories", "description", "is_active",
] as const;

export const updateCampaign = async (client: PoolClient, id: string, fields: Record<string, unknown>) => {
  const keys = Object.keys(fields).filter((k) => (CAMPAIGN_COLUMNS as readonly string[]).includes(k));
  if (!keys.length) return query<Row>("SELECT * FROM chadhava_campaigns WHERE id = $1", [id]);
  const sets = keys.map((k, i) => `${k} = $${i + 2}`).join(", ");
  return (await client.query<Row>(`UPDATE chadhava_campaigns SET ${sets} WHERE id = $1 RETURNING *`, [id, ...keys.map((k) => fields[k])])).rows;
};

export const deactivateCampaign = async (client: PoolClient, id: string) =>
  (await client.query<Row>("UPDATE chadhava_campaigns SET is_active = FALSE WHERE id = $1 RETURNING id, is_active", [id])).rows;

/* --------------------------------- causes --------------------------------- */

export const listCauses = (scope: OrgScope) => {
  const params: unknown[] = [];
  const where = scopeClause("c", scope, params);
  return query<Row>(
    `SELECT c.*, t.name AS scoped_temple_name, t.slug AS temple_slug
     FROM donation_causes c LEFT JOIN temples t ON t.id = c.temple_id
     WHERE ${where} ORDER BY c.created_at DESC`,
    params,
  );
};

export const findCause = (id: string, scope: OrgScope) =>
  findInScope("donation_causes", "c", id, scope);

export const insertCause = async (
  client: PoolClient,
  values: {
    templeId: string;
    orgId: string;
    slug: string;
    name: string;
    category: string;
    intention: string;
    suggestedAmount: number;
    image: string;
    altText: string | null;
    description: string;
    detail: string | null;
  },
) =>
  (
    await client.query<Row>(
      `INSERT INTO donation_causes (slug, name, category, intention, suggested_amount, image, alt_text,
       description, detail, org_id, temple_id)
     VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10,$11) RETURNING *`,
      [values.slug, values.name, values.category, values.intention, values.suggestedAmount, values.image,
       values.altText, values.description, values.detail, values.orgId, values.templeId],
    )
  ).rows;

const CAUSE_COLUMNS = [
  "slug", "name", "category", "intention", "suggested_amount", "image", "alt_text",
  "description", "detail", "is_active",
] as const;

export const updateCause = async (client: PoolClient, id: string, fields: Record<string, unknown>) => {
  const keys = Object.keys(fields).filter((k) => (CAUSE_COLUMNS as readonly string[]).includes(k));
  if (!keys.length) return query<Row>("SELECT * FROM donation_causes WHERE id = $1", [id]);
  const sets = keys.map((k, i) => `${k} = $${i + 2}`).join(", ");
  return (await client.query<Row>(`UPDATE donation_causes SET ${sets} WHERE id = $1 RETURNING *`, [id, ...keys.map((k) => fields[k])])).rows;
};

export const deactivateCause = async (client: PoolClient, id: string) =>
  (await client.query<Row>("UPDATE donation_causes SET is_active = FALSE WHERE id = $1 RETURNING id, is_active", [id])).rows;

export { withTransaction };
