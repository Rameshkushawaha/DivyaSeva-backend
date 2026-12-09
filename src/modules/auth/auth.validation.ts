import { badRequest, isEmail, isIsoDate, isNonEmpty, isOtp, isPhone } from "../../utils";

export interface RequestOtpInput {
  phone: string;
  name?: string;
}

export interface VerifyOtpInput {
  phone: string;
  code: string;
  name?: string;
}

export interface StaffLoginInput {
  phone: string;
  password: string;
}

export interface RefreshInput {
  refreshToken: string;
}

export interface ProfileUpdateInput {
  fullName: string;
  phone: string;
  email?: string;
  gender?: string;
  birthDate?: string;
  birthplace?: string;
}

export function validateRequestOtp(body: Record<string, unknown>): RequestOtpInput {
  const { phone, name } = body;
  if (!isPhone(phone)) throw badRequest("Enter a 10-digit mobile number.");
  if (name !== undefined && name !== null && !isNonEmpty(name, 80)) {
    throw badRequest("Name must be 1-80 characters.");
  }
  return { phone, name: isNonEmpty(name, 80) ? name.trim() : undefined };
}

export function validateVerifyOtp(body: Record<string, unknown>): VerifyOtpInput {
  const { phone, code, name } = body;
  if (!isPhone(phone) || !isOtp(code)) {
    throw badRequest("Mobile number and 6-digit OTP are required.");
  }
  if (name !== undefined && name !== null && !isNonEmpty(name, 80)) {
    throw badRequest("Name must be 1-80 characters.");
  }
  return { phone, code, name: isNonEmpty(name, 80) ? name.trim() : undefined };
}

export function validateStaffLogin(body: Record<string, unknown>): StaffLoginInput {
  const { phone, password } = body;
  if (!isPhone(phone)) throw badRequest("Enter a 10-digit mobile number.");
  if (typeof password !== "string" || password.length < 1 || password.length > 100) {
    throw badRequest("Password is required.");
  }
  return { phone, password };
}

export function validateRefresh(body: Record<string, unknown>): RefreshInput {
  const { refreshToken } = body;
  if (typeof refreshToken !== "string" || refreshToken.length < 32 || refreshToken.length > 200) {
    throw badRequest("A valid refresh token is required.");
  }
  return { refreshToken };
}

export function validateProfileUpdate(body: Record<string, unknown>): ProfileUpdateInput {
  const { fullName, phone, email, gender, birthDate, birthplace } = body;
  if (!isNonEmpty(fullName, 80)) throw badRequest("Full name is required.");
  if (!isPhone(phone)) throw badRequest("Enter a 10-digit mobile number.");
  if (email !== undefined && email !== null && email !== "" && !isEmail(email)) {
    throw badRequest("Enter a valid email address.");
  }
  if (gender !== undefined && gender !== null && gender !== "" &&
      !["male", "female", "other"].includes(gender as string)) {
    throw badRequest("Invalid gender.");
  }
  if (birthDate !== undefined && birthDate !== null && birthDate !== "" && !isIsoDate(birthDate)) {
    throw badRequest("Choose a valid birth date.");
  }
  if (birthplace !== undefined && birthplace !== null && !isNonEmpty(birthplace, 120) && birthplace !== "") {
    throw badRequest("Birthplace must be at most 120 characters.");
  }
  return {
    fullName: (fullName as string).trim(),
    phone,
    email: isEmail(email) ? (email as string).trim().toLowerCase() : undefined,
    gender: (gender as string) || undefined,
    birthDate: (birthDate as string) || undefined,
    birthplace: isNonEmpty(birthplace, 120) ? (birthplace as string).trim() : undefined,
  };
}
