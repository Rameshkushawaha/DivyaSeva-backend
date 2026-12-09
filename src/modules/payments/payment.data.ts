import { query, withTransaction, type PoolClient } from "../../db";
import type { Row } from "../../types";

/**
 * Payment data access. Target tables are picked from a closed map in the
 * service layer (never from user input), so dynamic SQL here is safe.
 */

export interface PaymentRow extends Row {
  id: string;
  reference_no: string;
  org_id: string | null;
  temple_id: string | null;
  request_type: "booking" | "chadhava" | "donation";
  booking_id: string | null;
  chadhava_req_id: string | null;
  donation_id: string | null;
  method: string;
  upi_app: string | null;
  amount: number;
  status: string;
  gateway_order_id: string | null;
  paid_at: Date | null;
  created_at: Date;
}

export interface TargetRow extends Row {
  id: string;
  amount: number;
  org_id: string | null;
  temple_id: string | null;
  status: string;
}

export interface UpiAccountRow extends Row {
  upi_vpa: string | null;
  qr_image_url: string | null;
}

export const findTarget = (
  client: PoolClient,
  table: string,
  amountCol: string,
  referenceNo: string,
) =>
  client.query<TargetRow>(
    `SELECT id, ${amountCol} AS amount, org_id, temple_id, status FROM ${table} WHERE reference_no = $1`,
    [referenceNo],
  ).then((r) => r.rows);

export const findVerifiedUpiAccount = (client: PoolClient, templeId: string) =>
  client.query<UpiAccountRow>(
    `SELECT upi_vpa, qr_image_url FROM payment_accounts
     WHERE temple_id = $1 AND method = 'upi_qr' AND is_verified AND is_active
     ORDER BY created_at DESC LIMIT 1`,
    [templeId],
  ).then((r) => r.rows);

export const deletePaymentsForTarget = (client: PoolClient, idCol: string, targetId: string) =>
  client.query(`DELETE FROM payments WHERE ${idCol} = $1`, [targetId]);

export interface InsertPaymentValues {
  referenceNo: string;
  requestType: string;
  idCol: string;
  targetId: string;
  orgId: string | null;
  templeId: string | null;
  method: string;
  upiApp: string | null;
  amount: number;
  accountId?: string | null;
}

export const insertPayment = async (client: PoolClient, v: InsertPaymentValues) =>
  (
    await client.query<PaymentRow>(
      `INSERT INTO payments (reference_no, request_type, ${v.idCol}, org_id, temple_id,
       payment_account_id, method, upi_app, amount, status)
     VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9,'selected')
     RETURNING *`,
      [v.referenceNo, v.requestType, v.targetId, v.orgId, v.templeId, v.accountId ?? null, v.method, v.upiApp, v.amount],
    )
  ).rows;

export const findPaymentByReference = (client: PoolClient, referenceNo: string) =>
  client.query<PaymentRow>(
    `SELECT * FROM payments WHERE reference_no = $1`,
    [referenceNo],
  ).then((r) => r.rows);

export const markPaymentPaid = (client: PoolClient, paymentId: string, gatewayPaymentId: string | null) =>
  client.query<PaymentRow>(
    `UPDATE payments SET status = 'paid', paid_at = now(),
       gateway_payment_id = COALESCE($2, gateway_payment_id)
     WHERE id = $1 RETURNING *`,
    [paymentId, gatewayPaymentId],
  ).then((r) => r.rows);

export const confirmTarget = (client: PoolClient, table: string, targetId: string) =>
  client.query(
    `UPDATE ${table} SET status = 'confirmed' WHERE id = $1`,
    [targetId],
  );

export const insertGatewayEvent = (
  client: PoolClient,
  values: {
    provider: string;
    eventType: string;
    orderId: string | null;
    paymentId: string | null;
    payload: unknown;
    signatureValid: boolean;
    status: string;
  },
) =>
  client.query<{ id: string }>(
    `INSERT INTO gateway_events (provider, event_type, order_id, payment_id, payload, signature_valid, status)
     VALUES ($1,$2,$3,$4,$5,$6,$7) RETURNING id`,
    [values.provider, values.eventType, values.orderId, values.paymentId, JSON.stringify(values.payload), values.signatureValid, values.status],
  ).then((r) => r.rows);

/** GET /payments/mine — v1 shape. */
export const listMyPayments = (userId: string) =>
  query(
    `SELECT pay.reference_no, pay.request_type, pay.method, pay.amount, pay.status, pay.created_at
     FROM payments pay
     LEFT JOIN bookings b ON pay.booking_id = b.id
     LEFT JOIN chadhava_requests cr ON pay.chadhava_req_id = cr.id
     LEFT JOIN donations d ON pay.donation_id = d.id
     WHERE b.user_id = $1 OR cr.user_id = $1 OR d.user_id = $1
     ORDER BY pay.created_at DESC`,
    [userId],
  );

export const findPaymentWithTargetType = (referenceNo: string) =>
  query<PaymentRow & { target_type: string }>(
    `SELECT pay.*, pay.request_type AS target_type FROM payments pay WHERE pay.reference_no = $1`,
    [referenceNo],
  );

export { withTransaction };
