import type { Request, Response } from "express";
import { asyncRoute } from "../../utils";
import * as service from "./catalog.service";
import { validateListQuery, validateSlugParam } from "./catalog.validation";

/**
 * Controller for /api public catalog reads. No SQL, no rules — validate,
 * delegate to the service, serialize as-is.
 */

export const listPujas = asyncRoute(async (req: Request, res: Response) => {
  res.json(await service.listPujas(validateListQuery(req.query as Record<string, unknown>)));
});

export const getPuja = asyncRoute(async (req: Request, res: Response) => {
  res.json(await service.getPuja(validateSlugParam(req.params.slug)));
});

export const listOfferings = asyncRoute(async (_req: Request, res: Response) => {
  res.json(await service.listOfferings());
});

export const listCampaigns = asyncRoute(async (req: Request, res: Response) => {
  res.json(await service.listCampaigns(validateListQuery(req.query as Record<string, unknown>)));
});

export const getCampaign = asyncRoute(async (req: Request, res: Response) => {
  res.json(await service.getCampaign(validateSlugParam(req.params.slug)));
});

export const listCauses = asyncRoute(async (_req: Request, res: Response) => {
  res.json(await service.listCauses());
});

export const getCause = asyncRoute(async (req: Request, res: Response) => {
  res.json(await service.getCause(validateSlugParam(req.params.slug)));
});

export const listPackages = asyncRoute(async (_req: Request, res: Response) => {
  res.json(await service.listPackages());
});

export const listTimeSlots = asyncRoute(async (_req: Request, res: Response) => {
  res.json(await service.listTimeSlots());
});
