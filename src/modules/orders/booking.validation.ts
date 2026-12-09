import { badRequest, isIsoDate, isNonEmpty, isPhone } from "../../utils";

/** Booking wizard payload (POST /bookings) — friendly messages, strict money. */

export interface BookingAddonInput {
  offeringSlug: string;
  quantity: number;
}

export interface BookingCreateInput {
  pujaSlug: string;
  templeSlug?: string;
  packageCode: string;
  preferredDate: string;
  timeSlotId?: string;
  devotees: number;
  participants: string;
  gotra?: string;
  whatsappNumber: string;
  callingNumber: string;
  aashirwadBox: boolean;
  addons: BookingAddonInput[];
}

const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
/** Legacy alias: the wizard used to send the slot start_time ("07:00"). */
const TIME_ALIAS = /^([01]\d|2[0-3]):[0-5]\d$/;

function validateAddons(raw: unknown, message: string): BookingAddonInput[] {
  const addons = Array.isArray(raw) ? raw : [];
  if (addons.length > 20) throw badRequest(message);
  return addons.map((item) => {
    const addon = (item || {}) as Record<string, unknown>;
    if (!isNonEmpty(addon.offeringSlug, 120)) throw badRequest(message);
    const quantity = Number(addon.quantity);
    if (!Number.isInteger(quantity) || quantity < 1 || quantity > 99) {
      throw badRequest("Addon quantity must be between 1 and 99.");
    }
    return { offeringSlug: (addon.offeringSlug as string).trim(), quantity };
  });
}

export function validateBookingCreate(body: Record<string, unknown>): BookingCreateInput {
  const b = body;
  if (!isNonEmpty(b.pujaSlug, 120)) throw badRequest("Select a puja.");
  if (!isNonEmpty(b.packageCode, 30)) throw badRequest("Select a package.");
  if (!isIsoDate(b.preferredDate)) throw badRequest("Choose a valid preferred date.");
  // preferred_date CHECK >= CURRENT_DATE — catch it before the DB does.
  if ((b.preferredDate as string) < new Date().toISOString().slice(0, 10)) {
    throw badRequest("Preferred date cannot be in the past.");
  }
  // time_slot_id is OPTIONAL (undefined/null = devotee skipped the slot).
  // When present it must be either the slot UUID (puja_time_slots.id) or a
  // legacy "HH:MM" start_time alias — anything else is rejected here with a
  // clean 400 instead of reaching Postgres and failing with a 500
  // (invalid input syntax for type uuid).
  if (b.timeSlotId !== undefined && b.timeSlotId !== null) {
    const rawSlot = String(b.timeSlotId).trim();
    if (rawSlot !== "" && !UUID.test(rawSlot) && !TIME_ALIAS.test(rawSlot)) {
      throw badRequest("Selected time slot is invalid.");
    }
  }
  const devotees = Number(b.devotees);
  if (!Number.isInteger(devotees) || devotees < 1 || devotees > 99) {
    throw badRequest("Devotee count must be between 1 and 99.");
  }
  if (!isNonEmpty(b.participants, 240)) throw badRequest("Participant name(s) are required.");
  if (!isPhone(String(b.whatsappNumber || ""))) throw badRequest("Enter a 10-digit WhatsApp number.");
  if (!isPhone(String(b.callingNumber || ""))) throw badRequest("Enter a 10-digit calling number.");
  if (b.gotra !== undefined && b.gotra !== null && String(b.gotra).trim() !== "" && !isNonEmpty(b.gotra, 80)) {
    throw badRequest("Gotra must be at most 80 characters.");
  }
  return {
    pujaSlug: (b.pujaSlug as string).trim(),
    templeSlug: isNonEmpty(b.templeSlug, 120) ? (b.templeSlug as string).trim() : undefined,
    packageCode: (b.packageCode as string).trim(),
    preferredDate: b.preferredDate as string,
    timeSlotId:
      typeof b.timeSlotId === "string" && b.timeSlotId.trim()
        ? b.timeSlotId.trim()
        : undefined,
    devotees,
    participants: (b.participants as string).trim(),
    gotra: isNonEmpty(b.gotra, 80) ? (b.gotra as string).trim() : undefined,
    whatsappNumber: String(b.whatsappNumber),
    callingNumber: String(b.callingNumber),
    aashirwadBox: b.aashirwadBox === true || b.aashirwadBox === "yes",
    addons: validateAddons(b.addons, "Each addon needs an offering slug and quantity."),
  };
}
