import type { Request } from "express";
import type { AuthContext } from "../../types";
import { conflict, forbidden, notFound } from "../../utils";
import { hashPassword } from "../../passwords";
import { recordAudit } from "../../middleware/audit";
import * as data from "./org.data";
import type { OrgScope } from "./org.data";
import type { StaffCreateInput, StaffPatchInput } from "./org.validation";

/**
 * Org admin business rules: scope resolution + staff lifecycle with
 * audit. Catalog CRUD (pujas/campaigns/causes) lives in org.catalog.ts.
 */

/** null scope = super admin (unrestricted); empty = nothing visible. */
export function orgScope(auth: AuthContext): OrgScope {
  if (auth.isSuperAdmin) return { orgIds: null, templeIds: null };
  const orgIds = Array.from(new Set(auth.scopes.filter((s) => s.role === "org_admin").map((s) => s.org_id)));
  // /org is gated to org_admin/temple_manager, so pujari temples are
  // deliberately excluded from the readable scope.
  const templeIds = [...auth.templeIdsOf("temple_manager")];
  return { orgIds: orgIds.length ? orgIds : [], templeIds: templeIds.length ? templeIds : [] };
}

const num = (v: string | null | undefined): number => Number(v ?? 0);

export async function overview(auth: AuthContext) {
  const scope = orgScope(auth);
  const [temples, bookings, chadhava, donations, revenue, recent] = await Promise.all([
    data.overviewTemples(scope),
    data.overviewBookings(scope),
    data.overviewChadhava(scope),
    data.overviewDonations(scope),
    data.overviewRevenue(scope),
    data.recentOrders(scope),
  ]);
  const t = temples[0];
  const b = bookings[0];
  const r = revenue[0];
  return {
    temples: {
      live: num(t?.live),
      ready: num(t?.ready),
      kycPending: num(t?.kyc_pending),
      total: num(t?.total),
    },
    orders: {
      bookingsPending: num(b?.pending),
      bookingsTotal: num(b?.total),
      chadhavaPending: num(chadhava[0]?.pending),
      donationsConfirmed: num(donations[0]?.confirmed),
    },
    revenue: { month: num(r?.month), total: num(r?.total) },
    recent: recent.map((row) => ({
      type: row.type,
      label: row.label,
      referenceNo: row.reference_no,
      amount: row.amount,
      status: row.status,
      createdAt: row.created_at,
    })),
  };
}

/* --------------------------------- staff ---------------------------------- */

export const listStaff = async (auth: AuthContext) => {
  const rows = await data.listOrgStaff(orgScope(auth));
  return {
    staff: rows.map((row) => ({
      id: row.id,
      fullName: row.full_name,
      phone: row.phone,
      email: row.email,
      isActive: row.is_active,
      createdAt: row.created_at,
      roles: row.roles ?? [],
      assignments: row.assignments ?? [],
    })),
  };
};

export async function createStaff(
  auth: AuthContext,
  input: StaffCreateInput,
  req: Request | null,
): Promise<{ staff: Record<string, unknown> }> {
  const scope = orgScope(auth);
  const taken = await data.phoneTaken(input.phone);
  if (taken.length) throw conflict("This mobile number is already registered.");

  const staff = await data.withTransaction(async (client) => {
    const temples = await data.findTempleInScope(input.templeId, scope);
    const temple = temples[0];
    if (!temple) throw forbidden("You cannot add staff to this temple.");
    if (input.email) {
      const emailTaken = await data.emailTaken(client, input.email);
      if (emailTaken.length) throw conflict("This email is already registered.");
    }
    const user = (
      await data.insertStaffUser(client, {
        fullName: input.fullName,
        phone: input.phone,
        email: input.email ?? null,
        passwordHash: hashPassword(input.password),
      })
    )[0];
    await data.insertUserRole(client, {
      userId: user.id,
      role: input.role,
      orgId: temple.org_id,
      templeId: temple.id,
      grantedBy: auth.user.id,
    });
    await data.insertTempleStaff(client, {
      templeId: temple.id,
      userId: user.id,
      staffRole: input.role,
      designation: input.designation ?? null,
      specialization: input.specialization ?? null,
      experienceYears: input.experienceYears ?? null,
    });
    await recordAudit(client, req, {
      action: "staff.create",
      entityType: "user",
      entityId: user.id,
      orgId: temple.org_id,
      templeId: temple.id,
      changes: { after: { role: input.role, phone: input.phone } },
    });
    return user;
  });
  return {
    staff: {
      id: staff.id,
      fullName: staff.full_name,
      phone: staff.phone,
      email: staff.email,
      isActive: staff.is_active,
      role: input.role,
      templeId: input.templeId,
    },
  };
}

export async function patchStaff(
  auth: AuthContext,
  userId: string,
  input: StaffPatchInput,
  req: Request | null,
): Promise<{ staff: Record<string, unknown> }> {
  const scope = orgScope(auth);
  const rows = await data.findStaffUserInScope(userId, scope);
  const user = rows[0];
  if (!user) throw notFound("Staff member not found.");
  await data.withTransaction(async (client) => {
    await data.setStaffActive(client, userId, input.isActive);
    await data.setUserRolesActive(client, userId, input.isActive);
    await data.setTempleStaffStatus(client, userId, input.isActive ? "active" : "inactive");
    await recordAudit(client, req, {
      action: "staff.update",
      entityType: "user",
      entityId: userId,
      changes: { after: { isActive: input.isActive } },
    });
  });
  return { staff: { ...user, isActive: input.isActive } };
}
