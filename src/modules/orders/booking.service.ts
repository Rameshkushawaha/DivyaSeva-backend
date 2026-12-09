import type { Request } from "express";
import type { AuthContext } from "../../types";
import { badRequest, referenceNo } from "../../utils";
import { recordAudit } from "../../middleware/audit";
import * as data from "./booking.data";
import type { BookingCreateInput } from "./booking.validation";

/** Same shape check as booking.validation — used to pick the lookup path. */
const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

/**
 * Booking business rules: server-side pricing (puja price x devotees +
 * addons priced from the DB) and tenant resolution (a temple-scoped puja
 * pins its temple; a platform template needs the chosen templeSlug).
 * The audit row rides the same transaction as the insert.
 */

interface PricedAddon {
  offeringId: string;
  quantity: number;
  unitPrice: number;
}

export async function createBooking(
  input: BookingCreateInput,
  auth: AuthContext | undefined,
  req: Request | null,
): Promise<{
  referenceNo: string;
  totalAmount: number;
  message: string;
  booking: Record<string, unknown>;
}> {
  const result = await data.withTransaction(async (client) => {
    const pujaRows = await data.findActivePujaBySlug(client, input.pujaSlug);
    const puja = pujaRows[0];
    if (!puja) throw badRequest("Selected puja not found.");

    const pkgRows = await data.findActivePackage(client, input.packageCode);
    if (!pkgRows[0]) throw badRequest("Selected package not found.");

    // Tenant resolution: temple-scoped puja wins; platform template falls
    // back to the devotee's chosen temple (required for org_id NOT NULL).
    let orgId = puja.org_id;
    let templeId = puja.temple_id;
    let templeIdChosen: string | null = null;
    if (input.templeSlug) {
      const templeRows = await data.findActiveTempleBySlug(client, input.templeSlug);
      const temple = templeRows[0];
      if (!temple) throw badRequest("Selected temple not found.");
      templeIdChosen = temple.id;
      if (!templeId) {
        templeId = temple.id;
        orgId = temple.org_id;
      }
    }
    if (!templeId || !orgId) throw badRequest("Select a temple for this puja.");

    let timeSlotId: string | null = null;
    if (input.timeSlotId) {
      // UUID  -> look up by primary key (the normal path from the wizard).
      // HH:MM -> legacy start_time alias, resolved to the slot's real id.
      const slotRows = UUID.test(input.timeSlotId)
        ? await data.findActiveTimeSlot(client, input.timeSlotId)
        : await data.findActiveTimeSlotByStartTime(client, input.timeSlotId);
      if (!slotRows[0]) throw badRequest("Selected time slot not found.");
      timeSlotId = slotRows[0].id;
    }

    const priced: PricedAddon[] = [];
    let addonsAmount = 0;
    for (const addon of input.addons) {
      const rows = await data.findActiveOfferingBySlug(client, addon.offeringSlug);
      const offer = rows[0];
      if (!offer) throw badRequest(`Unknown offering: ${addon.offeringSlug}`);
      addonsAmount += offer.price * addon.quantity;
      priced.push({ offeringId: offer.id, quantity: addon.quantity, unitPrice: offer.price });
    }

    const pujaAmount = puja.price * input.devotees;
    const inserted = await data.insertBooking(client, {
      referenceNo: referenceNo(),
      userId: auth?.user.id ?? null,
      pujaId: puja.id,
      packageCode: input.packageCode,
      orgId,
      templeId,
      templeIdChosen,
      preferredDate: input.preferredDate,
      timeSlotId,
      devotees: input.devotees,
      participants: input.participants,
      gotra: input.gotra ?? null,
      whatsappNumber: input.whatsappNumber,
      callingNumber: input.callingNumber,
      aashirwadBox: input.aashirwadBox,
      pujaAmount,
      addonsAmount,
      totalAmount: pujaAmount + addonsAmount,
    });
    const booking = inserted[0];

    for (const addon of priced) {
      await data.insertBookingAddon(client, booking.id, addon.offeringId, addon.quantity, addon.unitPrice);
    }
    await recordAudit(client, req, {
      action: "booking.create",
      entityType: "booking",
      entityId: booking.id,
      orgId,
      templeId,
      changes: { after: { referenceNo: booking.reference_no, totalAmount: booking.total_amount } },
    });
    return booking;
  });

  return {
    referenceNo: result.reference_no,
    totalAmount: result.total_amount,
    message: "Booking saved. Continue to the payment step.",
    // Contract shape alongside the v1 keys the frontend already consumes.
    booking: {
      id: result.id,
      referenceNo: result.reference_no,
      status: "pending",
      totalAmount: result.total_amount,
    },
  };
}

export const mine = async (userId: string) => ({ bookings: await data.listMyBookings(userId) });
