import { badRequest, isNonEmpty, isPositiveInt, isSlug } from "../../utils";
import { optionalText } from "./org.validation";

/** Org admin catalog payloads: pujas, campaigns (chadhava), causes. */

const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

const requireTempleId = (v: unknown): string => {
  if (typeof v !== "string" || !UUID.test(v)) throw badRequest("templeId is required.");
  return v;
};

/* --------------------------------- puja ----------------------------------- */

export interface PujaInput {
  templeId: string;
  slug: string;
  name: string;
  category: string;
  deity: string;
  price: number;
  duration: string;
  image: string;
  templeName: string;
  description: string;
  fullDescription?: string;
  isPopular?: boolean;
}

const PUJA_CATEGORIES = ["Wellbeing", "Prosperity", "Protection", "Beginnings"] as const;

export function validatePujaCreate(body: Record<string, unknown>): PujaInput {
  const b = body;
  requireTempleId(b.templeId);
  if (!isSlug(b.slug, 120)) throw badRequest("Slug must be lowercase-with-dashes.");
  if (!isNonEmpty(b.name, 200)) throw badRequest("Name is required.");
  if (!b.category || !PUJA_CATEGORIES.includes(b.category as (typeof PUJA_CATEGORIES)[number])) {
    throw badRequest("Category must be Wellbeing, Prosperity, Protection or Beginnings.");
  }
  if (!isNonEmpty(b.deity, 120)) throw badRequest("Deity is required.");
  if (!isPositiveInt(Number(b.price), 10000000)) throw badRequest("Price must be a positive whole number.");
  if (!isNonEmpty(b.duration, 20)) throw badRequest("Duration is required.");
  if (!isNonEmpty(b.image, 200)) throw badRequest("Image path is required.");
  if (!isNonEmpty(b.templeName, 200)) throw badRequest("Temple display name is required.");
  if (!isNonEmpty(b.description, 4000)) throw badRequest("Description is required.");
  return {
    templeId: b.templeId as string,
    slug: b.slug as string,
    name: (b.name as string).trim(),
    category: b.category as string,
    deity: (b.deity as string).trim(),
    price: Number(b.price),
    duration: (b.duration as string).trim(),
    image: (b.image as string).trim(),
    templeName: (b.templeName as string).trim(),
    description: (b.description as string).trim(),
    fullDescription: optionalText(b.fullDescription, 8000),
    isPopular: b.isPopular === true,
  };
}

export type PujaUpdate = Partial<PujaInput> & { isActive?: boolean };

export function validatePujaUpdate(body: Record<string, unknown>): PujaUpdate {
  const out: PujaUpdate = {};
  if (body.templeId !== undefined) out.templeId = requireTempleId(body.templeId);
  if (body.slug !== undefined) {
    if (!isSlug(body.slug, 120)) throw badRequest("Slug must be lowercase-with-dashes.");
    out.slug = body.slug;
  }
  if (body.name !== undefined) out.name = optionalText(body.name, 200);
  if (body.category !== undefined) out.category = optionalText(body.category, 30);
  if (body.deity !== undefined) out.deity = optionalText(body.deity, 120);
  if (body.price !== undefined) {
    if (!isPositiveInt(Number(body.price), 10000000)) throw badRequest("Price must be a positive whole number.");
    out.price = Number(body.price);
  }
  if (body.duration !== undefined) out.duration = optionalText(body.duration, 20);
  if (body.image !== undefined) out.image = optionalText(body.image, 200);
  if (body.templeName !== undefined) out.templeName = optionalText(body.templeName, 200);
  if (body.description !== undefined) out.description = optionalText(body.description, 4000);
  if (body.fullDescription !== undefined) out.fullDescription = optionalText(body.fullDescription, 8000);
  if (body.isPopular !== undefined) out.isPopular = body.isPopular === true;
  if (body.isActive !== undefined) out.isActive = body.isActive === true;
  return out;
}

/* ------------------------------- campaign --------------------------------- */

const CAMPAIGN_CATEGORIES = ["ritual", "seva", "festival"] as const;

export interface CampaignInput {
  templeId: string;
  slug: string;
  name: string;
  label: string;
  eventDate?: string;
  eventDateLabel?: string;
  deity?: string;
  temple?: string;
  type?: string;
  occasion?: string;
  location?: string;
  amount: number;
  image: string;
  altText?: string;
  categories?: string[];
  description: string;
}

export function validateCampaignCreate(body: Record<string, unknown>): CampaignInput {
  const b = body;
  requireTempleId(b.templeId);
  if (!isSlug(b.slug, 120)) throw badRequest("Slug must be lowercase-with-dashes.");
  if (!isNonEmpty(b.name, 200)) throw badRequest("Name is required.");
  if (!isNonEmpty(b.label, 80)) throw badRequest("Label is required.");
  if (!isPositiveInt(Number(b.amount), 100000000)) throw badRequest("Amount must be a positive whole number.");
  if (!isNonEmpty(b.image, 200)) throw badRequest("Image path is required.");
  if (!isNonEmpty(b.description, 2000)) throw badRequest("Description is required.");
  let categories: string[] = [];
  if (b.categories !== undefined && b.categories !== null) {
    if (!Array.isArray(b.categories)) throw badRequest("categories must be a list.");
    categories = (b.categories as unknown[]).map(String);
    if (categories.some((c) => !CAMPAIGN_CATEGORIES.includes(c as (typeof CAMPAIGN_CATEGORIES)[number]))) {
      throw badRequest("categories may only contain ritual, seva or festival.");
    }
  }
  return {
    templeId: b.templeId as string,
    slug: b.slug as string,
    name: (b.name as string).trim(),
    label: (b.label as string).trim(),
    eventDate: optionalText(b.eventDate, 12),
    eventDateLabel: optionalText(b.eventDateLabel, 120),
    deity: optionalText(b.deity, 120),
    temple: optionalText(b.temple, 200),
    type: optionalText(b.type, 120),
    occasion: optionalText(b.occasion, 120),
    location: optionalText(b.location, 160),
    amount: Number(b.amount),
    image: (b.image as string).trim(),
    altText: optionalText(b.altText, 200),
    categories,
    description: (b.description as string).trim(),
  };
}

export type CampaignUpdate = Partial<Omit<CampaignInput, "templeId" | "categories">> & {
  templeId?: string;
  categories?: string[];
  isActive?: boolean;
};

export function validateCampaignUpdate(body: Record<string, unknown>): CampaignUpdate {
  const out: CampaignUpdate = {};
  if (body.templeId !== undefined) out.templeId = requireTempleId(body.templeId);
  if (body.slug !== undefined) {
    if (!isSlug(body.slug, 120)) throw badRequest("Slug must be lowercase-with-dashes.");
    out.slug = body.slug;
  }
  if (body.name !== undefined) out.name = optionalText(body.name, 200);
  if (body.label !== undefined) out.label = optionalText(body.label, 80);
  if (body.eventDate !== undefined) out.eventDate = optionalText(body.eventDate, 12);
  if (body.eventDateLabel !== undefined) out.eventDateLabel = optionalText(body.eventDateLabel, 120);
  if (body.deity !== undefined) out.deity = optionalText(body.deity, 120);
  if (body.temple !== undefined) out.temple = optionalText(body.temple, 200);
  if (body.type !== undefined) out.type = optionalText(body.type, 120);
  if (body.occasion !== undefined) out.occasion = optionalText(body.occasion, 120);
  if (body.location !== undefined) out.location = optionalText(body.location, 160);
  if (body.amount !== undefined) {
    if (!isPositiveInt(Number(body.amount), 100000000)) throw badRequest("Amount must be a positive whole number.");
    out.amount = Number(body.amount);
  }
  if (body.image !== undefined) out.image = optionalText(body.image, 200);
  if (body.altText !== undefined) out.altText = optionalText(body.altText, 200);
  if (body.categories !== undefined) {
    if (!Array.isArray(body.categories)) throw badRequest("categories must be a list.");
    const categories = (body.categories as unknown[]).map(String);
    if (categories.some((c) => !CAMPAIGN_CATEGORIES.includes(c as (typeof CAMPAIGN_CATEGORIES)[number]))) {
      throw badRequest("categories may only contain ritual, seva or festival.");
    }
    out.categories = categories;
  }
  if (body.description !== undefined) out.description = optionalText(body.description, 2000);
  if (body.isActive !== undefined) out.isActive = body.isActive === true;
  return out;
}

/* --------------------------------- cause ---------------------------------- */

export interface CauseInput {
  templeId: string;
  slug: string;
  name: string;
  category: string;
  intention: string;
  suggestedAmount: number;
  image: string;
  altText?: string;
  description: string;
  detail?: string;
}

export function validateCauseCreate(body: Record<string, unknown>): CauseInput {
  const b = body;
  requireTempleId(b.templeId);
  if (!isSlug(b.slug, 120)) throw badRequest("Slug must be lowercase-with-dashes.");
  if (!isNonEmpty(b.name, 160)) throw badRequest("Name is required.");
  if (!isNonEmpty(b.category, 40)) throw badRequest("Category is required.");
  if (!isNonEmpty(b.intention, 160)) throw badRequest("Intention is required.");
  if (!isPositiveInt(Number(b.suggestedAmount), 100000000)) {
    throw badRequest("Suggested amount must be a positive whole number.");
  }
  if (!isNonEmpty(b.image, 200)) throw badRequest("Image path is required.");
  if (!isNonEmpty(b.description, 2000)) throw badRequest("Description is required.");
  return {
    templeId: b.templeId as string,
    slug: b.slug as string,
    name: (b.name as string).trim(),
    category: (b.category as string).trim(),
    intention: (b.intention as string).trim(),
    suggestedAmount: Number(b.suggestedAmount),
    image: (b.image as string).trim(),
    altText: optionalText(b.altText, 200),
    description: (b.description as string).trim(),
    detail: optionalText(b.detail, 4000),
  };
}

export type CauseUpdate = Partial<Omit<CauseInput, "templeId">> & {
  templeId?: string;
  isActive?: boolean;
};

export function validateCauseUpdate(body: Record<string, unknown>): CauseUpdate {
  const out: CauseUpdate = {};
  if (body.templeId !== undefined) out.templeId = requireTempleId(body.templeId);
  if (body.slug !== undefined) {
    if (!isSlug(body.slug, 120)) throw badRequest("Slug must be lowercase-with-dashes.");
    out.slug = body.slug;
  }
  if (body.name !== undefined) out.name = optionalText(body.name, 160);
  if (body.category !== undefined) out.category = optionalText(body.category, 40);
  if (body.intention !== undefined) out.intention = optionalText(body.intention, 160);
  if (body.suggestedAmount !== undefined) {
    if (!isPositiveInt(Number(body.suggestedAmount), 100000000)) {
      throw badRequest("Suggested amount must be a positive whole number.");
    }
    out.suggestedAmount = Number(body.suggestedAmount);
  }
  if (body.image !== undefined) out.image = optionalText(body.image, 200);
  if (body.altText !== undefined) out.altText = optionalText(body.altText, 200);
  if (body.description !== undefined) out.description = optionalText(body.description, 2000);
  if (body.detail !== undefined) out.detail = optionalText(body.detail, 4000);
  if (body.isActive !== undefined) out.isActive = body.isActive === true;
  return out;
}
