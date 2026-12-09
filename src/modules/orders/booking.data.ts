import { query, withTransaction, type PoolClient } from "../../db";
import type { Row } from "../../types";

/** Booking data access: price lookups + insert (all inside caller's tx). */

export interface PujaPriceRow extends Row {
  id: string;
  name: string;
  price: number;
  org_id: string | null;
  temple_id: string | null;
}

export interface TempleIdRow extends Row {
  id: string;
  org_id: string;
}

export interface InsertedBooking extends Row {
  id: string;
  reference_no: string;
  total_amount: number;
}

export const findActivePujaBySlug = async (client: PoolClient, slug: string) =>
  (await client.query<PujaPriceRow>(
    "SELECT id, name, price, org_id, temple_id FROM pujas WHERE slug = $1 AND is_active",
    [slug],
  )).rows;

export const findActivePackage = async (client: PoolClient, code: string) =>
  (await client.query<{ code: string }>(
    "SELECT code FROM puja_packages WHERE code = $1 AND is_active",
    [code],
  )).rows;

export const findActiveTempleBySlug = async (client: PoolClient, slug: string) =>
  (await client.query<TempleIdRow>("SELECT id, org_id FROM temples WHERE slug = $1 AND is_active", [slug])).rows;

export const findActiveTimeSlot = async (client: PoolClient, id: string) =>
  (await client.query<{ id: string }>("SELECT id FROM puja_time_slots WHERE id = $1 AND is_active", [id])).rows;

/** Legacy alias: resolve a "HH:MM" start_time (e.g. "07:00") to the active slot id. */
export const findActiveTimeSlotByStartTime = async (client: PoolClient, startTime: string) =>
  (await client.query<{ id: string }>(
    "SELECT id FROM puja_time_slots WHERE start_time = $1::time AND is_active",
    [startTime],
  )).rows;

export interface OfferingPriceRow extends Row {
  id: string;
  name: string;
  price: number;
}

export const findActiveOfferingBySlug = async (client: PoolClient, slug: string) =>
  (await client.query<OfferingPriceRow>(
    "SELECT id, name, price FROM offerings WHERE slug = $1 AND is_active",
    [slug],
  )).rows;

export interface InsertBookingValues {
  referenceNo: string;
  userId: string | null;
  pujaId: string;
  packageCode: string;
  orgId: string;
  templeId: string;
  templeIdChosen: string | null;
  preferredDate: string;
  timeSlotId: string | null;
  devotees: number;
  participants: string;
  gotra: string | null;
  whatsappNumber: string;
  callingNumber: string;
  aashirwadBox: boolean;
  pujaAmount: number;
  addonsAmount: number;
  totalAmount: number;
}

export const insertBooking = async (client: PoolClient, v: InsertBookingValues) =>
  (
    await client.query<InsertedBooking>(
      `INSERT INTO bookings
       (reference_no, user_id, puja_id, package_code, org_id, temple_id, temple_id_chosen,
        preferred_date, time_slot_id, devotees, participants, gotra, whatsapp_number,
        calling_number, aashirwad_box, puja_amount, addons_amount, total_amount)
     VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10,$11,$12,$13,$14,$15,$16,$17,$18)
     RETURNING id, reference_no, total_amount`,
      [
        v.referenceNo, v.userId, v.pujaId, v.packageCode, v.orgId, v.templeId, v.templeIdChosen,
        v.preferredDate, v.timeSlotId, v.devotees, v.participants, v.gotra, v.whatsappNumber,
        v.callingNumber, v.aashirwadBox, v.pujaAmount, v.addonsAmount, v.totalAmount,
      ],
    )
  ).rows;

export const insertBookingAddon = (
  client: PoolClient,
  bookingId: string,
  offeringId: string,
  quantity: number,
  unitPrice: number,
) =>
  client.query(
    "INSERT INTO booking_addons (booking_id, offering_id, quantity, unit_price) VALUES ($1,$2,$3,$4)",
    [bookingId, offeringId, quantity, unitPrice],
  );

/** GET /bookings/mine — v1 shape with puja/temple/package labels + addons JSON. */
export const listMyBookings = (userId: string) =>
  query(
    `SELECT b.reference_no, b.preferred_date, b.devotees, b.participants, b.gotra,
            b.whatsapp_number, b.calling_number, b.aashirwad_box, b.puja_amount,
            b.addons_amount, b.total_amount, b.status, b.created_at,
            p.name AS puja_name, p.slug AS puja_slug, p.duration,
            pk.name AS package_name, t.name AS temple_name, ts.label AS time_label,
            COALESCE(
              (SELECT json_agg(json_build_object('name', o.name, 'quantity', ba.quantity, 'unitPrice', ba.unit_price)
                               ORDER BY o.name)
                 FROM booking_addons ba JOIN offerings o ON o.id = ba.offering_id
                WHERE ba.booking_id = b.id),
              '[]'::json) AS addons
     FROM bookings b
     JOIN pujas p ON p.id = b.puja_id
     JOIN puja_packages pk ON pk.code = b.package_code
     LEFT JOIN temples t ON t.id = b.temple_id
     LEFT JOIN puja_time_slots ts ON ts.id = b.time_slot_id
     WHERE b.user_id = $1
     ORDER BY b.created_at DESC`,
    [userId],
  );

export { withTransaction };
