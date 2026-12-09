import type { PoolClient } from "pg";
import type { Request } from "express";
import type { AuthContext } from "../types";

/**
 * Audit trail helpers (requirement: "have to maintain all log").
 *
 * recordAudit  — one row per mutating business action, ideally written
 *                with the SAME client/transaction as the change itself
 *                so the log can never diverge from the data.
 * recordLogin  — one row per authentication attempt, success or failure.
 */

export interface AuditEntry {
  action: string;        // e.g. "temple.kyc.approve", "booking.assign_pujari"
  entityType: string;    // e.g. "temple", "booking", "payment_account"
  entityId?: string | null;
  orgId?: string | null;
  templeId?: string | null;
  changes?: { before?: Record<string, unknown> | null; after?: Record<string, unknown> | null } | null;
}

export async function recordAudit(
  client: PoolClient | null,
  req: Request | null,
  entry: AuditEntry,
): Promise<void> {
  const auth: AuthContext | undefined = req?.auth;
  const actorRoles = auth
    ? auth.scopes.map((s) => `${s.role}@${s.temple_id || s.org_id}`).join(", ") || auth.user.role
    : null;
  const sql = `INSERT INTO audit_logs
      (actor_id, actor_phone, actor_roles, org_id, temple_id, action, entity_type, entity_id, changes, ip, user_agent)
      VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10,$11)`;
  const params = [
    auth?.user.id ?? null,
    auth?.user.phone ?? null,
    actorRoles,
    entry.orgId ?? null,
    entry.templeId ?? null,
    entry.action,
    entry.entityType,
    entry.entityId ?? null,
    entry.changes ? JSON.stringify(entry.changes) : null,
    req?.ip ?? null,
    (req?.headers["user-agent"] as string | undefined)?.slice(0, 300) ?? null,
  ];
  if (client) await client.query(sql, params);
  else {
    const { query } = await import("../db");
    await query(sql, params);
  }
}

export interface LoginLogEntry {
  userId?: string | null;
  phone?: string | null;
  roleAttempted?: string | null;
  method: "otp" | "password" | "refresh";
  success: boolean;
  failureReason?: string | null;
}

export async function recordLogin(
  client: PoolClient | null,
  req: Request | null,
  entry: LoginLogEntry,
): Promise<void> {
  const sql = `INSERT INTO login_logs
      (user_id, phone, role_attempted, method, success, failure_reason, ip, user_agent)
      VALUES ($1,$2,$3,$4,$5,$6,$7,$8)`;
  const params = [
    entry.userId ?? null,
    entry.phone ?? null,
    entry.roleAttempted ?? null,
    entry.method,
    entry.success,
    entry.failureReason ?? null,
    req?.ip ?? null,
    (req?.headers["user-agent"] as string | undefined)?.slice(0, 300) ?? null,
  ];
  if (client) await client.query(sql, params);
  else {
    const { query } = await import("../db");
    await query(sql, params);
  }
}
