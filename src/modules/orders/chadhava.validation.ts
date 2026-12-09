import { badRequest, isNonEmpty, isPhone } from "../../utils";

/** Chadhava wizard payload (POST /chadhava-requests). paymentMethod is
 * optional in v2 — when given, a placeholder payment row is created like v1. */

export interface ChadhavaAddonInput {
  offeringSlug: string;
  quantity: number;
}

export interface ChadhavaCreateInput {
  campaignSlug: string;
  devoteeName: string;
  phone: string;
  gotra?: string;
  intention?: string;
  paymentMethod?: string;
  addons: ChadhavaAddonInput[];
}

export function validateChadhavaCreate(body: Record<string, unknown>): ChadhavaCreateInput {
  const b = body;
  if (!isNonEmpty(b.campaignSlug, 120)) throw badRequest("Select a chadhava campaign.");
  if (!isNonEmpty(b.devoteeName, 80)) throw badRequest("Sankalp name is required.");
  if (!isPhone(String(b.phone || ""))) throw badRequest("Enter a 10-digit mobile number.");
  if (b.paymentMethod !== undefined && b.paymentMethod !== null &&
      !["upi", "card", "netbanking"].includes(String(b.paymentMethod))) {
    throw badRequest("Choose a payment method (upi, card or netbanking).");
  }
  const addons = Array.isArray(b.addons) ? b.addons : [];
  return {
    campaignSlug: (b.campaignSlug as string).trim(),
    devoteeName: (b.devoteeName as string).trim(),
    phone: String(b.phone),
    gotra: isNonEmpty(b.gotra, 80) ? (b.gotra as string).trim() : undefined,
    intention: isNonEmpty(b.intention, 500) ? (b.intention as string).trim() : undefined,
    paymentMethod: typeof b.paymentMethod === "string" && b.paymentMethod ? b.paymentMethod : undefined,
    addons: addons.map((item) => {
      const addon = (item || {}) as Record<string, unknown>;
      if (!isNonEmpty(addon.offeringSlug, 120)) {
        throw badRequest("Each addon needs an offering slug and quantity.");
      }
      const quantity = Number(addon.quantity);
      if (!Number.isInteger(quantity) || quantity < 1 || quantity > 99) {
        throw badRequest("Service quantity must be between 1 and 99.");
      }
      return { offeringSlug: (addon.offeringSlug as string).trim(), quantity };
    }),
  };
}
