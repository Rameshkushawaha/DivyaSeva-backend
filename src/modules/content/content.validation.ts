import { badRequest, isEmail, isIsoDate, isNonEmpty } from "../../utils";

/**
 * Content module validation: scoped FAQ/review whitelists (kept from v1),
 * gyan filters and the contact form.
 */

export const FAQ_SCOPES = ["home", "puja", "temples", "chadhava", "donation", "rashifal"] as const;
export const REVIEW_SCOPES = ["temples", "chadhava", "donation", "rashifal", "puja", "platform"] as const;

export type FaqScope = (typeof FAQ_SCOPES)[number];
export type ReviewScope = (typeof REVIEW_SCOPES)[number];

export interface ListQuery {
  category?: string;
  q?: string;
}

const textParam = (v: unknown, max: number): string | undefined =>
  isNonEmpty(v, max) ? (v as string).trim() : undefined;

export const scopeParam = (v: unknown, allowed: readonly string[], message: string): string => {
  const value = typeof v === "string" ? v.trim() : "";
  if (!allowed.includes(value)) throw badRequest(message);
  return value;
};

export function validateListQuery(query: Record<string, unknown>): ListQuery {
  return { category: textParam(query.category, 40), q: textParam(query.q, 120) };
}

export const validateSlugParam = (value: unknown): string => {
  if (!isNonEmpty(value, 160)) throw badRequest("Invalid identifier.");
  return (value as string).trim();
};

export interface PanchangQuery {
  city: string;
  date?: string;
}

export function validatePanchangQuery(query: Record<string, unknown>): PanchangQuery {
  const city = textParam(query.city, 60) ?? "Varanasi";
  const date = textParam(query.date, 10);
  if (date && !isIsoDate(date)) throw badRequest("Choose a valid date.");
  return { city, date };
}

export interface ContactInput {
  name: string;
  email: string;
  message: string;
}

export function validateContact(body: Record<string, unknown>): ContactInput {
  const { name, email, message } = body;
  if (!isNonEmpty(name, 80)) throw badRequest("Name is required.");
  if (!isEmail(email)) throw badRequest("Enter a valid email address.");
  if (!isNonEmpty(message, 1000)) {
    throw badRequest("Message is required (max 1000 characters).");
  }
  return {
    name: (name as string).trim(),
    email: (email as string).trim().toLowerCase(),
    message: (message as string).trim(),
  };
}
