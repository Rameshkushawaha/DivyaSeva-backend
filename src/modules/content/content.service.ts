import { notFound } from "../../utils";
import * as data from "./content.data";
import type { ContactInput, ListQuery, PanchangQuery } from "./content.validation";

/**
 * Content business layer — v1 response shapes kept exactly (raw row keys
 * from SQL) so the existing frontend renders unchanged.
 */

const TODAY = (): string => new Date().toISOString().slice(0, 10);

export const listArticles = async (filters: ListQuery) => {
  const rows = await data.listArticles(filters.category, filters.q);
  return { total: rows.length, articles: rows };
};

export const getArticle = async (slug: string) => {
  const rows = await data.findArticleBySlug(slug);
  if (!rows[0]) throw notFound("Article not found.");
  return { article: rows[0] };
};

export const rashifal = async () => {
  const [signs, faqs, reviews] = await Promise.all([
    data.listZodiacSigns(),
    data.listFaqs("rashifal"),
    data.listReviews("rashifal"),
  ]);
  return { signs, faqs, reviews };
};

export const faqs = async (scope: string) => ({ faqs: await data.listFaqs(scope) });
export const reviews = async (scope: string) => ({ reviews: await data.listReviews(scope) });

export const panchang = async (query: PanchangQuery) => {
  const rows = await data.findPanchang(query.city, query.date ?? TODAY());
  return { panchang: rows[0] || null };
};

export const submitContact = async (input: ContactInput) => {
  await data.insertContactMessage(input.name, input.email, input.message);
  return { message: "Your message has been received. Our team will respond soon." };
};
