import type { Request } from "express";
import type { AuthContext } from "../../types";
import { conflict, forbidden, notFound } from "../../utils";
import { hashPassword } from "../../passwords";
import { recordAudit } from "../../middleware/audit";
import * as data from "./super.data";
import type {
  OrganizationCreateInput,
  OrganizationPatchInput,
  RolesPatchInput,
  UserCreateInput,
  UserPatchInput,
} from "./super.validation";

/**
 * Super admin business rules: platform CRUD + the temple onboarding
 * state machine (KYC review -> payment verified -> ready -> live).
 * Route middleware already guarantees super admin; writes audit.
 */

const num = (v: unknown): number => Number(v ?? 0);

const unknownPlan = () => notFound("Unknown plan code.");

/* -------------------------------- overview -------------------------------- */

export async function overview() {
  const rows = await data.platformOverview();
  const s = rows[0];
  return {
    orgs: num(s?.orgs),
    temples: num(s?.temples),
    liveTemples: num(s?.live_temples),
    devotees: num(s?.devotees),
    bookings: num(s?.bookings),
    donations: num(s?.donations),
    revenueMonth: num(s?.revenue_month),
  };
}

/* ------------------------------ organizations ------------------------------ */

export const listOrganizations = async () => ({ organizations: await data.listOrganizations() });

export async function getOrganization(id: string) {
  const rows = await data.findOrganization(id);
  if (!rows[0]) throw notFound("Organization not found.");
  return { organization: rows[0] };
}

export async function createOrganization(input: OrganizationCreateInput, req: Request | null) {
  const organization = await data.withTransaction(async (client) => {
    const plan = await data.planExists(client, input.planCode);
    if (!plan.length) throw unknownPlan();
    const row = (
      await data.insertOrganization(client, {
        slug: input.slug,
        name: input.name,
        legal_name: input.legalName ?? null,
        contact_phone: input.contactPhone ?? null,
        contact_email: input.contactEmail ?? null,
        address: input.address ?? null,
        city: input.city ?? null,
        state: input.state ?? null,
        pincode: input.pincode ?? null,
        plan_code: input.planCode,
      })
    )[0];
    await recordAudit(client, req, {
      action: "organization.create",
      entityType: "organization",
      entityId: String(row.id),
      orgId: String(row.id),
      changes: { after: { name: input.name, planCode: input.planCode } },
    });
    return row;
  });
  return { organization };
}

export async function patchOrganization(id: string, input: OrganizationPatchInput, req: Request | null) {
  const rows = await data.findOrganization(id);
  if (!rows[0]) throw notFound("Organization not found.");
  const fields: Record<string, string> = {};
  if (input.status !== undefined) fields.status = input.status;
  if (input.planCode !== undefined) fields.plan_code = input.planCode;
  const organization = await data.withTransaction(async (client) => {
    if (fields.plan_code) {
      const plan = await data.planExists(client, fields.plan_code);
      if (!plan.length) throw unknownPlan();
    }
    const row = (await data.updateOrganization(client, id, fields))[0];
    await recordAudit(client, req, {
      action: "organization.update",
      entityType: "organization",
      entityId: id,
      orgId: id,
      changes: { after: fields },
    });
    return row;
  });
  return { organization };
}

/* --------------------------------- users ---------------------------------- */

export const listUsers = async (q: string | null, role: string | null) => ({
  users: (await data.listUsers(q, role)).map((u) => ({
    id: u.id,
    fullName: u.full_name,
    phone: u.phone,
    email: u.email,
    role: u.role,
    isActive: u.is_active,
    createdAt: u.created_at,
    scopes: u.scopes ?? [],
  })),
});

export async function createUser(input: UserCreateInput, req: Request | null) {
  const user = await data.withTransaction(async (client) => {
    const phone = await data.phoneTaken(client, input.phone);
    if (phone.length) throw conflict("This mobile number is already registered.");
    if (input.email) {
      const email = await data.emailTaken(client, input.email);
      if (email.length) throw conflict("This email is already registered.");
    }
    const row = (
      await data.insertUser(client, {
        fullName: input.fullName,
        phone: input.phone,
        email: input.email ?? null,
        role: input.role,
        passwordHash: input.password ? hashPassword(input.password) : null,
      })
    )[0];
    await recordAudit(client, req, {
      action: "user.create",
      entityType: "user",
      entityId: row.id,
      changes: { after: { role: input.role, phone: input.phone } },
    });
    return row;
  });
  return {
    user: {
      id: user.id,
      fullName: user.full_name,
      phone: user.phone,
      email: user.email,
      role: user.role,
      isActive: user.is_active,
    },
  };
}

export async function patchUser(id: string, input: UserPatchInput, req: Request | null) {
  const rows = await data.findUserById(id);
  if (!rows[0]) throw notFound("User not found.");
  const updated = await data.withTransaction(async (client) => {
    const row = (await data.setUserActive(client, id, input.isActive))[0];
    await recordAudit(client, req, {
      action: "user.update",
      entityType: "user",
      entityId: id,
      changes: { after: { isActive: input.isActive } },
    });
    return row;
  });
  return { user: { id: updated.id, fullName: updated.full_name, phone: updated.phone, role: updated.role, isActive: updated.is_active } };
}

export async function patchUserRoles(id: string, input: RolesPatchInput, auth: AuthContext, req: Request | null) {
  const rows = await data.findUserById(id);
  if (!rows[0]) throw notFound("User not found.");
  await data.withTransaction(async (client) => {
    if (input.grant) {
      const org = await data.orgExists(client, input.grant.orgId);
      if (!org.length) throw notFound("Organization not found.");
      if (input.grant.templeId) {
        const temple = await data.templeExists(client, input.grant.templeId);
        if (!temple.length) throw notFound("Temple not found.");
      }
      try {
        await data.grantRole(client, {
          userId: id,
          role: input.grant.role,
          orgId: input.grant.orgId,
          templeId: input.grant.templeId ?? null,
          grantedBy: auth.user.id,
        });
      } catch (error) {
        // uq_user_roles: same user/role/org/temple already granted
        if ((error as { code?: string })?.code === "23505") {
          throw conflict("This role is already granted to the user.");
        }
        throw error;
      }
      await recordAudit(client, req, {
        action: "user.role.grant",
        entityType: "user",
        entityId: id,
        orgId: input.grant.orgId,
        templeId: input.grant.templeId ?? null,
        changes: { after: { role: input.grant.role } },
      });
    }
    if (input.revoke) {
      const roles = await data.findRoleById(client, input.revoke);
      const role = roles[0];
      if (!role || String(role.user_id) !== id) throw notFound("Role grant not found.");
      await data.revokeRole(client, input.revoke);
      await recordAudit(client, req, {
        action: "user.role.revoke",
        entityType: "user",
        entityId: id,
        changes: { after: { roleId: input.revoke, role: role.role } },
      });
    }
  });
  return { scopes: await data.userScopes(id) };
}

