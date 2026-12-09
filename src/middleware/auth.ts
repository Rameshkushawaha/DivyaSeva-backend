import jwt from "jsonwebtoken";
import type { NextFunction, Request, Response } from "express";
import { config } from "../config";
import { query } from "../db";
import type { AuthContext, DbUser, ScopedRole } from "../types";
import { unauthorized } from "../utils";

interface AccessPayload {
  sub: string;
  role: DbUser["role"];
  scopes: ScopedRole[];
  typ?: "access";
}

/** Sign the access JWT for a user + their staff scopes. */
export function signAccessToken(user: DbUser, scopes: ScopedRole[]): string {
  const payload: AccessPayload = { sub: user.id, role: user.role, scopes, typ: "access" };
  const options: jwt.SignOptions = { expiresIn: config.jwt.expires as jwt.SignOptions["expiresIn"] };
  return jwt.sign(payload, config.jwt.secret, options);
}

export function verifyAccessToken(token: string): AccessPayload | null {
  try {
    const payload = jwt.verify(token, config.jwt.secret) as AccessPayload;
    return payload && payload.sub && payload.role ? payload : null;
  } catch {
    return null;
  }
}

function buildContext(user: DbUser, scopes: ScopedRole[]): AuthContext {
  const orgIds = Array.from(new Set(scopes.map((s) => s.org_id)));
  return {
    user,
    scopes,
    isSuperAdmin: user.role === "super_admin",
    orgIds,
    templeIdsOf: (role) =>
      scopes.filter((s) => s.role === role && s.temple_id).map((s) => s.temple_id as string),
    hasOrgRole: (orgId, roles) =>
      user.role === "super_admin" ||
      scopes.some((s) => roles.includes(s.role) && s.org_id === orgId),
    hasTempleRole: (templeId, roles) =>
      user.role === "super_admin" ||
      scopes.some((s) => roles.includes(s.role) && s.temple_id === templeId),
  };
}

/**
 * Attaches req.auth when a valid Bearer token is present. Requests
 * without a token continue as guests so public browsing stays anonymous.
 */
export async function optionalAuth(req: Request, _res: Response, next: NextFunction): Promise<void> {
  try {
    const header = req.headers.authorization || "";
    if (header.startsWith("Bearer ")) {
      const payload = verifyAccessToken(header.slice(7));
      if (payload) {
        const rows = await query<DbUser>(
          `SELECT id, full_name, phone, email, gender, birth_date, birthplace, role, is_active
           FROM users WHERE id = $1 AND is_active`,
          [payload.sub],
        );
        const user = rows[0];
        if (user) req.auth = buildContext(user, payload.scopes || []);
      }
    }
  } catch {
    // invalid/expired token: treat as guest
  }
  next();
}

/** 401 when no valid token — used by /me, order history, staff areas. */
export function requireAuth(req: Request, _res: Response, next: NextFunction): void {
  if (!req.auth) {
    next(unauthorized());
    return;
  }
  next();
}

/** 403 unless the caller is the platform super admin. */
export function requireSuperAdmin(req: Request, _res: Response, next: NextFunction): void {
  if (!req.auth) {
    next(unauthorized());
    return;
  }
  if (!req.auth.isSuperAdmin) {
    next(new Error("Super admin access required."));
    return;
  }
  next();
}

/**
 * 403 unless the caller holds at least one of the given staff roles.
 * Scope checks (which org/temple) stay with the service layer.
 */
export function requireStaffRole(
  ...roles: ScopedRole["role"][]
): (req: Request, _res: Response, next: NextFunction) => void {
  return (req, _res, next) => {
    if (!req.auth) {
      next(unauthorized());
      return;
    }
    const allowed = req.auth.isSuperAdmin || req.auth.scopes.some((s) => roles.includes(s.role));
    if (!allowed) {
      next(new Error("Staff role required."));
      return;
    }
    next();
  };
}

/** Used by the auth service to build fresh contexts at login time. */
export { buildContext };
