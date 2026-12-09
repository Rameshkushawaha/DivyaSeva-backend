import type { Request, Response } from "express";
import { asyncRoute } from "../../utils";
import * as service from "./content.service";
import {
  FAQ_SCOPES,
  REVIEW_SCOPES,
  scopeParam,
  validateContact,
  validateListQuery,
  validatePanchangQuery,
  validateSlugParam,
} from "./content.validation";

/** Controller for /api platform content endpoints (public, read-mostly). */

export const listArticles = asyncRoute(async (req: Request, res: Response) => {
  res.json(await service.listArticles(validateListQuery(req.query as Record<string, unknown>)));
});

export const getArticle = asyncRoute(async (req: Request, res: Response) => {
  res.json(await service.getArticle(validateSlugParam(req.params.slug)));
});

export const rashifal = asyncRoute(async (_req: Request, res: Response) => {
  res.json(await service.rashifal());
});

export const faqs = asyncRoute(async (req: Request, res: Response) => {
  const scope = scopeParam(req.query.scope, FAQ_SCOPES, "Unknown FAQ scope.");
  res.json(await service.faqs(scope));
});

export const reviews = asyncRoute(async (req: Request, res: Response) => {
  const scope = scopeParam(req.query.scope, REVIEW_SCOPES, "Unknown review scope.");
  res.json(await service.reviews(scope));
});

export const panchang = asyncRoute(async (req: Request, res: Response) => {
  res.json(await service.panchang(validatePanchangQuery(req.query as Record<string, unknown>)));
});

export const contact = asyncRoute(async (req: Request, res: Response) => {
  const input = validateContact((req.body || {}) as Record<string, unknown>);
  res.status(201).json(await service.submitContact(input));
});
