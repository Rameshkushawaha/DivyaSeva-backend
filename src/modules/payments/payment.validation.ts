import { badRequest, isNonEmpty } from "../../utils";

/** Payment module inputs: method selection, demo confirmation. */

export const REQUEST_TYPES = ["booking", "chadhava", "donation"] as const;
export type RequestType = (typeof REQUEST_TYPES)[number];

export const PAYMENT_METHODS = ["upi", "card", "netbanking"] as const;
export type PaymentMethod = (typeof PAYMENT_METHODS)[number];

export interface SelectInput {
  requestType: RequestType;
  referenceNo: string;
  method: PaymentMethod;
  upiApp?: string;
}

const UPI_APPS = ["GPay", "PhonePe", "Paytm", "BHIM"] as const;

export function validateSelect(body: Record<string, unknown>): SelectInput {
  const p = body;
  if (typeof p.requestType !== "string" || !REQUEST_TYPES.includes(p.requestType as RequestType)) {
    throw badRequest("Unknown request type.");
  }
  if (!isNonEmpty(p.referenceNo, 24)) throw badRequest("Booking reference is required.");
  if (typeof p.method !== "string" || !PAYMENT_METHODS.includes(p.method as PaymentMethod)) {
    throw badRequest("Choose a payment method (upi, card or netbanking).");
  }
  if (p.method === "upi" && p.upiApp !== undefined && p.upiApp !== null &&
      !UPI_APPS.includes(p.upiApp as (typeof UPI_APPS)[number])) {
    throw badRequest("Unknown UPI app.");
  }
  return {
    requestType: p.requestType as RequestType,
    referenceNo: (p.referenceNo as string).trim(),
    method: p.method as PaymentMethod,
    upiApp: typeof p.upiApp === "string" && p.upiApp ? p.upiApp : undefined,
  };
}

export interface MockConfirmInput {
  referenceNo: string;
}

export function validateMockConfirm(body: Record<string, unknown>): MockConfirmInput {
  if (!isNonEmpty(body.referenceNo, 24)) throw badRequest("Payment reference is required.");
  return { referenceNo: (body.referenceNo as string).trim() };
}
