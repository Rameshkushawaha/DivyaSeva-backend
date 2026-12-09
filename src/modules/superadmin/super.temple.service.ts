import type { Request } from "express";
import type { AuthContext, Row } from "../../types";
import { conflict, notFound } from "../../utils";
import { recordAudit } from "../../middleware/audit";
import * as data from "./super.data";
import { goLiveReadiness } from "../temples/temple.service";
import type { TempleRow } from "../temples/temple.data";
import type { KycReviewInput, VerifyInput } from "./super.validation";

/**
 * Super admin temple onboarding: directory, KYC review, payment-account
 * verification and the ready -> live promotion, plus the audit/login
 * log listings. Every write rides a transaction with its audit row.
 */

function serializeTemple(row: Row): Record<string, unknown> {
  return {
    id: row.id,
    orgId: row.org_id,
    orgName: row.org_name ?? null,
    slug: row.slug,
    name: row.name,
    city: row.city,
    state: row.state,
    region: row.region,
    deity: row.deity,
    status: row.status,
    onboardingStep: row.onboarding_step,
    kycStatus: row.kyc_status,
    goLiveAt: row.go_live_at,
    isActive: row.is_active,
    createdAt: row.created_at,
  };
}

/* -------------------------------- temples --------------------------------- */

export const listTemples = async (status: string | null, orgId: string | null) => ({
  temples: (await data.listTemples(status, orgId)).map(serializeTemple),
});

/**
 * Detail payload shared with the frontend OrgTempleDetail model:
 * camelCase rows + the go-live readiness checklist. The org side builds
 * the same shape in modules/temples (getManagedDetail) — keep both in
 * sync when a field is added.
 */
function serializeKyc(row: Row): Record<string, unknown> {
  return {
    id: row.id,
    templeId: row.temple_id,
    docType: row.doc_type,
    docNumber: row.doc_number,
    fileUrl: row.file_url,
    status: row.status,
    remarks: row.remarks,
    reviewedBy: row.reviewed_by,
    reviewedAt: row.reviewed_at,
    createdAt: row.created_at,
  };
}

function serializeAccount(row: Row): Record<string, unknown> {
  return {
    id: row.id,
    templeId: row.temple_id,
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

function serializeStaffRow(row: Row, templeName: string): Record<string, unknown> {
  return {
    userId: row.user_id,
    fullName: row.full_name,
    phone: row.phone,
    email: row.email,
    role: row.staff_role,
    templeId: row.temple_id,
    templeName,
    staffRole: row.staff_role,
    designation: row.designation,
    specialization: row.specialization,
    experienceYears: row.experience_years,
    isPrimary: row.is_primary,
    isActive: row.status === "active",
    status: row.status,
  };
}

export async function getTemple(id: string) {
  const rows = await data.findTemple(id);
  const temple = rows[0];
  if (!temple) throw notFound("Temple not found.");
  const [kycDocuments, paymentAccounts, staff, goLive] = await Promise.all([
    data.listTempleKyc(id),
    data.listTempleAccounts(id),
    data.listTempleStaffRows(id),
    // findTemple uses SELECT t.* so the row carries every TempleRow column.
    goLiveReadiness(temple as unknown as TempleRow),
  ]);
  return {
    temple: serializeTemple(temple),
    kycDocuments: kycDocuments.map(serializeKyc),
    paymentAccounts: paymentAccounts.map(serializeAccount),
    staff: staff.map((s) => serializeStaffRow(s, String(temple.name))),
    goLive,
  };
}

export async function reviewKyc(documentId: string, input: KycReviewInput, auth: AuthContext, req: Request | null) {
  const result = await data.withTransaction(async (client) => {
    const docs = await data.findKycDocument(client, documentId);
    const doc = docs[0];
    if (!doc) throw notFound("KYC document not found.");
    const updated = (
      await data.reviewKycDocument(client, documentId, {
        status: input.approve ? "approved" : "rejected",
        reviewedBy: auth.user.id,
        remarks: input.remarks ?? null,
      })
    )[0];

    let temple: Row | undefined;
    if (doc.temple_id) {
      const templeId = String(doc.temple_id);
      if (input.approve) {
        // All temple docs approved -> KYC cleared, ready for payment setup.
        const counts = (await data.allDocsApproved(client, templeId))[0];
        temple =
          Number(counts?.total) > 0 && Number(counts?.total) === Number(counts?.approved)
            ? (await data.promoteTempleKyc(client, templeId))[0]
            : (await data.findTemple(templeId))[0];
      } else {
        temple = (await data.rejectTempleKyc(client, templeId))[0];
      }
      await recordAudit(client, req, {
        action: "temple.kyc.review",
        entityType: "kyc_document",
        entityId: documentId,
        orgId: String(doc.org_id),
        templeId,
        changes: { after: { approve: input.approve, remarks: input.remarks ?? null } },
      });
    }
    return { document: updated, temple };
  });
  return {
    document: result.document,
    temple: result.temple ? serializeTemple(result.temple) : null,
  };
}

export async function verifyPaymentAccount(accountId: string, input: VerifyInput, auth: AuthContext, req: Request | null) {
  const result = await data.withTransaction(async (client) => {
    const accounts = await data.findPaymentAccount(client, accountId);
    const account = accounts[0];
    if (!account) throw notFound("Payment account not found.");
    const updated = (await data.verifyPaymentAccount(client, accountId, input.approve, auth.user.id))[0];
    let temple: Row | undefined;
    if (account.temple_id && input.approve) {
      // A verified instrument moves a payment_pending temple to ready.
      const instrument = (await data.hasVerifiedInstrument(client, String(account.temple_id)))[0];
      if (instrument?.ok) {
        temple = (await data.promoteTempleReady(client, String(account.temple_id)))[0];
      }
    }
    await recordAudit(client, req, {
      action: "payment_account.verify",
      entityType: "payment_account",
      entityId: accountId,
      orgId: String(account.org_id),
      templeId: account.temple_id ? String(account.temple_id) : null,
      changes: { after: { approve: input.approve } },
    });
    return { account: updated, temple };
  });
  return {
    account: result.account,
    temple: result.temple ? serializeTemple(result.temple) : null,
  };
}

export async function goLive(id: string, req: Request | null) {
  const rows = await data.findTemple(id);
  const temple = rows[0];
  if (!temple) throw notFound("Temple not found.");
  if (temple.status !== "ready") {
    throw conflict("Temple must be 'ready' before going live.");
  }
  const updated = await data.withTransaction(async (client) => {
    const row = (await data.markTempleLive(client, id))[0];
    await recordAudit(client, req, {
      action: "temple.go_live",
      entityType: "temple",
      entityId: id,
      orgId: String(temple.org_id),
      templeId: id,
      changes: { after: { status: "live" } },
    });
    return row;
  });
  return { temple: serializeTemple(updated) };
}

export async function setTempleStatus(id: string, status: string, req: Request | null) {
  const rows = await data.findTemple(id);
  const temple = rows[0];
  if (!temple) throw notFound("Temple not found.");
  const updated = await data.withTransaction(async (client) => {
    const row = (await data.updateTemple(client, id, { status }))[0];
    await recordAudit(client, req, {
      action: "temple.status",
      entityType: "temple",
      entityId: id,
      orgId: String(temple.org_id),
      templeId: id,
      changes: { before: { status: temple.status }, after: { status } },
    });
    return row;
  });
  return { temple: serializeTemple(updated) };
}

/* ---------------------------------- logs ---------------------------------- */

export const auditLogs = async (filters: { orgId: string | null; action: string | null; limit: number; offset: number }) => ({
  logs: await data.listAuditLogs(filters),
});

export const loginLogs = async (filters: { phone: string | null; limit: number; offset: number }) => ({
  logs: await data.listLoginLogs(filters),
});
