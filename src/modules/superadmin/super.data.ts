import { query, withTransaction, type PoolClient } from "../../db";
import type { Row } from "../../types";

/** Super admin data access: platform CRUD, onboarding transitions, logs. */

/* -------------------------------- overview -------------------------------- */

export const platformOverview = () =>
  query<Row>(
    `SELECT
       (SELECT COUNT(*) FROM organizations)::text AS orgs,
       (SELECT COUNT(*) FROM temples)::text AS temples,
       (SELECT COUNT(*) FROM temples WHERE status = 'live')::text AS live_temples,
       (SELECT COUNT(*) FROM users WHERE role = 'devotee')::text AS devotees,
       (SELECT COUNT(*) FROM bookings)::text AS bookings,
       (SELECT COUNT(*) FROM donations)::text AS donations,
       (SELECT COALESCE(SUM(amount), 0) FROM payments
          WHERE status = 'paid' AND paid_at >= date_trunc('month', now()))::text AS revenue_month`,
  );

/* ------------------------------ organizations ------------------------------ */

export const listOrganizations = () =>
  query<Row>(
    `SELECT o.*, COUNT(t.id)::int AS temple_count
     FROM organizations o LEFT JOIN temples t ON t.org_id = o.id
     GROUP BY o.id ORDER BY o.created_at DESC`,
  );

export const findOrganization = (id: string) =>
  query<Row>("SELECT * FROM organizations WHERE id = $1", [id]);

export const insertOrganization = (client: PoolClient, values: Record<string, string | null>) =>
  client.query<Row>(
    `INSERT INTO organizations (slug, name, legal_name, contact_phone, contact_email, address, city, state, pincode, plan_code, status)
     VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10,'active') RETURNING *`,
    [values.slug, values.name, values.legal_name, values.contact_phone, values.contact_email, values.address, values.city, values.state, values.pincode, values.plan_code],
  ).then((r) => r.rows);

export const updateOrganization = (client: PoolClient, id: string, fields: Record<string, string>) => {
  const keys = Object.keys(fields);
  if (!keys.length) return query<Row>("SELECT * FROM organizations WHERE id = $1", [id]);
  const sets = keys.map((k, i) => `${k} = $${i + 2}`).join(", ");
  return client.query<Row>(`UPDATE organizations SET ${sets} WHERE id = $1 RETURNING *`, [id, ...keys.map((k) => fields[k])]).then((r) => r.rows);
};

export const planExists = (client: PoolClient, code: string) =>
  client.query<{ code: string }>("SELECT code FROM plans WHERE code = $1", [code]).then((r) => r.rows);

/* --------------------------------- users ---------------------------------- */

export interface UserRow extends Row {
  id: string;
  full_name: string;
  phone: string;
  email: string | null;
  role: string;
  is_active: boolean;
  created_at: Date;
}

export const listUsers = (q: string | null, role: string | null) => {
  const where: string[] = ["TRUE"];
  const params: unknown[] = [];
  if (q) {
    params.push(`%${q.toLowerCase()}%`);
    const i = params.length;
    where.push(`(LOWER(u.full_name) LIKE $${i} OR u.phone LIKE $${i} OR LOWER(COALESCE(u.email, '')) LIKE $${i})`);
  }
  if (role) {
    params.push(role);
    where.push(`(u.role = $${params.length} OR EXISTS (SELECT 1 FROM user_roles ur WHERE ur.user_id = u.id AND ur.role = $${params.length}))`);
  }
  return query<UserRow & { scopes: unknown }>(
    `SELECT u.id, u.full_name, u.phone, u.email, u.role, u.is_active, u.created_at,
       COALESCE(jsonb_agg(jsonb_build_object('id', r.id, 'role', r.role, 'orgId', r.org_id, 'templeId', r.temple_id, 'isActive', r.is_active))
                FILTER (WHERE r.id IS NOT NULL), '[]'::jsonb) AS scopes
     FROM users u
     LEFT JOIN user_roles r ON r.user_id = u.id
     WHERE ${where.join(" AND ")}
     GROUP BY u.id
     ORDER BY u.created_at DESC LIMIT 200`,
    params,
  );
};

export const findUserById = (id: string) =>
  query<UserRow>("SELECT id, full_name, phone, email, role, is_active, created_at FROM users WHERE id = $1", [id]);

export const phoneTaken = (client: PoolClient, phone: string) =>
  client.query<{ id: string }>("SELECT id FROM users WHERE phone = $1", [phone]).then((r) => r.rows);

export const emailTaken = (client: PoolClient, email: string) =>
  client.query<{ id: string }>("SELECT id FROM users WHERE email = $1", [email]).then((r) => r.rows);

export const insertUser = (
  client: PoolClient,
  values: { fullName: string; phone: string; email: string | null; role: string; passwordHash: string | null },
) =>
  client.query<UserRow>(
    `INSERT INTO users (full_name, phone, email, role, password_hash)
     VALUES ($1,$2,$3,$4,$5)
     RETURNING id, full_name, phone, email, role, is_active, created_at`,
    [values.fullName, values.phone, values.email, values.role, values.passwordHash],
  ).then((r) => r.rows);

export const setUserActive = (client: PoolClient, id: string, isActive: boolean) =>
  client.query<UserRow>(
    "UPDATE users SET is_active = $2 WHERE id = $1 RETURNING id, full_name, phone, email, role, is_active, created_at",
    [id, isActive],
  ).then((r) => r.rows);

export const userScopes = (userId: string) =>
  query<Row>(
    `SELECT id, role, org_id, temple_id, is_active FROM user_roles
     WHERE user_id = $1 ORDER BY created_at`,
    [userId],
  );

export const findRoleById = (client: PoolClient, roleId: string) =>
  client.query<Row>("SELECT id, user_id, role, org_id, temple_id, is_active FROM user_roles WHERE id = $1", [roleId]).then((r) => r.rows);

export const grantRole = (
  client: PoolClient,
  values: { userId: string; role: string; orgId: string; templeId: string | null; grantedBy: string },
) =>
  client.query<Row>(
    `INSERT INTO user_roles (user_id, role, org_id, temple_id, granted_by)
     VALUES ($1,$2,$3,$4,$5)
     RETURNING id, role, org_id, temple_id, is_active`,
    [values.userId, values.role, values.orgId, values.templeId, values.grantedBy],
  ).then((r) => r.rows);

export const revokeRole = (client: PoolClient, roleId: string) =>
  client.query<Row>(
    "UPDATE user_roles SET is_active = FALSE WHERE id = $1 RETURNING id, role, org_id, temple_id, is_active",
    [roleId],
  ).then((r) => r.rows);

export const orgExists = (client: PoolClient, orgId: string) =>
  client.query<{ id: string; name: string }>("SELECT id, name FROM organizations WHERE id = $1", [orgId]).then((r) => r.rows);

export const templeExists = (client: PoolClient, templeId: string) =>
  client.query<{ id: string; name: string }>("SELECT id, name FROM temples WHERE id = $1", [templeId]).then((r) => r.rows);

/* -------------------------------- temples --------------------------------- */

export const listTemples = (status: string | null, orgId: string | null) => {
  const where: string[] = ["TRUE"];
  const params: unknown[] = [];
  if (status) {
    params.push(status);
    where.push(`t.status = $${params.length}`);
  }
  if (orgId) {
    params.push(orgId);
    where.push(`t.org_id = $${params.length}::uuid`);
  }
  return query<Row>(
    `SELECT t.*, o.name AS org_name
     FROM temples t JOIN organizations o ON o.id = t.org_id
     WHERE ${where.join(" AND ")}
     ORDER BY t.created_at DESC LIMIT 200`,
    params,
  );
};

export const findTemple = (id: string) =>
  query<Row & { org_id: string; status: string; kyc_status: string; onboarding_step: number; name: string }>(
    `SELECT t.*, o.name AS org_name FROM temples t JOIN organizations o ON o.id = t.org_id WHERE t.id = $1`,
    [id],
  );

export const listTempleKyc = (templeId: string) =>
  query<Row>(
    `SELECT id, temple_id, org_id, doc_type, doc_number, file_url, status, remarks, reviewed_by, reviewed_at, created_at
     FROM kyc_documents WHERE temple_id = $1 ORDER BY created_at`,
    [templeId],
  );

export const listTempleAccounts = (templeId: string) =>
  query<Row>("SELECT * FROM payment_accounts WHERE temple_id = $1 ORDER BY created_at DESC", [templeId]);

export const listTempleStaffRows = (templeId: string) =>
  query<Row>(
    `SELECT ts.*, u.full_name, u.phone, u.email FROM temple_staff ts
     JOIN users u ON u.id = ts.user_id WHERE ts.temple_id = $1 ORDER BY ts.created_at`,
    [templeId],
  );

export const updateTemple = (client: PoolClient, id: string, fields: Record<string, string | number>) => {
  const keys = Object.keys(fields);
  const sets = keys.map((k, i) => `${k} = $${i + 2}`).join(", ");
  return client.query<Row & { status: string }>(
    `UPDATE temples SET ${sets} WHERE id = $1 RETURNING *`,
    [id, ...keys.map((k) => fields[k])],
  ).then((r) => r.rows);
};

export const findKycDocument = (client: PoolClient, documentId: string) =>
  client.query<Row & { temple_id: string | null; org_id: string; status: string }>(
    "SELECT * FROM kyc_documents WHERE id = $1",
    [documentId],
  ).then((r) => r.rows);

export const reviewKycDocument = (
  client: PoolClient,
  documentId: string,
  values: { status: string; reviewedBy: string; remarks: string | null },
) =>
  client.query<Row>(
    `UPDATE kyc_documents SET status = $2, reviewed_by = $3, reviewed_at = now(), remarks = $4
     WHERE id = $1 RETURNING *`,
    [documentId, values.status, values.reviewedBy, values.remarks],
  ).then((r) => r.rows);

/** Every temple doc approved? (count includes only this temple's docs) */
export const allDocsApproved = (client: PoolClient, templeId: string) =>
  client.query<{ total: string; approved: string }>(
    `SELECT COUNT(*)::text AS total,
            COUNT(*) FILTER (WHERE status = 'approved')::text AS approved
     FROM kyc_documents WHERE temple_id = $1`,
    [templeId],
  ).then((r) => r.rows);

/** Onboarding promotions keep GREATEST(onboarding_step, n) semantics. */
export const promoteTempleKyc = (client: PoolClient, templeId: string) =>
  client.query<Row & { status: string; org_id: string }>(
    `UPDATE temples SET kyc_status = 'approved', status = 'payment_pending',
       onboarding_step = GREATEST(onboarding_step, 6)
     WHERE id = $1 RETURNING *`,
    [templeId],
  ).then((r) => r.rows);

export const rejectTempleKyc = (client: PoolClient, templeId: string) =>
  client.query<Row & { status: string; org_id: string }>(
    "UPDATE temples SET kyc_status = 'rejected' WHERE id = $1 RETURNING *",
    [templeId],
  ).then((r) => r.rows);

export const findPaymentAccount = (client: PoolClient, id: string) =>
  client.query<Row & { temple_id: string | null; org_id: string; is_verified: boolean; method: string }>(
    "SELECT * FROM payment_accounts WHERE id = $1",
    [id],
  ).then((r) => r.rows);

export const verifyPaymentAccount = (client: PoolClient, id: string, approve: boolean, reviewerId: string) =>
  client.query<Row>(
    `UPDATE payment_accounts SET is_verified = $2, verified_by = $3,
       verified_at = CASE WHEN $2 THEN now() ELSE NULL END
     WHERE id = $1 RETURNING *`,
    [id, approve, reviewerId],
  ).then((r) => r.rows);

export const hasVerifiedInstrument = (client: PoolClient, templeId: string) =>
  client.query<{ ok: boolean }>(
    `SELECT EXISTS (
       SELECT 1 FROM payment_accounts
       WHERE temple_id = $1 AND is_verified AND is_active AND method IN ('upi_qr','gateway')
     ) AS ok`,
    [templeId],
  ).then((r) => r.rows);

export const promoteTempleReady = (client: PoolClient, templeId: string) =>
  client.query<Row & { status: string; org_id: string }>(
    `UPDATE temples SET status = 'ready', onboarding_step = GREATEST(onboarding_step, 8)
     WHERE id = $1 AND status = 'payment_pending' RETURNING *`,
    [templeId],
  ).then((r) => r.rows);

export const markTempleLive = (client: PoolClient, templeId: string) =>
  client.query<Row & { status: string; org_id: string }>(
    `UPDATE temples SET status = 'live', go_live_at = now(), onboarding_step = 9
     WHERE id = $1 AND status = 'ready' RETURNING *`,
    [templeId],
  ).then((r) => r.rows);

/* ---------------------------------- logs ---------------------------------- */

export const listAuditLogs = (filters: { orgId: string | null; action: string | null; limit: number; offset: number }) => {
  const where: string[] = ["TRUE"];
  const params: unknown[] = [];
  if (filters.orgId) {
    params.push(filters.orgId);
    where.push(`org_id = $${params.length}::uuid`);
  }
  if (filters.action) {
    params.push(`${filters.action}%`);
    where.push(`action LIKE $${params.length}`);
  }
  params.push(filters.limit);
  params.push(filters.offset);
  return query<Row>(
    `SELECT * FROM audit_logs WHERE ${where.join(" AND ")}
     ORDER BY created_at DESC LIMIT $${params.length - 1} OFFSET $${params.length}`,
    params,
  );
};

export const listLoginLogs = (filters: { phone: string | null; limit: number; offset: number }) => {
  const where: string[] = ["TRUE"];
  const params: unknown[] = [];
  if (filters.phone) {
    params.push(`${filters.phone}%`);
    where.push(`phone LIKE $${params.length}`);
  }
  params.push(filters.limit);
  params.push(filters.offset);
  return query<Row>(
    `SELECT * FROM login_logs WHERE ${where.join(" AND ")}
     ORDER BY created_at DESC LIMIT $${params.length - 1} OFFSET $${params.length}`,
    params,
  );
};

export { withTransaction };
