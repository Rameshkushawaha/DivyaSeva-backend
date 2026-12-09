import { query, withTransaction, type PoolClient } from "../../db";
import type { Row } from "../../types";

/** Org admin data: scoped overview stats + staff (users, roles, temple_staff). */

export interface OrgScope {
  orgIds: string[] | null;   // null = unrestricted (super admin)
  templeIds: string[] | null;
}

const orgMatch = (column: string, scope: OrgScope, params: unknown[]): string => {
  // null/null scope = super admin -> unrestricted (fail-open by design).
  if (scope.orgIds === null && scope.templeIds === null) return "TRUE";
  // Joined queries (e.g. bookings x pujas) need the temple column
  // qualified with the same alias, or Postgres raises "ambiguous".
  const dot = column.indexOf(".");
  const templeColumn = dot >= 0 ? `${column.slice(0, dot)}.temple_id` : "temple_id";
  const parts: string[] = [];
  if (scope.orgIds?.length) {
    params.push(scope.orgIds);
    parts.push(`${column} = ANY($${params.length}::uuid[])`);
  }
  if (scope.templeIds?.length) {
    params.push(scope.templeIds);
    parts.push(`${templeColumn} = ANY($${params.length}::uuid[])`);
  }
  // Empty ids (no roles) still land here: fail-closed.
  return parts.length ? `(${parts.join(" OR ")})` : "FALSE";
};

export const overviewTemples = (scope: OrgScope) => {
  const params: unknown[] = [];
  return query<{ live: string; ready: string; kyc_pending: string; total: string }>(
    `SELECT COUNT(*) FILTER (WHERE status = 'live')::text AS live,
            COUNT(*) FILTER (WHERE status = 'ready')::text AS ready,
            COUNT(*) FILTER (WHERE status = 'kyc_pending')::text AS kyc_pending,
            COUNT(*)::text AS total
     FROM temples WHERE ${orgMatch("org_id", scope, params)}`,
    params,
  );
};

export const overviewBookings = (scope: OrgScope) => {
  const params: unknown[] = [];
  return query<{ pending: string; total: string }>(
    `SELECT COUNT(*) FILTER (WHERE status = 'pending')::text AS pending, COUNT(*)::text AS total
     FROM bookings WHERE ${orgMatch("org_id", scope, params)}`,
    params,
  );
};

export const overviewChadhava = (scope: OrgScope) => {
  const params: unknown[] = [];
  return query<{ pending: string }>(
    `SELECT COUNT(*) FILTER (WHERE status = 'pending')::text AS pending
     FROM chadhava_requests WHERE ${orgMatch("org_id", scope, params)}`,
    params,
  );
};

export const overviewDonations = (scope: OrgScope) => {
  const params: unknown[] = [];
  return query<{ confirmed: string }>(
    `SELECT COUNT(*) FILTER (WHERE status = 'confirmed')::text AS confirmed
     FROM donations WHERE ${orgMatch("org_id", scope, params)}`,
    params,
  );
};

export const overviewRevenue = (scope: OrgScope) => {
  const params: unknown[] = [];
  return query<{ month: string | null; total: string | null }>(
    `SELECT COALESCE(SUM(amount) FILTER (WHERE status = 'paid' AND paid_at >= date_trunc('month', now())), 0)::text AS month,
            COALESCE(SUM(amount) FILTER (WHERE status = 'paid'), 0)::text AS total
     FROM payments WHERE ${orgMatch("org_id", scope, params)}`,
    params,
  );
};

export interface RecentOrderRow extends Row {
  type: string;
  label: string;
  reference_no: string;
  amount: number;
  status: string;
  created_at: Date;
}

/** Latest activity across the three order types (single scoped list). */
export const recentOrders = (scope: OrgScope) => {
  const params: unknown[] = [];
  return query<RecentOrderRow>(
    `SELECT * FROM (
       SELECT 'booking' AS type, p.name AS label, b.reference_no, b.total_amount AS amount,
              b.status, b.created_at
       FROM bookings b JOIN pujas p ON p.id = b.puja_id
       WHERE ${orgMatch("b.org_id", scope, params)}
       UNION ALL
       SELECT 'chadhava' AS type, c.name AS label, r.reference_no, r.total_amount AS amount,
              r.status, r.created_at
       FROM chadhava_requests r JOIN chadhava_campaigns c ON c.id = r.campaign_id
       WHERE ${orgMatch("r.org_id", scope, params)}
       UNION ALL
       SELECT 'donation' AS type, d.seva_type AS label, d.reference_no, d.amount,
              d.status, d.created_at
       FROM donations d
       WHERE ${orgMatch("d.org_id", scope, params)}
     ) recent
     ORDER BY created_at DESC LIMIT 10`,
    params,
  );
};

/* --------------------------------- staff ---------------------------------- */

export const findTempleInScope = (templeId: string, scope: OrgScope) => {
  const parts: string[] = [];
  const params: unknown[] = [templeId];
  if (!(scope.orgIds === null && scope.templeIds === null)) {
    if (scope.orgIds?.length) {
      params.push(scope.orgIds);
      parts.push(`org_id = ANY($${params.length}::uuid[])`);
    }
    if (scope.templeIds?.length) {
      params.push(scope.templeIds);
      parts.push(`id = ANY($${params.length}::uuid[])`);
    }
    if (!parts.length) parts.push("FALSE");
  }
  return query<{ id: string; org_id: string; name: string }>(
    `SELECT id, org_id, name FROM temples WHERE id = $1 AND (${parts.join(" OR ")})`,
    params,
  );
};

export interface StaffListRow extends Row {
  id: string;
  full_name: string;
  phone: string;
  email: string | null;
  is_active: boolean;
  created_at: Date;
  roles: { role: string; orgId: string; templeId: string | null; isActive: boolean }[];
  assignments: { templeId: string; staffRole: string; status: string; designation: string | null }[];
}

export const listOrgStaff = (scope: OrgScope) => {
  const params: unknown[] = [];
  // null = super admin: that join side is unrestricted.
  const roleFilter = (): string => {
    if (scope.orgIds === null) return "TRUE";
    if (scope.orgIds.length) {
      params.push(scope.orgIds);
      return `r.org_id = ANY($${params.length}::uuid[])`;
    }
    return "FALSE";
  };
  const staffFilter = (): string => {
    if (scope.templeIds === null) return "TRUE";
    if (scope.templeIds.length) {
      params.push(scope.templeIds);
      return `ts.temple_id = ANY($${params.length}::uuid[])`;
    }
    return "FALSE";
  };
  const roleClause = roleFilter();
  const staffClause = staffFilter();
  return query<StaffListRow>(
    `SELECT u.id, u.full_name, u.phone, u.email, u.is_active, u.created_at,
       COALESCE(jsonb_agg(DISTINCT jsonb_build_object('role', r.role, 'orgId', r.org_id, 'templeId', r.temple_id, 'isActive', r.is_active))
                FILTER (WHERE r.id IS NOT NULL), '[]'::jsonb) AS roles,
       COALESCE(jsonb_agg(DISTINCT jsonb_build_object('templeId', ts.temple_id, 'staffRole', ts.staff_role, 'status', ts.status,
                'designation', ts.designation, 'specialization', ts.specialization, 'experienceYears', ts.experience_years))
                FILTER (WHERE ts.id IS NOT NULL), '[]'::jsonb) AS assignments
     FROM users u
     LEFT JOIN user_roles r ON r.user_id = u.id AND ${roleClause}
     LEFT JOIN temple_staff ts ON ts.user_id = u.id AND ${staffClause}
     WHERE r.id IS NOT NULL OR ts.id IS NOT NULL
     GROUP BY u.id
     ORDER BY u.created_at DESC`,
    params,
  );
};

export const phoneTaken = (phone: string) =>
  query<{ id: string }>("SELECT id FROM users WHERE phone = $1", [phone]);

export const emailTaken = (client: PoolClient, email: string) =>
  client.query<{ id: string }>("SELECT id FROM users WHERE email = $1", [email]).then((r) => r.rows);

export const insertStaffUser = async (
  client: PoolClient,
  values: { fullName: string; phone: string; email: string | null; passwordHash: string },
) =>
  (
    await client.query<{ id: string; full_name: string; phone: string; email: string | null; is_active: boolean }>(
      `INSERT INTO users (full_name, phone, email, role, password_hash)
     VALUES ($1,$2,$3,'devotee',$4)
     RETURNING id, full_name, phone, email, is_active`,
      [values.fullName, values.phone, values.email, values.passwordHash],
    )
  ).rows;

export const insertUserRole = (
  client: PoolClient,
  values: { userId: string; role: string; orgId: string; templeId: string; grantedBy: string | null },
) =>
  client.query(
    `INSERT INTO user_roles (user_id, role, org_id, temple_id, granted_by)
     VALUES ($1,$2,$3,$4,$5)`,
    [values.userId, values.role, values.orgId, values.templeId, values.grantedBy],
  );

export const insertTempleStaff = (
  client: PoolClient,
  values: {
    templeId: string;
    userId: string;
    staffRole: string;
    designation: string | null;
    specialization: string | null;
    experienceYears: number | null;
  },
) =>
  client.query(
    `INSERT INTO temple_staff (temple_id, user_id, staff_role, status, designation, specialization, experience_years, joined_at)
     VALUES ($1,$2,$3,'active',$4,$5,$6,now())`,
    [values.templeId, values.userId, values.staffRole, values.designation, values.specialization, values.experienceYears],
  );

/** Staff user belongs to the caller's scope (role row or temple_staff). */
export const findStaffUserInScope = (userId: string, scope: OrgScope) => {
  const params: unknown[] = [userId];
  const parts: string[] = [];
  if (!(scope.orgIds === null && scope.templeIds === null)) {
    if (scope.orgIds?.length) {
      params.push(scope.orgIds);
      parts.push(
        `EXISTS (SELECT 1 FROM user_roles ur WHERE ur.user_id = u.id AND ur.org_id = ANY($${params.length}::uuid[]))`,
      );
    }
    if (scope.templeIds?.length) {
      params.push(scope.templeIds);
      parts.push(
        `EXISTS (SELECT 1 FROM temple_staff ts2 WHERE ts2.user_id = u.id AND ts2.temple_id = ANY($${params.length}::uuid[]))`,
      );
    }
    if (!parts.length) parts.push("FALSE");
  }
  return query<{ id: string; full_name: string; phone: string; email: string | null; is_active: boolean }>(
    `SELECT u.id, u.full_name, u.phone, u.email, u.is_active FROM users u
     WHERE u.id = $1 AND (${parts.join(" OR ")})`,
    params,
  );
};

export const setStaffActive = (client: PoolClient, userId: string, isActive: boolean) =>
  client.query(
    "UPDATE users SET is_active = $2 WHERE id = $1",
    [userId, isActive],
  );

export const setUserRolesActive = (client: PoolClient, userId: string, isActive: boolean) =>
  client.query(
    "UPDATE user_roles SET is_active = $2 WHERE user_id = $1",
    [userId, isActive],
  );

export const setTempleStaffStatus = (client: PoolClient, userId: string, status: string) =>
  client.query(
    "UPDATE temple_staff SET status = $2 WHERE user_id = $1",
    [userId, status],
  );

export { withTransaction };
