import { query, withTransaction, type PoolClient } from "../../db";
import type { Row } from "../../types";

/**
 * Staff workspace data access. List queries take a caller-scope WHERE
 * fragment built by the service (role-aware, tenant-safe).
 */

export interface StaffBookingRow extends Row {
  id: string;
  reference_no: string;
  org_id: string;
  temple_id: string;
  temple_name: string | null;
  puja_name: string;
  package_name: string;
  preferred_date: string | Date;
  devotees: number;
  participants: string;
  total_amount: number;
  status: string;
  performed_status: string;
  performed_at: Date | null;
  assigned_pujari_id: string | null;
  pujari_name: string | null;
  created_at: Date;
}

export interface StaffChadhavaRow extends Row {
  id: string;
  reference_no: string;
  org_id: string;
  temple_id: string;
  temple_name: string | null;
  campaign_name: string;
  devotee_name: string;
  phone: string;
  total_amount: number;
  status: string;
  performed_status: string;
  performed_at: Date | null;
  assigned_pujari_id: string | null;
  pujari_name: string | null;
  created_at: Date;
}

const BOOKING_SELECT = `SELECT b.id, b.reference_no, b.org_id, b.temple_id, t.name AS temple_name,
       p.name AS puja_name, pk.name AS package_name, b.preferred_date, b.devotees,
       b.participants, b.total_amount, b.status, b.performed_status, b.performed_at,
       b.assigned_pujari_id, u.full_name AS pujari_name, b.created_at
     FROM bookings b
     JOIN pujas p ON p.id = b.puja_id
     JOIN puja_packages pk ON pk.code = b.package_code
     LEFT JOIN temples t ON t.id = b.temple_id
     LEFT JOIN users u ON u.id = b.assigned_pujari_id`;

const CHADHAVA_SELECT = `SELECT r.id, r.reference_no, r.org_id, r.temple_id, t.name AS temple_name,
       c.name AS campaign_name, r.devotee_name, r.phone, r.total_amount, r.status,
       r.performed_status, r.performed_at, r.assigned_pujari_id, u.full_name AS pujari_name,
       r.created_at
     FROM chadhava_requests r
     JOIN chadhava_campaigns c ON c.id = r.campaign_id
     LEFT JOIN temples t ON t.id = r.temple_id
     LEFT JOIN users u ON u.id = r.assigned_pujari_id`;

export const listBookings = (scope: string, params: unknown[], status?: string) =>
  query<StaffBookingRow>(
    `${BOOKING_SELECT}
     WHERE ${scope} ${status ? "AND b.status = $" + (params.length + 1) : ""}
     ORDER BY b.created_at DESC LIMIT 200`,
    status ? [...params, status] : params,
  );

export const findBookingInScope = (scope: string, params: unknown[], id: string) =>
  query<StaffBookingRow>(
    `${BOOKING_SELECT} WHERE ${scope} AND b.id = $${params.length + 1}`,
    [...params, id],
  );

export const listBookingAddons = (bookingId: string) =>
  query(
    `SELECT ba.quantity, ba.unit_price, o.name, o.slug
     FROM booking_addons ba JOIN offerings o ON o.id = ba.offering_id
     WHERE ba.booking_id = $1 ORDER BY o.name`,
    [bookingId],
  );

export const listChadhava = (scope: string, params: unknown[], status?: string) =>
  query<StaffChadhavaRow>(
    `${CHADHAVA_SELECT}
     WHERE ${scope} ${status ? "AND r.status = $" + (params.length + 1) : ""}
     ORDER BY r.created_at DESC LIMIT 200`,
    status ? [...params, status] : params,
  );

export const findChadhavaInScope = (scope: string, params: unknown[], id: string) =>
  query<StaffChadhavaRow>(
    `${CHADHAVA_SELECT} WHERE ${scope} AND r.id = $${params.length + 1}`,
    [...params, id],
  );

/** Overview counters for the caller's scope (performed pipeline). */
export const bookingStats = (scope: string, params: unknown[]) =>
  query<{ assigned: string; scheduled: string; in_progress: string; completed: string }>(
    `SELECT
       COUNT(*) FILTER (WHERE b.assigned_pujari_id IS NOT NULL)::text AS assigned,
       COUNT(*) FILTER (WHERE b.performed_status = 'scheduled')::text AS scheduled,
       COUNT(*) FILTER (WHERE b.performed_status = 'in_progress')::text AS in_progress,
       COUNT(*) FILTER (WHERE b.performed_status = 'completed')::text AS completed
     FROM bookings b WHERE ${scope}`,
    params,
  );

export const upcomingBookings = (scope: string, params: unknown[]) =>
  query<StaffBookingRow>(
    `${BOOKING_SELECT}
     WHERE ${scope} AND b.preferred_date >= CURRENT_DATE AND b.status IN ('pending','confirmed')
     ORDER BY b.preferred_date ASC LIMIT 8`,
    params,
  );

export const chadhavaStats = (scope: string, params: unknown[]) =>
  query<{ assigned: string; scheduled: string; in_progress: string; completed: string }>(
    `SELECT
       COUNT(*) FILTER (WHERE r.assigned_pujari_id IS NOT NULL)::text AS assigned,
       COUNT(*) FILTER (WHERE r.performed_status = 'scheduled')::text AS scheduled,
       COUNT(*) FILTER (WHERE r.performed_status = 'in_progress')::text AS in_progress,
       COUNT(*) FILTER (WHERE r.performed_status = 'completed')::text AS completed
     FROM chadhava_requests r WHERE ${scope}`,
    params,
  );

export const upcomingChadhava = (scope: string, params: unknown[]) =>
  query<StaffChadhavaRow>(
    `${CHADHAVA_SELECT}
     WHERE ${scope} AND r.status IN ('pending','confirmed')
     ORDER BY r.created_at DESC LIMIT 8`,
    params,
  );

/* ------------------------------ mutations --------------------------------- */

export const assignPujari = (client: PoolClient, kind: "bookings" | "chadhava_requests", id: string, pujariUserId: string) =>
  client.query<Row>(
    `UPDATE ${kind} SET assigned_pujari_id = $2, performed_status = 'scheduled' WHERE id = $1 RETURNING id`,
    [id, pujariUserId],
  );

export const updatePerformance = (
  client: PoolClient,
  kind: "bookings" | "chadhava_requests",
  id: string,
  performedStatus: string,
  performedAt: Date,
) =>
  client.query<Row>(
    `UPDATE ${kind} SET performed_status = $2, performed_at = $3 WHERE id = $1 RETURNING id`,
    [id, performedStatus, performedAt],
  );

export const updateStatus = (client: PoolClient, kind: "bookings" | "chadhava_requests", id: string, status: string) =>
  client.query<Row>(
    `UPDATE ${kind} SET status = $2 WHERE id = $1 RETURNING id`,
    [id, status],
  );

/** Target pujari must hold the role for the temple (user_roles or temple_staff). */
export const pujariExistsForTemple = (client: PoolClient, templeId: string, userId: string) =>
  client.query<{ ok: boolean }>(
    `SELECT EXISTS (
       SELECT 1 FROM user_roles
       WHERE user_id = $2 AND role = 'pujari' AND temple_id = $1 AND is_active
     ) OR EXISTS (
       SELECT 1 FROM temple_staff
       WHERE user_id = $2 AND temple_id = $1 AND staff_role = 'pujari'
     ) AS ok`,
    [templeId, userId],
  ).then((r) => r.rows);

export const pujariUserActive = (client: PoolClient, userId: string) =>
  client.query<{ ok: boolean }>(
    "SELECT is_active AS ok FROM users WHERE id = $1",
    [userId],
  ).then((r) => r.rows);

export { withTransaction };

/** Active pujaris (user_roles) for the caller's scoped temples. */
export const listScopedPujaris = (scopeSql: string, params: unknown[]) =>
  query<{ user_id: string; full_name: string; temple_id: string; temple_name: string; specialization: string | null }>(
    `SELECT DISTINCT ur.user_id, u.full_name, ur.temple_id, t.name AS temple_name, ts.specialization
     FROM user_roles ur
     JOIN users u ON u.id = ur.user_id AND u.is_active
     JOIN temples t ON t.id = ur.temple_id
     LEFT JOIN temple_staff ts ON ts.temple_id = ur.temple_id AND ts.user_id = ur.user_id
     WHERE ur.role = 'pujari' AND ur.is_active AND (${scopeSql.replace(/\br\./g, "ur.").replace(/\bb\./g, "ur.")})
     ORDER BY t.name, u.full_name`,
    params,
  );
