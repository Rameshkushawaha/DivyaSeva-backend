import { query, withTransaction, type PoolClient } from "../../db";
import type { Row } from "../../types";

/**
 * Temple data access: public directory + org-side onboarding (profile,
 * KYC documents, payment accounts, staff). All SQL for the module.
 */

export interface TempleRow extends Row {
  id: string;
  org_id: string;
  slug: string;
  name: string;
  city: string;
  state: string;
  region: string;
  deity: string;
  image: string;
  image_fallback: string | null;
  description: string;
  detail: string | null;
  status: string;
  onboarding_step: number;
  kyc_status: string;
  go_live_at: Date | null;
  is_featured: boolean;
  is_active: boolean;
  created_at: Date;
}

/* -------------------------------- public --------------------------------- */

export const listPublic = (region?: string, q?: string) => {
  const where = ["is_active", "status = 'live'"];
  const params: unknown[] = [];
  if (region) {
    params.push(region);
    where.push(`region = $${params.length}`);
  }
  if (q) {
    params.push(`%${q.toLowerCase()}%`);
    const i = params.length;
    where.push(
      `(LOWER(name) LIKE $${i} OR LOWER(city) LIKE $${i} OR LOWER(state) LIKE $${i} OR LOWER(deity) LIKE $${i} OR LOWER(description) LIKE $${i})`,
    );
  }
  return query<TempleRow>(
    `SELECT id, org_id, slug, name, city, state, region, deity, image, image_fallback, description
     FROM temples WHERE ${where.join(" AND ")}
     ORDER BY sort_order`,
    params,
  );
};

export const findPublicBySlug = (slug: string) =>
  query<TempleRow>(
    `SELECT id, org_id, slug, name, city, state, region, deity, image, image_fallback, description, detail
     FROM temples WHERE slug = $1 AND is_active AND status = 'live'`,
    [slug],
  );

/* ------------------------------ org CRUD ---------------------------------- */

export const findManagedById = (id: string) =>
  query<TempleRow>("SELECT * FROM temples WHERE id = $1", [id]);

export const listManaged = (orgIds: string[] | null, templeIds: string[] | null, all = false) => {
  const parts: string[] = [];
  const params: unknown[] = [];
  if (orgIds && orgIds.length) {
    params.push(orgIds);
    parts.push(`org_id = ANY($${params.length}::uuid[])`);
  }
  if (templeIds && templeIds.length) {
    params.push(templeIds);
    parts.push(`id = ANY($${params.length}::uuid[])`);
  }
  // `all` lets the super admin list every temple; otherwise an empty
  // scope hides everything (fail-closed).
  const scope = all ? "TRUE" : parts.length ? `(${parts.join(" OR ")})` : "FALSE";
  return query<TempleRow>(
    `SELECT * FROM temples WHERE ${scope} ORDER BY created_at DESC`,
    params,
  );
};

export const insertTemple = async (
  client: PoolClient,
  values: {
    orgId: string;
    slug: string;
    name: string;
    city: string;
    state: string;
    region: string;
    deity: string;
    image: string;
    description: string;
    detail: string | null;
  },
) =>
  (
    await client.query<TempleRow>(
      `INSERT INTO temples (org_id, slug, name, city, state, region, deity, image, description, detail)
     VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10)
     RETURNING *`,
      [values.orgId, values.slug, values.name, values.city, values.state, values.region, values.deity, values.image, values.description, values.detail],
    )
  ).rows;

export const updateTempleProfile = (id: string, fields: Record<string, string | null>) => {
  const keys = Object.keys(fields);
  if (!keys.length) return query<TempleRow>("SELECT * FROM temples WHERE id = $1", [id]);
  const sets = keys.map((k, i) => `${k} = $${i + 2}`).join(", ");
  return query<TempleRow>(
    `UPDATE temples SET ${sets} WHERE id = $1 RETURNING *`,
    [id, ...keys.map((k) => fields[k])],
  );
};

/* --------------------------- KYC + readiness ------------------------------ */

export interface KycDocRow extends Row {
  id: string;
  temple_id: string | null;
  doc_type: string;
  doc_number: string | null;
  file_url: string;
  status: string;
  remarks: string | null;
  created_at: Date;
}

export const insertKycDocuments = (
  client: PoolClient,
  templeId: string,
  orgId: string,
  docs: { docType: string; docNumber?: string; fileUrl: string }[],
) =>
  Promise.all(
    docs.map((d) =>
      client.query<KycDocRow>(
        `INSERT INTO kyc_documents (org_id, temple_id, doc_type, doc_number, file_url)
         VALUES ($1,$2,$3,$4,$5) RETURNING *`,
        [orgId, templeId, d.docType, d.docNumber ?? null, d.fileUrl],
      ),
    ),
  );

export const listKycDocuments = (templeId: string) =>
  query<KycDocRow>(
    `SELECT id, temple_id, doc_type, doc_number, file_url, status, remarks, created_at
     FROM kyc_documents WHERE temple_id = $1 ORDER BY created_at`,
    [templeId],
  );

/** KYC submit: documents in + state machine move to kyc_pending. */
export const markKycPending = async (client: PoolClient, templeId: string) =>
  (
    await client.query<TempleRow>(
      `UPDATE temples SET status = 'kyc_pending', kyc_status = 'pending',
         onboarding_step = GREATEST(onboarding_step, 5)
       WHERE id = $1 RETURNING *`,
      [templeId],
    )
  ).rows;

export const countActivePujaris = (templeId: string) =>
  query<{ count: string }>(
    `SELECT COUNT(*)::text AS count FROM temple_staff
     WHERE temple_id = $1 AND staff_role = 'pujari' AND status = 'active'`,
    [templeId],
  );

export const hasVerifiedInstrument = (templeId: string) =>
  query<{ ok: boolean }>(
    `SELECT EXISTS (
       SELECT 1 FROM payment_accounts
       WHERE temple_id = $1 AND is_verified AND is_active AND method IN ('upi_qr','gateway')
     ) AS ok`,
    [templeId],
  );

export const listTempleStaff = (templeId: string) =>
  query(
    `SELECT ts.id, ts.user_id, ts.staff_role, ts.designation, ts.specialization,
            ts.experience_years, ts.status, ts.is_primary, u.full_name, u.phone, u.email
     FROM temple_staff ts JOIN users u ON u.id = ts.user_id
     WHERE ts.temple_id = $1 ORDER BY ts.created_at`,
    [templeId],
  );

/* --------------------------- payment accounts ----------------------------- */

export interface PaymentAccountRow extends Row {
  id: string;
  temple_id: string | null;
  org_id: string;
  method: string;
  provider: string;
  upi_vpa: string | null;
  qr_image_url: string | null;
  account_holder: string | null;
  account_number_masked: string | null;
  ifsc_masked: string | null;
  is_verified: boolean;
  verified_at: Date | null;
  is_active: boolean;
  created_at: Date;
}

export const listPaymentAccounts = (templeId: string) =>
  query<PaymentAccountRow>(
    `SELECT * FROM payment_accounts WHERE temple_id = $1 ORDER BY created_at DESC`,
    [templeId],
  );

export const insertPaymentAccount = async (
  client: PoolClient,
  values: {
    templeId: string;
    orgId: string;
    method: string;
    provider: string;
    upiVpa: string | null;
    qrImageUrl: string | null;
    accountHolder: string | null;
    accountNumberMasked: string | null;
    ifscMasked: string | null;
  },
) =>
  (
    await client.query<PaymentAccountRow>(
      `INSERT INTO payment_accounts
       (temple_id, org_id, method, provider, upi_vpa, qr_image_url,
        account_holder, account_number_masked, ifsc_masked)
     VALUES ($1,$2,$3,COALESCE($4,'none'),$5,$6,$7,$8,$9)
     RETURNING *`,
      [values.templeId, values.orgId, values.method, values.provider, values.upiVpa, values.qrImageUrl, values.accountHolder, values.accountNumberMasked, values.ifscMasked],
    )
  ).rows;

export { withTransaction };
