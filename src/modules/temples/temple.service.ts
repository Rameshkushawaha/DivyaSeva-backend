import type { AuthContext } from "../../types";
import { forbidden, notFound } from "../../utils";
import { recordAudit } from "../../middleware/audit";
import * as data from "./temple.data";
import type { TempleRow } from "./temple.data";
import type {
  KycDocumentInput,
  PaymentAccountInput,
  TempleListQuery,
  TempleProfileInput,
} from "./temple.validation";

/**
 * Temple business layer: public directory (LIVE temples only) and the
 * org-side onboarding workflow (profile -> KYC -> payment instrument),
 * with go-live readiness computed from real data, never claimed.
 */

/* ----------------------------- serialization ------------------------------ */

export function toPublicTemple(row: TempleRow): Record<string, unknown> {
  return {
    slug: row.slug,
    name: row.name,
    city: row.city,
    state: row.state,
    region: row.region,
    deity: row.deity,
    image: row.image,
    imageFallback: row.image_fallback,
    description: row.description,
    detail: row.detail,
  };
}

export function toManagedTemple(row: TempleRow): Record<string, unknown> {
  return {
    id: row.id,
    orgId: row.org_id,
    slug: row.slug,
    name: row.name,
    city: row.city,
    state: row.state,
    region: row.region,
    deity: row.deity,
    image: row.image,
    imageFallback: row.image_fallback,
    description: row.description,
    detail: row.detail,
    status: row.status,
    onboardingStep: row.onboarding_step,
    kycStatus: row.kyc_status,
    goLiveAt: row.go_live_at,
    isFeatured: row.is_featured,
    isActive: row.is_active,
    createdAt: row.created_at,
  };
}

/* ------------------------------- scoping ---------------------------------- */

/**
 * Org admin reaches every temple of their org; a temple_manager may read
 * their own temple only; writes stay org_admin / super admin.
 */
function assertCanRead(auth: AuthContext, temple: TempleRow): void {
  if (auth.isSuperAdmin) return;
  const ok =
    auth.hasOrgRole(temple.org_id, ["org_admin"]) ||
    auth.hasTempleRole(temple.id, ["temple_manager"]);
  if (!ok) throw forbidden("You do not have access to this temple.");
}

function assertCanWrite(auth: AuthContext, temple: TempleRow): void {
  if (auth.isSuperAdmin) return;
  if (!auth.hasOrgRole(temple.org_id, ["org_admin"])) {
    throw forbidden("Only the organization admin can modify this temple.");
  }
}

/** Org ids an org_admin caller manages (super admin passes any orgId explicitly). */
export const adminOrgIds = (auth: AuthContext): string[] =>
  Array.from(new Set(auth.scopes.filter((s) => s.role === "org_admin").map((s) => s.org_id)));

/* -------------------------------- public ---------------------------------- */

export const listPublic = async (query: TempleListQuery) => {
  const rows = await data.listPublic(query.region, query.q);
  return { total: rows.length, temples: rows.map(toPublicTemple) };
};

export const getPublicBySlug = async (slug: string) => {
  const rows = await data.findPublicBySlug(slug);
  if (!rows[0]) throw notFound("Temple not found.");
  return { temple: toPublicTemple(rows[0]) };
};

/* ------------------------------ org temples ------------------------------- */

export const listManaged = async (auth: AuthContext) => {
  if (auth.isSuperAdmin) {
    const rows = await data.listManaged(null, null, true);
    return { temples: rows.map(toManagedTemple) };
  }
  // Manager sees only their own temples; org admins see the whole org.
  const templeIds = auth.templeIdsOf("temple_manager");
  const orgIds = adminOrgIds(auth);
  const rows = await data.listManaged(orgIds.length ? orgIds : null, templeIds.length ? templeIds : null);
  return { temples: rows.map(toManagedTemple) };
};

export const createTemple = async (
  auth: AuthContext,
  input: TempleProfileInput,
  orgId: string | undefined,
  req: Parameters<typeof recordAudit>[1],
) => {
  if (!auth.isSuperAdmin && !orgId) {
    orgId = adminOrgIds(auth)[0];
  }
  if (!orgId) throw forbidden("Organization is required.");
  if (!auth.isSuperAdmin && !auth.hasOrgRole(orgId, ["org_admin"])) {
    throw forbidden("You cannot create temples for this organization.");
  }
  const temple = await data.withTransaction(async (client) => {
    const inserted = await data.insertTemple(client, {
      orgId,
      slug: input.slug,
      name: input.name,
      city: input.city,
      state: input.state,
      region: input.region,
      deity: input.deity,
      // schema NOT NULL; a neutral placeholder keeps onboarding unblocked
      image: input.image ?? "assets/temple-placeholder.svg",
      description: input.description,
      detail: input.detail ?? null,
    });
    await recordAudit(client, req, {
      action: "temple.create",
      entityType: "temple",
      entityId: inserted[0].id,
      orgId,
      changes: { after: { name: input.name, slug: input.slug, status: "draft" } },
    });
    return inserted[0];
  });
  return { temple: toManagedTemple(temple) };
};

export const updateTemple = async (
  auth: AuthContext,
  templeId: string,
  input: Partial<TempleProfileInput>,
  req: Parameters<typeof recordAudit>[1],
) => {
  const rows = await data.findManagedById(templeId);
  const temple = rows[0];
  if (!temple) throw notFound("Temple not found.");
  assertCanRead(auth, temple);
  assertCanWrite(auth, temple);
  const map: Record<string, string | null> = {};
  if (input.name !== undefined) map.name = input.name;
  if (input.slug !== undefined) map.slug = input.slug;
  if (input.city !== undefined) map.city = input.city;
  if (input.state !== undefined) map.state = input.state;
  if (input.region !== undefined) map.region = input.region;
  if (input.deity !== undefined) map.deity = input.deity;
  if (input.image !== undefined) map.image = input.image ?? temple.image;
  if (input.description !== undefined) map.description = input.description;
  if (input.detail !== undefined) map.detail = input.detail ?? null;
  const updated = await data.withTransaction(async (client) => {
    const result = await data.updateTempleProfile(templeId, map);
    await recordAudit(client, req, {
      action: "temple.update",
      entityType: "temple",
      entityId: templeId,
      orgId: temple.org_id,
      templeId,
      changes: { before: { status: temple.status }, after: map },
    });
    return result[0];
  });
  return { temple: toManagedTemple(updated) };
};

/* ------------------------- go-live readiness ------------------------------ */

export interface GoLiveStep {
  key: string;
  label: string;
  done: boolean;
}

export async function goLiveReadiness(temple: TempleRow): Promise<{ steps: GoLiveStep[]; canGoLive: boolean }> {
  const [pujari, instrument] = await Promise.all([
    data.countActivePujaris(temple.id),
    data.hasVerifiedInstrument(temple.id),
  ]);
  const steps: GoLiveStep[] = [
    {
      key: "profile_complete",
      label: "Temple profile completed",
      done: Boolean(temple.detail && temple.image && temple.description),
    },
    { key: "kyc_approved", label: "KYC approved", done: temple.kyc_status === "approved" },
    { key: "pujari_assigned", label: "Pujari assigned", done: Number(pujari[0]?.count ?? 0) >= 1 },
    { key: "payment_verified", label: "Payment instrument verified", done: Boolean(instrument[0]?.ok) },
  ];
  return { steps, canGoLive: steps.every((s) => s.done) };
}

export const getManagedDetail = async (auth: AuthContext, templeId: string) => {
  const rows = await data.findManagedById(templeId);
  const temple = rows[0];
  if (!temple) throw notFound("Temple not found.");
  assertCanRead(auth, temple);
  const [kycDocuments, paymentAccounts, staff, goLive] = await Promise.all([
    data.listKycDocuments(templeId),
    data.listPaymentAccounts(templeId),
    data.listTempleStaff(templeId),
    goLiveReadiness(temple),
  ]);
  return {
    temple: toManagedTemple(temple),
    kycDocuments: kycDocuments.map((d) => ({
      id: d.id,
      docType: d.doc_type,
      docNumber: d.doc_number,
      fileUrl: d.file_url,
      status: d.status,
      remarks: d.remarks,
      createdAt: d.created_at,
    })),
    paymentAccounts: paymentAccounts.map(toAccount),
    staff: staff.map((s) => ({
      id: s.id,
      userId: s.user_id,
      fullName: s.full_name,
      phone: s.phone,
      email: s.email,
      staffRole: s.staff_role,
      designation: s.designation,
      specialization: s.specialization,
      experienceYears: s.experience_years,
      status: s.status,
      isPrimary: s.is_primary,
    })),
    goLive,
  };
};

export const submitKyc = async (
  auth: AuthContext,
  templeId: string,
  documents: KycDocumentInput[],
  req: Parameters<typeof recordAudit>[1],
) => {
  const rows = await data.findManagedById(templeId);
  const temple = rows[0];
  if (!temple) throw notFound("Temple not found.");
  assertCanRead(auth, temple);
  assertCanWrite(auth, temple);
  const updated = await data.withTransaction(async (client) => {
    await data.insertKycDocuments(client, templeId, temple.org_id, documents);
    const result = await data.markKycPending(client, templeId);
    await recordAudit(client, req, {
      action: "temple.kyc.submit",
      entityType: "temple",
      entityId: templeId,
      orgId: temple.org_id,
      templeId,
      changes: { after: { documents: documents.length, kycStatus: "pending", status: "kyc_pending" } },
    });
    return result[0];
  });
  return { temple: toManagedTemple(updated) };
};

/* --------------------------- payment accounts ----------------------------- */

function toAccount(row: data.PaymentAccountRow): Record<string, unknown> {
  return {
    id: row.id,
    templeId: row.temple_id,
    orgId: row.org_id,
    method: row.method,
    provider: row.provider,
    upiVpa: row.upi_vpa,
    qrImageUrl: row.qr_image_url,
    accountHolder: row.account_holder,
    accountNumberMasked: row.account_number_masked,
    ifscMasked: row.ifsc_masked,
    isVerified: row.is_verified,
    verifiedAt: row.verified_at,
    isActive: row.is_active,
    createdAt: row.created_at,
  };
}

async function assertAccountScope(auth: AuthContext, templeId: string): Promise<TempleRow> {
  const rows = await data.findManagedById(templeId);
  const temple = rows[0];
  if (!temple) throw notFound("Temple not found.");
  assertCanRead(auth, temple);
  return temple;
}

export const listPaymentAccounts = async (auth: AuthContext, templeId?: string) => {
  if (!templeId) {
    // No temple chosen: org admins see every account of their org(s).
    if (auth.isSuperAdmin) {
      const all = await data.listManaged(null, null, true);
      const accounts = await Promise.all(all.map((t) => data.listPaymentAccounts(t.id)));
      return { accounts: accounts.flat().map(toAccount) };
    }
    const orgIds = adminOrgIds(auth);
    const temples = await data.listManaged(orgIds.length ? orgIds : null, auth.templeIdsOf("temple_manager"));
    const accounts = await Promise.all(temples.map((t) => data.listPaymentAccounts(t.id)));
    return { accounts: accounts.flat().map(toAccount) };
  }
  const temple = await assertAccountScope(auth, templeId);
  return { accounts: (await data.listPaymentAccounts(temple.id)).map(toAccount) };
};

export const createPaymentAccount = async (
  auth: AuthContext,
  input: PaymentAccountInput,
  req: Parameters<typeof recordAudit>[1],
) => {
  const temple = await assertAccountScope(auth, input.templeId);
  assertCanWrite(auth, temple);
  const account = await data.withTransaction(async (client) => {
    const inserted = await data.insertPaymentAccount(client, {
      templeId: temple.id,
      orgId: temple.org_id,
      method: input.method,
      provider: input.provider ?? "none",
      upiVpa: input.upiVpa ?? null,
      qrImageUrl: input.qrImageUrl ?? null,
      accountHolder: input.accountHolder ?? null,
      accountNumberMasked: input.accountNumberMasked ?? null,
      ifscMasked: input.ifscMasked ?? null,
    });
    await recordAudit(client, req, {
      action: "payment_account.create",
      entityType: "payment_account",
      entityId: inserted[0].id,
      orgId: temple.org_id,
      templeId: temple.id,
      changes: { after: { method: input.method, provider: input.provider ?? "none" } },
    });
    return inserted[0];
  });
  return { account: toAccount(account) };
};
