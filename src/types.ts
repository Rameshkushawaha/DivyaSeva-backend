import type { QueryResultRow } from "pg";

/* ------------------------------ domain rows ------------------------------ */

export interface DbUser {
  id: string;
  full_name: string;
  phone: string;
  email: string | null;
  gender: string | null;
  birth_date: string | null;
  birthplace: string | null;
  role: "devotee" | "super_admin";
  is_active: boolean;
}

/** One row of user_roles — a staff role scoped to an org / temple. */
export interface ScopedRole {
  role: "org_admin" | "temple_manager" | "pujari";
  org_id: string;
  temple_id: string | null;
}

export interface ScopeWithLabels extends ScopedRole {
  org_name?: string | null;
  temple_name?: string | null;
}

/** Serialized user returned by every auth endpoint. */
export interface PublicUser {
  id: string;
  fullName: string;
  phone: string;
  email: string | null;
  gender: string | null;
  birthDate: string | null;
  birthplace: string | null;
  role: "devotee" | "super_admin";
  scopes: ScopedRole[];
}

/* --------------------------- request auth context ------------------------ */

/**
 * Everything the authorization layer needs about the caller. Built by
 * optionalAuth from the JWT (signature + active user check); scopes are
 * embedded in the token so tenant checks never hit the DB twice.
 */
export interface AuthContext {
  user: DbUser;
  scopes: ScopedRole[];
  isSuperAdmin: boolean;
  /** org ids the caller can act on (super admin: any, resolved by callers) */
  orgIds: string[];
  /** temple ids for a given role, e.g. templeIdsOf("pujari") */
  templeIdsOf: (role: AuthContext["scopes"][number]["role"]) => string[];
  hasOrgRole: (orgId: string, roles: ScopedRole["role"][]) => boolean;
  hasTempleRole: (templeId: string, roles: ScopedRole["role"][]) => boolean;
}

declare global {
  // eslint-disable-next-line @typescript-eslint/no-namespace
  namespace Express {
    interface Request {
      auth?: AuthContext;
    }
  }
}

export type Row = QueryResultRow;
