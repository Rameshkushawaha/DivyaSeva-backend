import { badRequest, isNonEmpty } from "../../utils";

/** Public catalog filters — only category + free-text search, everything optional. */

export interface CatalogListQuery {
  category?: string;
  q?: string;
}

const textParam = (v: unknown, max: number): string | undefined =>
  isNonEmpty(v, max) ? (v as string).trim() : undefined;

export function validateListQuery(query: Record<string, unknown>): CatalogListQuery {
  return {
    category: textParam(query.category, 40),
    q: textParam(query.q, 120),
  };
}

/** Slug route params must look like slugs; anything else is a 404-in-waiting. */
export function validateSlugParam(value: unknown): string {
  if (!isNonEmpty(value, 160)) throw badRequest("Invalid identifier.");
  return (value as string).trim();
}
