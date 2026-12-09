import crypto from "crypto";
import type { Request } from "express";
import { config } from "../../config";
import type { AuthContext } from "../../types";
import { conflict, forbidden, notFound, referenceNo } from "../../utils";
import { recordAudit } from "../../middleware/audit";
import * as data from "./payment.data";
import type { MockConfirmInput, SelectInput } from "./payment.validation";

/**
 * Payment flow: method selection (UPI details resolved from the temple's
 * VERIFIED payment account), demo confirmation (gated by config), a
 * webhook sink with HMAC verification, and lookups for the status page.
 */

/** Closed map: request type -> target table/columns (never client-controlled). */
const TARGETS = {
  booking: { table: "bookings", idCol: "booking_id", amountCol: "total_amount" },
  chadhava: { table: "chadhava_requests", idCol: "chadhava_req_id", amountCol: "total_amount" },
  donation: { table: "donations", idCol: "donation_id", amountCol: "amount" },
} as const;

export async function select(
  input: SelectInput,
  _auth: AuthContext | undefined,
  req: Request | null,
): Promise<{ payment: Record<string, unknown>; upi?: { vpa: string; qrImageUrl: string | null; note: string } }> {
  const target = TARGETS[input.requestType];
  const result = await data.withTransaction(async (client) => {
    const rows = await data.findTarget(client, target.table, target.amountCol, input.referenceNo);
    const order = rows[0];
    if (!order) throw notFound("Request not found.");

    // One live payment per order: replace any earlier method choice.
    await data.deletePaymentsForTarget(client, target.idCol, order.id);
    const payment = (
      await data.insertPayment(client, {
        referenceNo: referenceNo(),
        requestType: input.requestType,
        idCol: target.idCol,
        targetId: order.id,
        orgId: order.org_id,
        templeId: order.temple_id,
        method: input.method,
        upiApp: input.upiApp ?? null,
        amount: order.amount,
      })
    )[0];

    let upi: { vpa: string; qrImageUrl: string | null; note: string } | undefined;
    if (input.method === "upi") {
      const accounts = order.temple_id ? await data.findVerifiedUpiAccount(client, order.temple_id) : [];
      if (!accounts[0]) {
        throw conflict("This temple has no verified payment QR yet.");
      }
      upi = {
        vpa: accounts[0].upi_vpa ?? "",
        qrImageUrl: accounts[0].qr_image_url ?? null,
        note: "Pay to this UPI ID / scan the QR, then confirm from the payment page.",
      };
    }

    await recordAudit(client, req, {
      action: "payment.select",
      entityType: "payment",
      entityId: payment.id,
      orgId: order.org_id,
      templeId: order.temple_id,
      changes: { after: { method: input.method, amount: order.amount, target: input.requestType } },
    });
    return { payment, upi };
  });

  return {
    payment: {
      referenceNo: result.payment.reference_no,
      method: result.payment.method,
      amount: result.payment.amount,
      status: result.payment.status,
    },
    ...(result.upi ? { upi: result.upi } : {}),
  };
}

export async function mockConfirm(
  input: MockConfirmInput,
  _auth: AuthContext | undefined,
  req: Request | null,
): Promise<{ payment: Record<string, unknown>; status: string }> {
  if (!config.demoPayments) throw forbidden("Demo payments are disabled.");
  const result = await data.withTransaction(async (client) => {
    const payments = await data.findPaymentByReference(client, input.referenceNo);
    const payment = payments[0];
    if (!payment) throw notFound("Payment not found.");
    const target = TARGETS[payment.request_type];

    const paid = (await data.markPaymentPaid(client, payment.id, null))[0];
    await data.confirmTarget(client, target.table, targetIdOf(payment));
    await recordAudit(client, req, {
      action: "payment.paid(demo)",
      entityType: "payment",
      entityId: payment.id,
      orgId: payment.org_id,
      templeId: payment.temple_id,
      changes: { after: { status: "paid", amount: payment.amount } },
    });
    return { payment: paid };
  });
  return {
    payment: serializePayment(result.payment),
    status: "confirmed",
  };
}

const targetIdOf = (payment: data.PaymentRow): string =>
  payment.booking_id ?? payment.chadhava_req_id ?? payment.donation_id ?? "";

export function serializePayment(payment: data.PaymentRow): Record<string, unknown> {
  return {
    referenceNo: payment.reference_no,
    requestType: payment.request_type,
    method: payment.method,
    upiApp: payment.upi_app,
    amount: payment.amount,
    status: payment.status,
    paidAt: payment.paid_at,
    createdAt: payment.created_at,
  };
}

/** HMAC-SHA256 over the raw JSON body; timing-safe compare when secret set. */
function signatureValid(rawBody: string, signature: string | null): boolean {
  const secret = process.env.PAYMENT_WEBHOOK_SECRET;
  if (!secret || !signature) return false;
  const expected = crypto.createHmac("sha256", secret).update(rawBody).digest("hex");
  const provided = signature.trim();
  if (provided.length !== expected.length) return false;
  try {
    return crypto.timingSafeEqual(Buffer.from(expected), Buffer.from(provided));
  } catch {
    return false;
  }
}

export async function webhook(
  provider: string,
  body: Record<string, unknown>,
  req: Request | null,
): Promise<{ received: boolean }> {
  // express.json already parsed the body; re-serialize deterministically
  // so the HMAC has a stable byte representation.
  const raw = JSON.stringify(body);
  const header = req?.headers;
  const signature =
    (header?.["x-signature"] as string | undefined) ??
    (header?.["x-razorpay-signature"] as string | undefined) ??
    null;
  const valid = signatureValid(raw, signature);

  const eventType = String(body.event_type ?? body.event ?? body.type ?? "unknown");
  const orderId = body.order_id ?? body.orderId ?? null;
  const gatewayPaymentId = body.payment_id ?? body.paymentId ?? null;

  await data.withTransaction(async (client) => {
    let applied = false;
    let paymentId: string | null = null;
    if (valid && eventType === "payment.captured" && typeof orderId === "string" && orderId) {
      const payments = await client.query<data.PaymentRow>(
        `SELECT * FROM payments WHERE gateway_order_id = $1 OR reference_no = $1 LIMIT 1`,
        [orderId],
      );
      const payment = payments.rows[0];
      if (payment) {
        paymentId = payment.id;
        await data.markPaymentPaid(client, payment.id, typeof gatewayPaymentId === "string" ? gatewayPaymentId : null);
        const target = TARGETS[payment.request_type];
        await data.confirmTarget(client, target.table, targetIdOf(payment));
        applied = true;
      }
    }
    await data.insertGatewayEvent(client, {
      provider,
      eventType,
      orderId: typeof orderId === "string" ? orderId : null,
      paymentId,
      payload: body,
      signatureValid: valid,
      status: applied ? "processed" : "received",
    });
    await recordAudit(client, req, {
      action: "payment.webhook",
      entityType: "gateway_event",
      entityId: null,
      changes: { after: { provider, eventType, signatureValid: valid, applied } },
    });
  });
  return { received: true };
}

export const mine = async (userId: string) => ({ payments: await data.listMyPayments(userId) });

export const byReference = async (referenceNo: string) => {
  const rows = await data.findPaymentWithTargetType(referenceNo);
  const payment = rows[0];
  if (!payment) throw notFound("Payment not found.");
  return { payment: { ...serializePayment(payment), targetType: payment.target_type } };
};
