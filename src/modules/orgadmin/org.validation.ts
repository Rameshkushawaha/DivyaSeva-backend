import { badRequest, isEmail, isNonEmpty, isPhone } from "../../utils";

/** Org admin input checks: staff lifecycle. Catalog payloads live in
 * org.catalog.validation.ts. */

const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

export const validateUuidParam = (value: unknown, label = "id"): string => {
  if (typeof value !== "string" || !UUID.test(value)) throw badRequest(`Invalid ${label}.`);
  return value;
};

export const optionalText = (v: unknown, max: number): string | undefined =>
  isNonEmpty(v, max) ? (v as string).trim() : undefined;

export interface StaffCreateInput {
  fullName: string;
  phone: string;
  email?: string;
  role: "temple_manager" | "pujari";
  templeId: string;
  password: string;
  designation?: string;
  specialization?: string;
  experienceYears?: number;
}

/** POST /org/staff — only temple-scoped staff roles are creatable here. */
export function validateStaffCreate(body: Record<string, unknown>): StaffCreateInput {
  const b = body;
  if (!isNonEmpty(b.fullName, 80)) throw badRequest("Full name is required.");
  if (!isPhone(b.phone)) throw badRequest("Enter a 10-digit mobile number.");
  if (b.role !== "temple_manager" && b.role !== "pujari") {
    throw badRequest("Role must be temple_manager or pujari.");
  }
  if (typeof b.templeId !== "string" || !UUID.test(b.templeId)) {
    throw badRequest("templeId is required.");
  }
  if (typeof b.password !== "string" || b.password.length < 8) {
    throw badRequest("Default password must be at least 8 characters.");
  }
  if (b.password.length > 100) throw badRequest("Password must be at most 100 characters.");
  if (b.email !== undefined && b.email !== null && b.email !== "" && !isEmail(b.email)) {
    throw badRequest("Enter a valid email address.");
  }
  const experienceYears = Number(b.experienceYears);
  return {
    fullName: (b.fullName as string).trim(),
    phone: b.phone,
    email: isEmail(b.email) ? (b.email as string).trim().toLowerCase() : undefined,
    role: b.role,
    templeId: b.templeId,
    password: b.password,
    designation: optionalText(b.designation, 80),
    specialization: optionalText(b.specialization, 160),
    experienceYears:
      Number.isInteger(experienceYears) && experienceYears >= 0 && experienceYears <= 80 ? experienceYears : undefined,
  };
}

export interface StaffPatchInput {
  isActive: boolean;
}

export function validateStaffPatch(body: Record<string, unknown>): StaffPatchInput {
  if (typeof body.isActive !== "boolean") throw badRequest("isActive must be true or false.");
  return { isActive: body.isActive };
}
