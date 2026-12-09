import type { Request } from "express";
import type { Row } from "../../types";
import type { AuthContext } from "../../types";
import { forbidden, notFound } from "../../utils";
import { recordAudit } from "../../middleware/audit";
import * as data from "./org.catalog.data";
import * as orgData from "./org.data";
import { orgScope } from "./org.service";
import type { OrgScope } from "./org.data";
import type { CampaignInput, CauseInput, PujaInput } from "./org.catalog.validation";

/**
 * Org admin catalog mutations (pujas / campaigns / causes). Every write
 * verifies the caller governs the row's org (org_admin) or temple
 * (temple_manager), then audits inside the same transaction.
 */

function canWriteTemple(auth: AuthContext, temple: { org_id: string; id: string }): boolean {
  if (auth.isSuperAdmin) return true;
  return (
    auth.hasOrgRole(temple.org_id, ["org_admin"]) ||
    auth.hasTempleRole(temple.id, ["temple_manager"])
  );
}

function serializeRow(row: Row): Record<string, unknown> {
  const out: Record<string, unknown> = {};
  for (const [key, value] of Object.entries(row)) {
    const camel = key.replace(/_([a-z0-9])/g, (_m, c: string) => c.toUpperCase());
    out[camel] = value;
  }
  return out;
}

/* Multi-word payload keys arrive camelCase from the validation layer but
 * the SQL whitelist below speaks snake_case columns; templeId is dropped
 * because rows never move between temples through PUT. */
const CAMEL_TO_SNAKE: Record<string, string> = {
  templeName: "temple_name",
  fullDescription: "full_description",
  isPopular: "is_popular",
  isActive: "is_active",
  eventDate: "event_date",
  eventDateLabel: "event_date_label",
  altText: "alt_text",
  suggestedAmount: "suggested_amount",
};

function toColumns(fields: Record<string, unknown>): Record<string, unknown> {
  const out: Record<string, unknown> = {};
  for (const [key, value] of Object.entries(fields)) {
    if (key === "templeId" || value === undefined) continue;
    out[CAMEL_TO_SNAKE[key] ?? key] = value;
  }
  return out;
}

async function assertWriteScope(
  auth: AuthContext,
  scope: OrgScope,
  templeId: string | undefined,
): Promise<{ id: string; org_id: string; name: string }> {
  if (!templeId) throw forbidden("templeId is required.");
  const temples = await orgData.findTempleInScope(templeId, scope);
  const temple = temples[0];
  if (!temple || !canWriteTemple(auth, temple)) {
    throw forbidden("You cannot manage catalog items for this temple.");
  }
  return temple;
}

/* --------------------------------- pujas ---------------------------------- */

export const listPujas = async (auth: AuthContext) => {
  const rows = await data.listPujas(orgScope(auth));
  return { pujas: rows.map(serializeRow) };
};

export async function createPuja(auth: AuthContext, input: PujaInput, req: Request | null) {
  const scope = orgScope(auth);
  const temple = await assertWriteScope(auth, scope, input.templeId);
  const created = await data.withTransaction(async (client) => {
    const row = (
      await data.insertPuja(client, {
        templeId: temple.id,
        orgId: temple.org_id,
        slug: input.slug,
        name: input.name,
        category: input.category,
        deity: input.deity,
        price: input.price,
        duration: input.duration,
        image: input.image,
        templeName: input.templeName,
        description: input.description,
        fullDescription: input.fullDescription ?? null,
        isPopular: input.isPopular ?? false,
      })
    )[0];
    await recordAudit(client, req, {
      action: "puja.create",
      entityType: "puja",
      entityId: String(row.id),
      orgId: temple.org_id,
      templeId: temple.id,
      changes: { after: { name: input.name, slug: input.slug, price: input.price } },
    });
    return row;
  });
  return { puja: serializeRow(created) };
}

export async function updatePuja(auth: AuthContext, id: string, fields: Record<string, unknown>, req: Request | null) {
  const scope = orgScope(auth);
  const existing = await data.findPuja(id, scope);
  const puja = existing[0];
  if (!puja) throw notFound("Puja not found.");
  if (!canWriteTemple(auth, { org_id: String(puja.org_id), id: String(puja.temple_id) })) {
    throw forbidden("You cannot modify this puja.");
  }
  const updated = await data.withTransaction(async (client) => {
    const row = (await data.updatePuja(client, id, toColumns(fields)))[0];
    await recordAudit(client, req, {
      action: "puja.update",
      entityType: "puja",
      entityId: id,
      orgId: String(puja.org_id),
      templeId: String(puja.temple_id),
      changes: { before: { isActive: puja.is_active }, after: fields },
    });
    return row;
  });
  return { puja: serializeRow(updated) };
}

export async function deletePuja(auth: AuthContext, id: string, req: Request | null) {
  const scope = orgScope(auth);
  const existing = await data.findPuja(id, scope);
  const puja = existing[0];
  if (!puja) throw notFound("Puja not found.");
  if (!canWriteTemple(auth, { org_id: String(puja.org_id), id: String(puja.temple_id) })) {
    throw forbidden("You cannot modify this puja.");
  }
  await data.withTransaction(async (client) => {
    // Soft delete keeps past bookings' references meaningful.
    await data.deactivatePuja(client, id);
    await recordAudit(client, req, {
      action: "puja.delete",
      entityType: "puja",
      entityId: id,
      orgId: String(puja.org_id),
      templeId: String(puja.temple_id),
      changes: { after: { isActive: false } },
    });
  });
  return { message: "Puja deactivated." };
}

/* ------------------------------- campaigns -------------------------------- */

export const listCampaigns = async (auth: AuthContext) => {
  const rows = await data.listCampaigns(orgScope(auth));
  return { campaigns: rows.map(serializeRow) };
};

export async function createCampaign(auth: AuthContext, input: CampaignInput, req: Request | null) {
  const scope = orgScope(auth);
  const temple = await assertWriteScope(auth, scope, input.templeId);
  const created = await data.withTransaction(async (client) => {
    const row = (
      await data.insertCampaign(client, {
        templeId: temple.id,
        orgId: temple.org_id,
        slug: input.slug,
        name: input.name,
        label: input.label,
        eventDate: input.eventDate ?? null,
        eventDateLabel: input.eventDateLabel ?? null,
        deity: input.deity ?? null,
        temple: input.temple ?? temple.name,
        type: input.type ?? null,
        occasion: input.occasion ?? null,
        location: input.location ?? null,
        amount: input.amount,
        image: input.image,
        altText: input.altText ?? null,
        categories: input.categories ?? [],
        description: input.description,
      })
    )[0];
    await recordAudit(client, req, {
      action: "campaign.create",
      entityType: "chadhava_campaign",
      entityId: String(row.id),
      orgId: temple.org_id,
      templeId: temple.id,
      changes: { after: { name: input.name, slug: input.slug, amount: input.amount } },
    });
    return row;
  });
  return { campaign: serializeRow(created) };
}

async function loadCampaignForWrite(auth: AuthContext, id: string) {
  const scope = orgScope(auth);
  const existing = await data.findCampaign(id, scope);
  const campaign = existing[0];
  if (!campaign) throw notFound("Campaign not found.");
  if (!canWriteTemple(auth, { org_id: String(campaign.org_id), id: String(campaign.temple_id) })) {
    throw forbidden("You cannot modify this campaign.");
  }
  return campaign;
}

export async function updateCampaign(auth: AuthContext, id: string, fields: Record<string, unknown>, req: Request | null) {
  const campaign = await loadCampaignForWrite(auth, id);
  const updated = await data.withTransaction(async (client) => {
    const row = (await data.updateCampaign(client, id, toColumns(fields)))[0];
    await recordAudit(client, req, {
      action: "campaign.update",
      entityType: "chadhava_campaign",
      entityId: id,
      orgId: String(campaign.org_id),
      templeId: String(campaign.temple_id),
      changes: { after: fields },
    });
    return row;
  });
  return { campaign: serializeRow(updated) };
}

export async function deleteCampaign(auth: AuthContext, id: string, req: Request | null) {
  const campaign = await loadCampaignForWrite(auth, id);
  await data.withTransaction(async (client) => {
    await data.deactivateCampaign(client, id);
    await recordAudit(client, req, {
      action: "campaign.delete",
      entityType: "chadhava_campaign",
      entityId: id,
      orgId: String(campaign.org_id),
      templeId: String(campaign.temple_id),
      changes: { after: { isActive: false } },
    });
  });
  return { message: "Campaign deactivated." };
}

/* --------------------------------- causes --------------------------------- */

export const listCauses = async (auth: AuthContext) => {
  const rows = await data.listCauses(orgScope(auth));
  return { causes: rows.map(serializeRow) };
};

export async function createCause(auth: AuthContext, input: CauseInput, req: Request | null) {
  const scope = orgScope(auth);
  const temple = await assertWriteScope(auth, scope, input.templeId);
  const created = await data.withTransaction(async (client) => {
    const row = (
      await data.insertCause(client, {
        templeId: temple.id,
        orgId: temple.org_id,
        slug: input.slug,
        name: input.name,
        category: input.category,
        intention: input.intention,
        suggestedAmount: input.suggestedAmount,
        image: input.image,
        altText: input.altText ?? null,
        description: input.description,
        detail: input.detail ?? null,
      })
    )[0];
    await recordAudit(client, req, {
      action: "cause.create",
      entityType: "donation_cause",
      entityId: String(row.id),
      orgId: temple.org_id,
      templeId: temple.id,
      changes: { after: { name: input.name, slug: input.slug } },
    });
    return row;
  });
  return { cause: serializeRow(created) };
}

async function loadCauseForWrite(auth: AuthContext, id: string) {
  const scope = orgScope(auth);
  const existing = await data.findCause(id, scope);
  const cause = existing[0];
  if (!cause) throw notFound("Donation cause not found.");
  if (!canWriteTemple(auth, { org_id: String(cause.org_id), id: String(cause.temple_id) })) {
    throw forbidden("You cannot modify this donation cause.");
  }
  return cause;
}

export async function updateCause(auth: AuthContext, id: string, fields: Record<string, unknown>, req: Request | null) {
  const cause = await loadCauseForWrite(auth, id);
  const updated = await data.withTransaction(async (client) => {
    const row = (await data.updateCause(client, id, toColumns(fields)))[0];
    await recordAudit(client, req, {
      action: "cause.update",
      entityType: "donation_cause",
      entityId: id,
      orgId: String(cause.org_id),
      templeId: String(cause.temple_id),
      changes: { after: fields },
    });
    return row;
  });
  return { cause: serializeRow(updated) };
}

export async function deleteCause(auth: AuthContext, id: string, req: Request | null) {
  const cause = await loadCauseForWrite(auth, id);
  await data.withTransaction(async (client) => {
    await data.deactivateCause(client, id);
    await recordAudit(client, req, {
      action: "cause.delete",
      entityType: "donation_cause",
      entityId: id,
      orgId: String(cause.org_id),
      templeId: String(cause.temple_id),
      changes: { after: { isActive: false } },
    });
  });
  return { message: "Donation cause deactivated." };
}
