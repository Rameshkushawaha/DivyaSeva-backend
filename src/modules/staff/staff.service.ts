import type { Request } from "express";
import type { AuthContext } from "../../types";
import { conflict, forbidden, notFound } from "../../utils";
import { recordAudit } from "../../middleware/audit";
import * as data from "./staff.data";
import { assertPerformanceTransition, canManage, serializeBooking, serializeChadhava, staffScope } from "./staff.shared";
import type { PerformanceInput, StatusInput } from "./staff.validation";

/**
 * Staff workspace — overview + booking pipeline. Tenant scoping comes
 * from staff.shared.staffScope; the chadhava half lives in
 * staff.chadhava.service.ts and shares the same rules.
 */

const num = (v: string | undefined): number => Number(v ?? 0);

export async function overview(auth: AuthContext) {
  const scope = staffScope("b", auth);
  const chadhava = staffScope("r", auth);
  const [bookingStats, upcoming, chadhavaStats, upcomingChadhava] = await Promise.all([
    data.bookingStats(scope.sql, scope.params),
    data.upcomingBookings(scope.sql, scope.params),
    data.chadhavaStats(chadhava.sql, chadhava.params),
    data.upcomingChadhava(chadhava.sql, chadhava.params),
  ]);
  const stats = bookingStats[0];
  return {
    stats: {
      assigned: num(stats?.assigned),
      scheduled: num(stats?.scheduled),
      in_progress: num(stats?.in_progress),
      completed: num(stats?.completed),
    },
    upcoming: upcoming.map(serializeBooking).concat(upcomingChadhava.map(serializeChadhava)),
  };
}

export const listBookings = async (auth: AuthContext, status?: string) => {
  const scope = staffScope("b", auth);
  const rows = await data.listBookings(scope.sql, scope.params, status);
  return { bookings: rows.map(serializeBooking) };
};

export const getBooking = async (auth: AuthContext, id: string) => {
  const scope = staffScope("b", auth);
  const rows = await data.findBookingInScope(scope.sql, scope.params, id);
  const booking = rows[0];
  if (!booking) throw notFound("Booking not found.");
  const addons = await data.listBookingAddons(booking.id);
  return {
    booking: serializeBooking(booking),
    addons: addons.map((a) => ({
      name: a.name,
      slug: a.slug,
      quantity: a.quantity,
      unitPrice: a.unit_price,
    })),
  };
};

export const assignBooking = async (auth: AuthContext, id: string, pujariUserId: string, req: Request | null) => {
  if (!canManage(auth)) throw forbidden("Only org admins and temple managers can assign pujaris.");
  const scope = staffScope("b", auth);
  const rows = await data.findBookingInScope(scope.sql, scope.params, id);
  const booking = rows[0];
  if (!booking) throw notFound("Booking not found.");
  if (!["unassigned", "scheduled"].includes(booking.performed_status)) {
    throw conflict("This booking is already in progress and cannot be reassigned.");
  }
  await data.withTransaction(async (client) => {
    const userRows = await data.pujariUserActive(client, pujariUserId);
    if (!userRows[0]?.ok) throw notFound("Pujari account not found or inactive.");
    const pujariRows = await data.pujariExistsForTemple(client, booking.temple_id, pujariUserId);
    if (!pujariRows[0]?.ok) {
      throw forbidden("Selected pujari does not serve this temple.");
    }
    await data.assignPujari(client, "bookings", booking.id, pujariUserId);
    await recordAudit(client, req, {
      action: "booking.assign_pujari",
      entityType: "booking",
      entityId: booking.id,
      orgId: booking.org_id,
      templeId: booking.temple_id,
      changes: { after: { pujariUserId, performedStatus: "scheduled" } },
    });
  });
  return getBooking(auth, id);
};

export const bookingPerformance = async (auth: AuthContext, id: string, input: PerformanceInput, req: Request | null) => {
  const scope = staffScope("b", auth);
  const rows = await data.findBookingInScope(scope.sql, scope.params, id);
  const booking = rows[0];
  if (!booking) throw notFound("Booking not found.");
  assertPerformanceTransition(booking.performed_status, input.performedStatus);
  await data.withTransaction(async (client) => {
    await data.updatePerformance(
      client,
      "bookings",
      booking.id,
      input.performedStatus,
      input.performedAt ? new Date(`${input.performedAt}T00:00:00`) : new Date(),
    );
    await recordAudit(client, req, {
      action: "booking.performance",
      entityType: "booking",
      entityId: booking.id,
      orgId: booking.org_id,
      templeId: booking.temple_id,
      changes: { before: { performedStatus: booking.performed_status }, after: { performedStatus: input.performedStatus } },
    });
  });
  return getBooking(auth, id);
};

export const bookingStatus = async (auth: AuthContext, id: string, input: StatusInput, req: Request | null) => {
  if (!canManage(auth)) throw forbidden("Only org admins and temple managers can change booking status.");
  const scope = staffScope("b", auth);
  const rows = await data.findBookingInScope(scope.sql, scope.params, id);
  const booking = rows[0];
  if (!booking) throw notFound("Booking not found.");
  await data.withTransaction(async (client) => {
    await data.updateStatus(client, "bookings", booking.id, input.status);
    await recordAudit(client, req, {
      action: "booking.status",
      entityType: "booking",
      entityId: booking.id,
      orgId: booking.org_id,
      templeId: booking.temple_id,
      changes: { before: { status: booking.status }, after: { status: input.status } },
    });
  });
  return getBooking(auth, id);
};

/* Chadhava pipeline shares the same scope/transitions (see
 * staff.chadhava.service.ts); re-exported so the controller keeps a
 * single service namespace. */
export {
  listChadhava,
  getChadhava,
  assignChadhava,
  chadhavaPerformance,
  chadhavaStatus,
} from "./staff.chadhava.service";

/** GET /staff/pujaris — assignable pujaris for the caller's scope. */
export const listPujaris = async (auth: AuthContext) => {
  const scope = staffScope("ur", auth);
  const rows = await data.listScopedPujaris(scope.sql, scope.params);
  return {
    pujaris: rows.map((r) => ({
      userId: r.user_id,
      fullName: r.full_name,
      templeId: r.temple_id,
      templeName: r.temple_name,
      specialization: r.specialization,
    })),
  };
};
