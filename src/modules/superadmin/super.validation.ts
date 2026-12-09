import { badRequest, isEmail, isNonEmpty, isPhone } from "../../utils";

/** Super admin input checks + shared clamps for list endpoints. */

const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

export const validateUuidParam = (value: unknown, label = "id"): string => {
  if (typeof value !== "string" || !UUID.test(value)) throw badRequest(`Invalid ${label}.`);
  return value;
};

/** Limit/offset clamps keep list endpoints cheap (limit 1..200). */
export function clampLimit(raw: unknown, fallback = 50): number {
  const n = Number(raw);
  if (!Number.isFinite(n) || n <= 0) return fallback;
  return Math.min(200, Math.max(1, Math.floor(n)));
}

export function clampOffset(raw: unknown): number {
  const n = Number(raw);
  if (!Number.isFinite(n) || n <= 0) return 0;
  return Math.floor(n);
}

const optional = (v: unknown, max: number): string | undefined =>
  isNonEmpty(v, max) ? (v as string).trim() : undefined;

/* ----------------------------- organizations ------------------------------ */

export interface OrganizationCreateInput {
  slug: string;
  name: string;
  legalName?: string;
  contactPhone?: string;
  contactEmail?: string;
  address?: string;
  city?: string;
  state?: string;
  pincode?: string;
  planCode: string;
}

export function validateOrganizationCreate(body: Record<string, unknown>): OrganizationCreateInput {
  const b = body;
  if (!/^[a-z0-9]+(?:-[a-z0-9]+)*$/.test(String(b.slug || "")) || String(b.slug).length > 120) {
    throw badRequest("Slug must be lowercase-with-dashes.");
  }
  if (!isNonEmpty(b.name, 160)) throw badRequest("Organization name is required.");
  if (b.planCode !== undefined && !isNonEmpty(b.planCode, 30)) throw badRequest("Invalid plan code.");
  if (b.contactPhone !== undefined && b.contactPhone !== null && b.contactPhone !== "" && !isPhone(b.contactPhone)) {
    throw badRequest("Contact phone must be a 10-digit mobile number.");
  }
  if (b.contactEmail !== undefined && b.contactEmail !== null && b.contactEmail !== "" && !isEmail(b.contactEmail)) {
    throw badRequest("Enter a valid contact email.");
  }
  return {
    slug: b.slug as string,
    name: (b.name as string).trim(),
    legalName: optional(b.legalName, 200),
    contactPhone: isPhone(b.contactPhone) ? (b.contactPhone as string) : undefined,
    contactEmail: isEmail(b.contactEmail) ? (b.contactEmail as string).trim().toLowerCase() : undefined,
    address: optional(b.address, 240),
    city: optional(b.city, 80),
    state: optional(b.state, 80),
    pincode: optional(b.pincode, 10),
    planCode: isNonEmpty(b.planCode, 30) ? (b.planCode as string) : "starter",
  };
}

export interface OrganizationPatchInput {
  status?: string;
  planCode?: string;
}

const ORG_STATUSES = ["pending", "active", "suspended"] as const;

export function validateOrganizationPatch(body: Record<string, unknown>): OrganizationPatchInput {
  const out: OrganizationPatchInput = {};
  if (body.status !== undefined) {
    if (!ORG_STATUSES.includes(body.status as (typeof ORG_STATUSES)[number])) {
      throw badRequest("Status must be pending, active or suspended.");
    }
    out.status = body.status as string;
  }
  if (body.planCode !== undefined) {
    if (!isNonEmpty(body.planCode, 30)) throw badRequest("Invalid plan code.");
    out.planCode = body.planCode as string;
  }
  return out;
}

/* --------------------------------- users ---------------------------------- */

export interface UserCreateInput {
  fullName: string;
  phone: string;
  email?: string;
  role: "super_admin" | "devotee";
  password?: string;
}

export function validateUserCreate(body: Record<string, unknown>): UserCreateInput {
  const b = body;
  if (!isNonEmpty(b.fullName, 80)) throw badRequest("Full name is required.");
  if (!isPhone(b.phone)) throw badRequest("Enter a 10-digit mobile number.");
  if (b.role !== "super_admin" && b.role !== "devotee") {
    throw badRequest("Role must be super_admin or devotee.");
  }
  if (b.password !== undefined && b.password !== null && (typeof b.password !== "string" || b.password.length < 8)) {
    throw badRequest("Password must be at least 8 characters when provided.");
  }
  if (b.email !== undefined && b.email !== null && b.email !== "" && !isEmail(b.email)) {
    throw badRequest("Enter a valid email address.");
  }
  return {
    fullName: (b.fullName as string).trim(),
    phone: b.phone,
    email: isEmail(b.email) ? (b.email as string).trim().toLowerCase() : undefined,
    role: b.role,
    password: typeof b.password === "string" && b.password ? b.password : undefined,
  };
}

export interface UserPatchInput {
  isActive: boolean;
}

export function validateUserPatch(body: Record<string, unknown>): UserPatchInput {
  if (typeof body.isActive !== "boolean") throw badRequest("isActive must be true or false.");
  return { isActive: body.isActive };
}

export interface RoleGrantInput {
  role: "org_admin" | "temple_manager" | "pujari";
  orgId: string;
  templeId?: string;
}

export interface RolesPatchInput {
  grant?: RoleGrantInput;
  revoke?: string;
}

/**
 * Grant must respect the user_roles scope CHECK: org_admin carries an
 * org only; temple_manager/pujari need both org and temple.
 */
export function validateRolesPatch(body: Record<string, unknown>): RolesPatchInput {
  const out: RolesPatchInput = {};
  if (body.grant !== undefined && body.grant !== null) {
    const g = (body.grant || {}) as Record<string, unknown>;
    if (g.role !== "org_admin" && g.role !== "temple_manager" && g.role !== "pujari") {
      throw badRequest("Role must be org_admin, temple_manager or pujari.");
    }
    if (typeof g.orgId !== "string" || !UUID.test(g.orgId)) {
      throw badRequest("orgId is required for staff roles.");
    }
    const needsTemple = g.role !== "org_admin";
    if (needsTemple && (typeof g.templeId !== "string" || !UUID.test(g.templeId))) {
      throw badRequest("templeId is required for temple_manager and pujari.");
    }
    if (!needsTemple && g.templeId) {
      throw badRequest("org_admin roles are org-scoped; templeId must be empty.");
    }
    out.grant = {
      role: g.role,
      orgId: g.orgId,
      templeId: needsTemple ? (g.templeId as string) : undefined,
    };
  }
  if (body.revoke !== undefined && body.revoke !== null) {
    if (typeof body.revoke !== "string" || !UUID.test(body.revoke)) {
      throw badRequest("revoke must be a role id.");
    }
    out.revoke = body.revoke;
  }
  if (!out.grant && !out.revoke) throw badRequest("Provide grant or revoke.");
  return out;
}

/* ------------------------- KYC / payments / status ------------------------- */

export interface KycReviewInput {
  approve: boolean;
  remarks?: string;
}

export function validateKycReview(body: Record<string, unknown>): KycReviewInput {
  if (typeof body.approve !== "boolean") throw badRequest("approve must be true or false.");
  return { approve: body.approve, remarks: optional(body.remarks, 300) };
}

export interface VerifyInput {
  approve: boolean;
}

export function validateVerify(body: Record<string, unknown>): VerifyInput {
  if (typeof body.approve !== "boolean") throw badRequest("approve must be true or false.");
  return { approve: body.approve };
}

const TEMPLE_STATUSES = ["suspended", "draft"] as const;

export function validateTempleStatus(body: Record<string, unknown>): { status: string } {
  if (!TEMPLE_STATUSES.includes(body.status as (typeof TEMPLE_STATUSES)[number])) {
    throw badRequest("status must be suspended or draft.");
  }
  return { status: body.status as string };
}
