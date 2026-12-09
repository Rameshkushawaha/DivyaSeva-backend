import type { Request, Response } from "express";
import { asyncRoute, badRequest } from "../../utils";
import * as service from "./temple.service";
import {
  validateIdParam,
  validateKycSubmit,
  validatePaymentAccountCreate,
  validatePublicList,
  validateTempleCreate,
  validateTempleUpdate,
} from "./temple.validation";

/** Controller for the temples module (public directory + /org management). */

export const listPublic = asyncRoute(async (req: Request, res: Response) => {
  res.json(await service.listPublic(validatePublicList(req.query as Record<string, unknown>)));
});

export const getPublicBySlug = asyncRoute(async (req: Request, res: Response) => {
  res.json(await service.getPublicBySlug(String(req.params.slug || "")));
});

export const listManaged = asyncRoute(async (req: Request, res: Response) => {
  res.json(await service.listManaged(req.auth!));
});

export const createTemple = asyncRoute(async (req: Request, res: Response) => {
  const input = validateTempleCreate((req.body || {}) as Record<string, unknown>);
  const body = (req.body || {}) as { orgId?: unknown };
  const orgId = typeof body.orgId === "string" ? body.orgId : undefined;
  res.status(201).json(await service.createTemple(req.auth!, input, orgId, req));
});

export const updateTemple = asyncRoute(async (req: Request, res: Response) => {
  const templeId = validateIdParam(req.params.id);
  const input = validateTempleUpdate((req.body || {}) as Record<string, unknown>);
  res.json(await service.updateTemple(req.auth!, templeId, input, req));
});

export const getManagedDetail = asyncRoute(async (req: Request, res: Response) => {
  res.json(await service.getManagedDetail(req.auth!, validateIdParam(req.params.id)));
});

export const submitKyc = asyncRoute(async (req: Request, res: Response) => {
  const templeId = validateIdParam(req.params.id);
  const documents = validateKycSubmit((req.body || {}) as Record<string, unknown>);
  res.json(await service.submitKyc(req.auth!, templeId, documents, req));
});

export const listPaymentAccounts = asyncRoute(async (req: Request, res: Response) => {
  const raw = req.query.templeId;
  const templeId = typeof raw === "string" && raw ? validateIdParam(raw) : undefined;
  res.json(await service.listPaymentAccounts(req.auth!, templeId));
});

export const createPaymentAccount = asyncRoute(async (req: Request, res: Response) => {
  const input = validatePaymentAccountCreate((req.body || {}) as Record<string, unknown>);
  res.status(201).json(await service.createPaymentAccount(req.auth!, input, req));
});
