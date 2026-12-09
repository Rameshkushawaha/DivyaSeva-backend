import { notFound } from "../../utils";
import * as data from "./catalog.data";
import type { CatalogListQuery } from "./catalog.validation";

/**
 * Public catalog business layer: passthrough of data rows (v1 shapes are
 * the frontend contract) plus consistent 404s for detail lookups.
 */

export const listPujas = async (filters: CatalogListQuery) => {
  const rows = await data.listPujas(filters.category, filters.q);
  return { total: rows.length, pujas: rows };
};

export const getPuja = async (slug: string) => {
  const rows = await data.findPujaBySlug(slug);
  if (!rows[0]) throw notFound("Puja not found.");
  return { puja: rows[0] };
};

export const listOfferings = async () => {
  const rows = await data.listOfferings();
  return { total: rows.length, offerings: rows };
};

export const listCampaigns = async (filters: CatalogListQuery) => {
  const rows = await data.listCampaigns(filters.category, filters.q);
  return { total: rows.length, campaigns: rows };
};

export const getCampaign = async (slug: string) => {
  const rows = await data.findCampaignBySlug(slug);
  if (!rows[0]) throw notFound("Chadhava not found.");
  const offerings = await data.campaignOfferings(slug);
  return { campaign: rows[0], offerings };
};

export const listCauses = async () => {
  const rows = await data.listCauses();
  return { total: rows.length, causes: rows };
};

export const getCause = async (slug: string) => {
  const rows = await data.findCauseBySlug(slug);
  if (!rows[0]) throw notFound("Donation seva not found.");
  return { cause: rows[0] };
};

export const listPackages = async () => ({ packages: await data.listPackages() });
export const listTimeSlots = async () => ({ slots: await data.listTimeSlots() });
