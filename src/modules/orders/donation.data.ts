import { query, withTransaction, type PoolClient } from "../../db";
import type { Row } from "../../types";

/** Donation data access: cause lookup, insert, optional demo payment, history. */

export interface CauseScopeRow extends Row {
  id: string;
  name: string;
  org_id: string;
  temple_id: string;
}

export interface InsertedDonation extends Row {
  id: string;
  reference_no: string;
  amount: number;
}

export const findActiveCauseBySlug = async (client: PoolClient, slug: string) =>
  (await client.query<CauseScopeRow>(
    "SELECT id, name, org_id, temple_id FROM donation_causes WHERE slug = $1 AND is_active",
    [slug],
  )).rows;

export const insertDonation = async (
  client: PoolClient,
  values: {
    referenceNo: string;
    userId: string | null;
    causeId: string;
    orgId: string;
    templeId: string;
    sevaType: string;
    amount: number;
    devoteeName: string;
    phone: string;
    email: string | null;
    donationDate: string;
    panNumber: string | null;
    country: string;
    state: string | null;
    city: string | null;
    landmark: string | null;
    address: string | null;
    postalCode: string | null;
    purpose: string | null;
  },
) =>
  (
    await client.query<InsertedDonation>(
      `INSERT INTO donations
       (reference_no, user_id, cause_id, org_id, temple_id, seva_type, amount,
        devotee_name, phone, email, donation_date, pan_number,
        country, state, city, landmark, address, postal_code, purpose)
     VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10,$11,$12,$13,$14,$15,$16,$17,$18,$19)
     RETURNING id, reference_no, amount`,
      [
        values.referenceNo, values.userId, values.causeId, values.orgId, values.templeId,
        values.sevaType, values.amount, values.devoteeName, values.phone, values.email,
        values.donationDate, values.panNumber, values.country, values.state, values.city,
        values.landmark, values.address, values.postalCode, values.purpose,
      ],
    )
  ).rows;

/** Optional v1-style placeholder payment (status selected, no money moved). */
export const insertPlaceholderPayment = (
  client: PoolClient,
  referenceNo: string,
  donationId: string,
  orgId: string,
  templeId: string,
  method: string,
  amount: number,
) =>
  client.query(
    `INSERT INTO payments (reference_no, request_type, donation_id, org_id, temple_id, method, amount, status)
     VALUES ($1,'donation',$2,$3,$4,$5,$6,'selected')`,
    [referenceNo, donationId, orgId, templeId, method, amount],
  );

/** GET /donations/mine — v1 shape (cause labels). */
export const listMyDonations = (userId: string) =>
  query(
    `SELECT d.reference_no, d.seva_type, d.amount, d.devotee_name, d.donation_date,
            d.purpose, d.status, d.created_at, c.name AS cause_name, c.slug AS cause_slug
     FROM donations d JOIN donation_causes c ON c.id = d.cause_id
     WHERE d.user_id = $1
     ORDER BY d.created_at DESC`,
    [userId],
  );

export { withTransaction };
