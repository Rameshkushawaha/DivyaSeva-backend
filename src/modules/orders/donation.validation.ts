import { badRequest, isEmail, isIsoDate, isNonEmpty, isPhone, isPositiveInt } from "../../utils";

/** Donation checkout payload (POST /donations). Amount is client-declared
 * (an intention), but must be a positive integer within sane bounds. */

export interface DonationCreateInput {
  causeSlug: string;
  sevaType: string;
  amount: number;
  devoteeName: string;
  phone: string;
  email?: string;
  donationDate: string;
  panNumber?: string;
  country?: string;
  state?: string;
  city?: string;
  landmark?: string;
  address?: string;
  postalCode?: string;
  purpose?: string;
  paymentMethod?: string;
}

const PAN = /^[A-Z]{5}[0-9]{4}[A-Z]$/;
const optional = (v: unknown, max: number): string | undefined =>
  isNonEmpty(v, max) ? (v as string).trim() : undefined;

export function validateDonationCreate(body: Record<string, unknown>): DonationCreateInput {
  const d = body;
  if (!isNonEmpty(d.causeSlug, 120)) throw badRequest("Select a seva.");
  if (!isNonEmpty(d.sevaType, 60)) throw badRequest("Select a seva type.");
  if (!isPositiveInt(Number(d.amount), 100000000)) {
    throw badRequest("Enter a positive whole-number amount.");
  }
  if (!isNonEmpty(d.devoteeName, 80)) throw badRequest("Devotee name is required.");
  if (!isPhone(String(d.phone || ""))) throw badRequest("Enter a 10-digit mobile number.");
  if (d.email && !isEmail(d.email)) throw badRequest("Enter a valid email address.");
  if (!isIsoDate(d.donationDate)) throw badRequest("Choose a valid donation date.");
  if (d.panNumber && !PAN.test(String(d.panNumber).toUpperCase())) {
    throw badRequest("PAN must look like ABCDE1234F.");
  }
  if (d.paymentMethod !== undefined && d.paymentMethod !== null &&
      !["upi", "card", "netbanking"].includes(String(d.paymentMethod))) {
    throw badRequest("Choose a payment method (upi, card or netbanking).");
  }
  return {
    causeSlug: (d.causeSlug as string).trim(),
    sevaType: (d.sevaType as string).trim(),
    amount: Number(d.amount),
    devoteeName: (d.devoteeName as string).trim(),
    phone: String(d.phone),
    email: isEmail(d.email) ? (d.email as string).trim().toLowerCase() : undefined,
    donationDate: d.donationDate as string,
    panNumber: d.panNumber ? String(d.panNumber).toUpperCase() : undefined,
    country: optional(d.country, 60) ?? "India",
    state: optional(d.state, 80),
    city: optional(d.city, 80),
    landmark: optional(d.landmark, 160),
    address: optional(d.address, 240),
    postalCode: optional(d.postalCode, 10),
    purpose: optional(d.purpose, 240),
    paymentMethod: typeof d.paymentMethod === "string" && d.paymentMethod ? d.paymentMethod : undefined,
  };
}
