import { query, withTransaction, type PoolClient } from "../../db";
import type { Row } from "../../types";

/** Chadhava request data access: campaign lookup, insert, my-history. */

export interface CampaignPriceRow extends Row {
  id: string;
  name: string;
  amount: number;
  org_id: string;
  temple_id: string;
}

export interface ChadhavaAddonRow extends Row {
  id: string;
  price: number;
}

export interface InsertedRequest extends Row {
  id: string;
  reference_no: string;
  total_amount: number;
}

export const findActiveCampaignBySlug = async (client: PoolClient, slug: string) =>
  (await client.query<CampaignPriceRow>(
    "SELECT id, name, amount, org_id, temple_id FROM chadhava_campaigns WHERE slug = $1 AND is_active",
    [slug],
  )).rows;

export const findActiveOfferingBySlug = async (client: PoolClient, slug: string) =>
  (await client.query<ChadhavaAddonRow>("SELECT id, price FROM offerings WHERE slug = $1 AND is_active", [slug])).rows;

export interface InsertChadhavaValues {
  referenceNo: string;
  userId: string | null;
  campaignId: string;
  orgId: string;
  templeId: string;
  devoteeName: string;
  phone: string;
  gotra: string | null;
  intention: string | null;
  campaignAmount: number;
  addonsAmount: number;
  totalAmount: number;
  paymentMethod: string | null;
}

export const insertChadhavaRequest = async (client: PoolClient, v: InsertChadhavaValues) =>
  (
    await client.query<InsertedRequest>(
      `INSERT INTO chadhava_requests
       (reference_no, user_id, campaign_id, org_id, temple_id, package_code,
        devotee_name, phone, gotra, intention,
        campaign_amount, addons_amount, total_amount, payment_method)
     VALUES ($1,$2,$3,$4,$5,'individual',$6,$7,$8,$9,$10,$11,$12,$13)
     RETURNING id, reference_no, total_amount`,
      [v.referenceNo, v.userId, v.campaignId, v.orgId, v.templeId, v.devoteeName, v.phone,
       v.gotra, v.intention, v.campaignAmount, v.addonsAmount, v.totalAmount, v.paymentMethod],
    )
  ).rows;

/** Optional v1-style placeholder payment (status selected, no money moved). */
export const insertPlaceholderPayment = (
  client: PoolClient,
  referenceNo: string,
  requestId: string,
  orgId: string,
  templeId: string,
  method: string,
  amount: number,
) =>
  client.query(
    `INSERT INTO payments (reference_no, request_type, chadhava_req_id, org_id, temple_id, method, amount, status)
     VALUES ($1,'chadhava',$2,$3,$4,$5,$6,'selected')`,
    [referenceNo, requestId, orgId, templeId, method, amount],
  );

export const insertRequestAddon = (
  client: PoolClient,
  requestId: string,
  offeringId: string,
  quantity: number,
  unitPrice: number,
) =>
  client.query(
    "INSERT INTO chadhava_request_addons (request_id, offering_id, quantity, unit_price) VALUES ($1,$2,$3,$4)",
    [requestId, offeringId, quantity, unitPrice],
  );

/** GET /chadhava-requests/mine — v1 shape (campaign labels + addons JSON). */
export const listMyRequests = (userId: string) =>
  query(
    `SELECT r.reference_no, r.devotee_name, r.phone, r.gotra, r.intention,
            r.campaign_amount, r.addons_amount, r.total_amount, r.payment_method,
            r.status, r.created_at,
            c.name AS campaign_name, c.slug AS campaign_slug,
            c.event_date, c.event_date_label, c.temple AS campaign_temple,
            COALESCE(
              (SELECT json_agg(json_build_object('name', o.name, 'quantity', ra.quantity, 'unitPrice', ra.unit_price)
                               ORDER BY o.name)
                 FROM chadhava_request_addons ra JOIN offerings o ON o.id = ra.offering_id
                WHERE ra.request_id = r.id),
              '[]'::json) AS addons
     FROM chadhava_requests r
     JOIN chadhava_campaigns c ON c.id = r.campaign_id
     WHERE r.user_id = $1
     ORDER BY r.created_at DESC`,
    [userId],
  );

export { withTransaction };
