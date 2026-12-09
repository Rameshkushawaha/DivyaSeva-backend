import { query, withTransaction, type PoolClient } from "../../db";
import type { DbUser, ScopedRole, Row } from "../../types";

/**
 * Data access for authentication: OTP codes, users, staff scopes,
 * refresh tokens, login logs. All SQL lives here — the service layer
 * never writes queries itself.
 */

export interface OtpRow extends Row {
  id: string;
  code: string;
  expires_at: Date;
  consumed_at: Date | null;
  attempts: number;
}

export const findLatestOtp = (phone: string, purpose: string) =>
  query<OtpRow>(
    `SELECT id, code, expires_at, consumed_at, attempts FROM otp_codes
     WHERE phone = $1 AND purpose = $2 AND consumed_at IS NULL
     ORDER BY created_at DESC LIMIT 1`,
    [phone, purpose],
  );

export const createOtp = (client: PoolClient, phone: string, code: string, purpose: string) =>
  client.query(
    `INSERT INTO otp_codes (phone, code, purpose, expires_at)
     VALUES ($1, $2, $3, now() + interval '10 minutes')`,
    [phone, code, purpose],
  );

export const consumeOpenOtps = (client: PoolClient, phone: string, purpose: string) =>
  client.query(
    `UPDATE otp_codes SET consumed_at = now()
     WHERE phone = $1 AND purpose = $2 AND consumed_at IS NULL`,
    [phone, purpose],
  );

export const bumpOtpAttempts = (id: string) =>
  query("UPDATE otp_codes SET attempts = attempts + 1 WHERE id = $1", [id]);

export const markOtpConsumed = (id: string) =>
  query("UPDATE otp_codes SET consumed_at = now() WHERE id = $1", [id]);

export const findUserByPhone = (phone: string) =>
  query<DbUser>(
    `SELECT id, full_name, phone, email, gender, birth_date, birthplace, role, is_active
     FROM users WHERE phone = $1`,
    [phone],
  );

export const findStaffUserByPhone = (phone: string) =>
  query<DbUser & { password_hash: string | null }>(
    `SELECT id, full_name, phone, email, gender, birth_date, birthplace, role, is_active, password_hash
     FROM users WHERE phone = $1`,
    [phone],
  );

export const createUser = (client: PoolClient, fullName: string, phone: string) =>
  client.query<DbUser>(
    `INSERT INTO users (full_name, phone) VALUES ($1, $2)
     RETURNING id, full_name, phone, email, gender, birth_date, birthplace, role, is_active`,
    [fullName, phone],
  );

export const renameUser = (userId: string, fullName: string) =>
  query<DbUser>(
    `UPDATE users SET full_name = $1 WHERE id = $2
     RETURNING id, full_name, phone, email, gender, birth_date, birthplace, role, is_active`,
    [fullName, userId],
  );

export const loadScopes = (userId: string) =>
  query<ScopedRole>(
    `SELECT role, org_id, temple_id FROM user_roles
     WHERE user_id = $1 AND is_active AND org_id IS NOT NULL`,
    [userId],
  );

export const phoneTakenByOther = (phone: string, userId: string) =>
  query("SELECT 1 FROM users WHERE phone = $1 AND id <> $2", [phone, userId]);

export const updateProfileRow = (
  fullName: string,
  phone: string,
  email: string | null,
  gender: string | null,
  birthDate: string | null,
  birthplace: string | null,
  userId: string,
) =>
  query<DbUser>(
    `UPDATE users SET full_name = $1, phone = $2, email = $3, gender = $4,
       birth_date = $5, birthplace = $6
     WHERE id = $7
     RETURNING id, full_name, phone, email, gender, birth_date, birthplace, role, is_active`,
    [fullName, phone, email, gender, birthDate, birthplace, userId],
  );

export const touchLastLogin = (userId: string) =>
  query("UPDATE users SET last_login_at = now() WHERE id = $1", [userId]);

/* ------------------------------- refresh tokens -------------------------- */

export const insertRefreshToken = (
  client: PoolClient,
  userId: string,
  tokenHash: string,
  days: number,
  ip: string | null,
  userAgent: string | null,
) =>
  client.query<{ id: string; expires_at: Date }>(
    `INSERT INTO refresh_tokens (user_id, token_hash, expires_at, ip, user_agent)
     VALUES ($1, $2, now() + ($3 || ' days')::interval, $4, $5)
     RETURNING id, expires_at`,
    [userId, tokenHash, String(days), ip, userAgent],
  );

export const findLiveRefreshToken = (tokenHash: string) =>
  query<{ id: string; user_id: string; expires_at: Date; revoked_at: Date | null }>(
    `SELECT id, user_id, expires_at, revoked_at FROM refresh_tokens
     WHERE token_hash = $1`,
    [tokenHash],
  );

export const revokeRefreshToken = (client: PoolClient, id: string) =>
  client.query("UPDATE refresh_tokens SET revoked_at = now() WHERE id = $1 AND revoked_at IS NULL", [id]);

export const revokeAllRefreshTokens = (userId: string) =>
  query(
    "UPDATE refresh_tokens SET revoked_at = now() WHERE user_id = $1 AND revoked_at IS NULL",
    [userId],
  );

/* --------------------------------- logins -------------------------------- */

export const loginsInTransaction = {
  /** recordLogin via the tx client (audit.ts handles non-tx case). */
  insertLoginLog: async (
    client: PoolClient,
    entry: {
      userId?: string | null;
      phone?: string | null;
      roleAttempted?: string | null;
      method: "otp" | "password" | "refresh";
      success: boolean;
      failureReason?: string | null;
      ip?: string | null;
      userAgent?: string | null;
    },
  ) => {
    await client.query(
      `INSERT INTO login_logs
         (user_id, phone, role_attempted, method, success, failure_reason, ip, user_agent)
       VALUES ($1,$2,$3,$4,$5,$6,$7,$8)`,
      [
        entry.userId ?? null,
        entry.phone ?? null,
        entry.roleAttempted ?? null,
        entry.method,
        entry.success,
        entry.failureReason ?? null,
        entry.ip ?? null,
        entry.userAgent ?? null,
      ],
    );
  },
};

export { withTransaction };
