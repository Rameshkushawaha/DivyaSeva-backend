import crypto from "crypto";
import type { Request } from "express";
import { config } from "../../config";
import { query } from "../../db";
import { signAccessToken } from "../../middleware/auth";
import { recordLogin } from "../../middleware/audit";
import { sha256, newRefreshToken, verifyPassword } from "../../passwords";
import type { AuthContext, DbUser, PublicUser, ScopedRole } from "../../types";
import { badRequest, conflict, notFound, unauthorized } from "../../utils";
import * as data from "./auth.data";
import type { ProfileUpdateInput, StaffLoginInput, VerifyOtpInput } from "./auth.validation";

/**
 * Authentication business logic — all five login surfaces:
 *   1. devotee OTP request + verify (self-registration)
 *   2. staff password login (super admin / org admin / manager / pujari)
 *   3. refresh-token rotation for staff sessions
 *   4. logout (refresh-token revocation)
 *   5. profile read/update
 * Every attempt lands in login_logs (success AND failure).
 */

export function toPublicUser(user: DbUser, scopes: ScopedRole[]): PublicUser {
  return {
    id: user.id,
    fullName: user.full_name,
    phone: user.phone,
    email: user.email,
    gender: user.gender,
    birthDate: user.birth_date,
    birthplace: user.birthplace,
    role: user.role,
    scopes,
  };
}

const clientIp = (req: { ip?: string } | null) => req?.ip ?? null;
const clientAgent = (req: { headers: Record<string, unknown> } | null) =>
  ((req?.headers["user-agent"] as string | undefined) || "").slice(0, 300) || null;

/* ------------------------------ 1) devotee OTP --------------------------- */

export async function requestOtp(
  phone: string,
  _name: string | undefined,
  _req: Request | null,
): Promise<{ message: string; expiresInSeconds: number; demoOtp?: string }> {
  const code = String(crypto.randomInt(0, 1000000)).padStart(6, "0");
  // Invalidate any open code for this phone, then store the fresh one.
  await data.withTransaction(async (client) => {
    await data.consumeOpenOtps(client, phone, "login");
    await data.createOtp(client, phone, code, "login");
  });
  const response: { message: string; expiresInSeconds: number; demoOtp?: string } = {
    message: "OTP generated.",
    expiresInSeconds: 600,
  };
  if (config.demoOtpMode) response.demoOtp = code;
  return response;
}

export async function verifyOtp(
  input: VerifyOtpInput,
  req: Request | null,
): Promise<{ token: string; user: PublicUser }> {
  const { phone, code, name } = input;
  const otpRows = await data.findLatestOtp(phone, "login");
  const otp = otpRows[0];
  if (!otp) throw badRequest("No active OTP. Please request a new code.");
  if (new Date(otp.expires_at) < new Date()) {
    await recordLogin(null, req, { phone, method: "otp", success: false, failureReason: "expired" });
    throw badRequest("This code has expired. Please request a new one.");
  }
  if (otp.attempts >= 5) {
    await recordLogin(null, req, { phone, method: "otp", success: false, failureReason: "locked" });
    throw badRequest("Too many attempts. Please request a new code.");
  }
  if (otp.code !== code) {
    await data.bumpOtpAttempts(otp.id);
    await recordLogin(null, req, { phone, method: "otp", success: false, failureReason: "wrong_code" });
    throw badRequest("That code does not match. Check the OTP and try again.");
  }

  // Find or create the account (self-registration), then issue the JWT.
  const user = await data.withTransaction(async (client) => {
    await client.query("UPDATE otp_codes SET consumed_at = now() WHERE id = $1", [otp.id]);
    let rows = await data.findUserByPhone(phone);
    let u = rows[0];
    if (!u) {
      const displayName = name || `Devotee ${phone.slice(-4)}`;
      const created = await data.createUser(client, displayName, phone);
      u = created.rows[0];
    } else if (name && name !== u.full_name) {
      const renamed = await data.renameUser(u.id, name);
      u = renamed[0];
    }
    await data.loginsInTransaction.insertLoginLog(client, {
      userId: u.id,
      phone,
      roleAttempted: "devotee",
      method: "otp",
      success: true,
      ip: clientIp(req),
      userAgent: clientAgent(req),
    });
    return u;
  });

  const scopes = await data.loadScopes(user.id);
  await data.touchLastLogin(user.id);
  const token = signAccessToken(user, scopes);
  return { token, user: toPublicUser(user, scopes) };
}

/* ------------------------------ 2) staff login --------------------------- */

export async function staffLogin(
  input: StaffLoginInput,
  req: Request | null,
): Promise<{ token: string; refreshToken: string; user: PublicUser }> {
  const { phone, password } = input;
  const rows = await data.findStaffUserByPhone(phone);
  const user = rows[0];

  const fail = async (reason: string, message: string, userId?: string | null): Promise<never> => {
    await recordLogin(null, req, {
      userId: userId ?? user?.id ?? null,
      phone,
      roleAttempted: "staff",
      method: "password",
      success: false,
      failureReason: reason,
    });
    throw unauthorized(message);
  };

  if (!user) return fail("no_user", "Invalid mobile number or password.");
  if (!user.is_active) return fail("inactive", "This account has been deactivated.");
  if (!user.password_hash) return fail("no_password", "Invalid mobile number or password.");
  if (!verifyPassword(password, user.password_hash)) {
    return fail("wrong_password", "Invalid mobile number or password.");
  }

  const scopes = (await data.loadScopes(user.id)).filter((s) => s.org_id);
  const isStaff = user.role === "super_admin" || scopes.length > 0;
  if (!isStaff) return fail("not_staff", "Staff access required.", user.id);

  const { refreshToken, expiresAt } = await data.withTransaction(async (client) => {
    const token = newRefreshToken();
    const inserted = await data.insertRefreshToken(
      client,
      user.id,
      sha256(token),
      config.refreshExpiresDays,
      clientIp(req),
      clientAgent(req),
    );
    await data.loginsInTransaction.insertLoginLog(client, {
      userId: user.id,
      phone,
      roleAttempted: user.role === "super_admin" ? "super_admin" : scopes[0]?.role ?? "staff",
      method: "password",
      success: true,
      ip: clientIp(req),
      userAgent: clientAgent(req),
    });
    return { refreshToken: token, expiresAt: inserted.rows[0].expires_at };
  });

  await data.touchLastLogin(user.id);
  return {
    token: signAccessToken(user, scopes),
    refreshToken,
    user: toPublicUser(user, scopes),
  };
}

/* ------------------------------ 3) refresh ------------------------------- */

export async function refreshSession(
  refreshToken: string,
  req: Request | null,
): Promise<{ token: string; refreshToken: string; user: PublicUser }> {
  const tokenHash = sha256(refreshToken);
  const rows = await data.findLiveRefreshToken(tokenHash);
  const stored = rows[0];
  if (!stored || stored.revoked_at || new Date(stored.expires_at) < new Date()) {
    await recordLogin(null, req, { method: "refresh", success: false, failureReason: "invalid_or_expired" });
    throw unauthorized("Session expired. Please log in again.");
  }
  const userRows = await query<DbUser>(
    `SELECT id, full_name, phone, email, gender, birth_date, birthplace, role, is_active
     FROM users WHERE id = $1 AND is_active`,
    [stored.user_id],
  );
  const user = userRows[0];
  if (!user) {
    await recordLogin(null, req, { userId: stored.user_id, method: "refresh", success: false, failureReason: "inactive" });
    throw unauthorized("Session expired. Please log in again.");
  }
  const scopes = (await data.loadScopes(user.id)).filter((s) => s.org_id);

  // Rotation: revoke the presented token, issue a fresh pair.
  const nextToken = await data.withTransaction(async (client) => {
    await data.revokeRefreshToken(client, stored.id);
    const token = newRefreshToken();
    await data.insertRefreshToken(
      client,
      user.id,
      sha256(token),
      config.refreshExpiresDays,
      clientIp(req),
      clientAgent(req),
    );
    await data.loginsInTransaction.insertLoginLog(client, {
      userId: user.id,
      method: "refresh",
      success: true,
      ip: clientIp(req),
      userAgent: clientAgent(req),
    });
    return token;
  });

  return {
    token: signAccessToken(user, scopes),
    refreshToken: nextToken,
    user: toPublicUser(user, scopes),
  };
}

/* ------------------------------ 4) logout -------------------------------- */

export async function logout(refreshToken: string | undefined): Promise<{ message: string }> {
  if (refreshToken) {
    const rows = await data.findLiveRefreshToken(sha256(refreshToken));
    if (rows[0]) {
      await data.withTransaction((client) => data.revokeRefreshToken(client, rows[0].id));
    }
  }
  return { message: "Logged out." };
}

/* --------------------------- 5) profile (me) ----------------------------- */

export interface ScopeWithLabels extends ScopedRole {
  orgName?: string | null;
  templeName?: string | null;
}

export async function loadLabeledScopes(userId: string): Promise<ScopeWithLabels[]> {
  const rows = await query<ScopedRole & { org_name: string | null; temple_name: string | null }>(
    `SELECT r.role, r.org_id, r.temple_id, o.name AS org_name, t.name AS temple_name
     FROM user_roles r
     LEFT JOIN organizations o ON o.id = r.org_id
     LEFT JOIN temples t ON t.id = r.temple_id
     WHERE r.user_id = $1 AND r.is_active AND r.org_id IS NOT NULL
     ORDER BY o.name, t.name NULLS FIRST`,
    [userId],
  );
  return rows.map((r) => ({
    role: r.role,
    org_id: r.org_id,
    temple_id: r.temple_id,
    orgName: r.org_name,
    templeName: r.temple_name,
  }));
}

export async function me(auth: AuthContext): Promise<{ user: PublicUser; scopes: ScopeWithLabels[] }> {
  const scopes = await loadLabeledScopes(auth.user.id);
  return { user: toPublicUser(auth.user, auth.scopes), scopes };
}

export async function updateProfile(
  auth: AuthContext,
  input: ProfileUpdateInput,
  req: Request | null,
): Promise<{ token: string; user: PublicUser }> {
  const { fullName, phone, email, gender, birthDate, birthplace } = input;
  if (phone !== auth.user.phone) {
    const taken = await data.phoneTakenByOther(phone, auth.user.id);
    if (taken.length) throw conflict("This mobile number is already registered.");
  }
  const rows = await data.updateProfileRow(
    fullName,
    phone,
    email ?? null,
    gender ?? null,
    birthDate ?? null,
    birthplace ?? null,
    auth.user.id,
  );
  const user = rows[0];
  if (!user) throw notFound("Account not found.");
  const scopes = await data.loadScopes(user.id);
  const { recordAudit } = await import("../../middleware/audit");
  await recordAudit(null, req, {
    action: "user.profile.update",
    entityType: "user",
    entityId: user.id,
    changes: { after: { fullName, phone, email: email ?? null } },
  });
  return { token: signAccessToken(user, scopes), user: toPublicUser(user, scopes) };
}
