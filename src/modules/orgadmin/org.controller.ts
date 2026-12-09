import type { Request, Response } from "express";
import { asyncRoute } from "../../utils";
import * as service from "./org.service";
import * as catalog from "./org.catalog";
import {
  validateStaffCreate,
  validateStaffPatch,
  validateUuidParam,
} from "./org.validation";
import {
  validateCampaignCreate,
  validateCampaignUpdate,
  validateCauseCreate,
  validateCauseUpdate,
  validatePujaCreate,
  validatePujaUpdate,
} from "./org.catalog.validation";

/**
 * Controller for /api/org: overview, staff, and catalog CRUD. All routes
 * require an org/temple staff role (router-level); the service layer
 * scopes every query to the caller's org or temple.
 */

export const overview = asyncRoute(async (req: Request, res: Response) => {
  res.json(await service.overview(req.auth!));
});

/* --------------------------------- staff ---------------------------------- */

export const listStaff = asyncRoute(async (req: Request, res: Response) => {
  res.json(await service.listStaff(req.auth!));
});

export const createStaff = asyncRoute(async (req: Request, res: Response) => {
  const input = validateStaffCreate((req.body || {}) as Record<string, unknown>);
  res.status(201).json(await service.createStaff(req.auth!, input, req));
});

export const patchStaff = asyncRoute(async (req: Request, res: Response) => {
  const userId = validateUuidParam(req.params.userId, "user id");
  const input = validateStaffPatch((req.body || {}) as Record<string, unknown>);
  res.json(await service.patchStaff(req.auth!, userId, input, req));
});

/* --------------------------------- pujas ---------------------------------- */

export const listPujas = asyncRoute(async (req: Request, res: Response) => {
  res.json(await catalog.listPujas(req.auth!));
});

export const createPuja = asyncRoute(async (req: Request, res: Response) => {
  const input = validatePujaCreate((req.body || {}) as Record<string, unknown>);
  res.status(201).json(await catalog.createPuja(req.auth!, input, req));
});

export const updatePuja = asyncRoute(async (req: Request, res: Response) => {
  const id = validateUuidParam(req.params.id, "puja id");
  const input = validatePujaUpdate((req.body || {}) as Record<string, unknown>);
  res.json(await catalog.updatePuja(req.auth!, id, input as unknown as Record<string, unknown>, req));
});

export const deletePuja = asyncRoute(async (req: Request, res: Response) => {
  res.json(await catalog.deletePuja(req.auth!, validateUuidParam(req.params.id, "puja id"), req));
});

/* ------------------------------- campaigns -------------------------------- */

export const listCampaigns = asyncRoute(async (req: Request, res: Response) => {
  res.json(await catalog.listCampaigns(req.auth!));
});

export const createCampaign = asyncRoute(async (req: Request, res: Response) => {
  const input = validateCampaignCreate((req.body || {}) as Record<string, unknown>);
  res.status(201).json(await catalog.createCampaign(req.auth!, input, req));
});

export const updateCampaign = asyncRoute(async (req: Request, res: Response) => {
  const id = validateUuidParam(req.params.id, "campaign id");
  const input = validateCampaignUpdate((req.body || {}) as Record<string, unknown>);
  res.json(await catalog.updateCampaign(req.auth!, id, input as unknown as Record<string, unknown>, req));
});

export const deleteCampaign = asyncRoute(async (req: Request, res: Response) => {
  res.json(await catalog.deleteCampaign(req.auth!, validateUuidParam(req.params.id, "campaign id"), req));
});

/* --------------------------------- causes --------------------------------- */

export const listCauses = asyncRoute(async (req: Request, res: Response) => {
  res.json(await catalog.listCauses(req.auth!));
});

export const createCause = asyncRoute(async (req: Request, res: Response) => {
  const input = validateCauseCreate((req.body || {}) as Record<string, unknown>);
  res.status(201).json(await catalog.createCause(req.auth!, input, req));
});

export const updateCause = asyncRoute(async (req: Request, res: Response) => {
  const id = validateUuidParam(req.params.id, "cause id");
  const input = validateCauseUpdate((req.body || {}) as Record<string, unknown>);
  res.json(await catalog.updateCause(req.auth!, id, input as unknown as Record<string, unknown>, req));
});

export const deleteCause = asyncRoute(async (req: Request, res: Response) => {
  res.json(await catalog.deleteCause(req.auth!, validateUuidParam(req.params.id, "cause id"), req));
});
