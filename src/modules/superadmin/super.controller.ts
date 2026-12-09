import type { Request, Response } from "express";
import { asyncRoute } from "../../utils";
import * as service from "./super.service";
import * as templeService from "./super.temple.service";
import {
  clampLimit,
  clampOffset,
  validateKycReview,
  validateOrganizationCreate,
  validateOrganizationPatch,
  validateRolesPatch,
  validateTempleStatus,
  validateUserCreate,
  validateUserPatch,
  validateUuidParam,
  validateVerify,
} from "./super.validation";

/** Controller for /api/superadmin — router enforces super admin access. */

export const overview = asyncRoute(async (_req: Request, res: Response) => {
  res.json(await service.overview());
});

/* ------------------------------ organizations ------------------------------ */

export const listOrganizations = asyncRoute(async (_req: Request, res: Response) => {
  res.json(await service.listOrganizations());
});

export const getOrganization = asyncRoute(async (req: Request, res: Response) => {
  res.json(await service.getOrganization(validateUuidParam(req.params.id, "organization id")));
});

export const createOrganization = asyncRoute(async (req: Request, res: Response) => {
  const input = validateOrganizationCreate((req.body || {}) as Record<string, unknown>);
  res.status(201).json(await service.createOrganization(input, req));
});

export const patchOrganization = asyncRoute(async (req: Request, res: Response) => {
  const id = validateUuidParam(req.params.id, "organization id");
  const input = validateOrganizationPatch((req.body || {}) as Record<string, unknown>);
  res.json(await service.patchOrganization(id, input, req));
});

/* --------------------------------- users ---------------------------------- */

export const listUsers = asyncRoute(async (req: Request, res: Response) => {
  const q = typeof req.query.q === "string" && req.query.q.trim() ? req.query.q.trim() : null;
  const role = typeof req.query.role === "string" && req.query.role.trim() ? req.query.role.trim() : null;
  res.json(await service.listUsers(q, role));
});

export const createUser = asyncRoute(async (req: Request, res: Response) => {
  const input = validateUserCreate((req.body || {}) as Record<string, unknown>);
  res.status(201).json(await service.createUser(input, req));
});

export const patchUser = asyncRoute(async (req: Request, res: Response) => {
  const id = validateUuidParam(req.params.id, "user id");
  const input = validateUserPatch((req.body || {}) as Record<string, unknown>);
  res.json(await service.patchUser(id, input, req));
});

export const patchUserRoles = asyncRoute(async (req: Request, res: Response) => {
  const id = validateUuidParam(req.params.id, "user id");
  const input = validateRolesPatch((req.body || {}) as Record<string, unknown>);
  res.json(await service.patchUserRoles(id, input, req.auth!, req));
});

/* -------------------------------- temples --------------------------------- */

export const listTemples = asyncRoute(async (req: Request, res: Response) => {
  const status = typeof req.query.status === "string" && req.query.status.trim() ? req.query.status.trim() : null;
  const orgId = typeof req.query.orgId === "string" && req.query.orgId.trim()
    ? validateUuidParam(req.query.orgId.trim(), "orgId")
    : null;
  res.json(await templeService.listTemples(status, orgId));
});

export const getTemple = asyncRoute(async (req: Request, res: Response) => {
  res.json(await templeService.getTemple(validateUuidParam(req.params.id, "temple id")));
});

/* ---------------------- KYC + payments + go-live --------------------------- */

export const reviewKyc = asyncRoute(async (req: Request, res: Response) => {
  const documentId = validateUuidParam(req.params.documentId, "document id");
  const input = validateKycReview((req.body || {}) as Record<string, unknown>);
  res.json(await templeService.reviewKyc(documentId, input, req.auth!, req));
});

export const verifyPaymentAccount = asyncRoute(async (req: Request, res: Response) => {
  const accountId = validateUuidParam(req.params.id, "payment account id");
  const input = validateVerify((req.body || {}) as Record<string, unknown>);
  res.json(await templeService.verifyPaymentAccount(accountId, input, req.auth!, req));
});

export const goLive = asyncRoute(async (req: Request, res: Response) => {
  res.json(await templeService.goLive(validateUuidParam(req.params.id, "temple id"), req));
});

export const setTempleStatus = asyncRoute(async (req: Request, res: Response) => {
  const id = validateUuidParam(req.params.id, "temple id");
  const input = validateTempleStatus((req.body || {}) as Record<string, unknown>);
  res.json(await templeService.setTempleStatus(id, input.status, req));
});

/* ---------------------------------- logs ---------------------------------- */

export const auditLogs = asyncRoute(async (req: Request, res: Response) => {
  const orgId = typeof req.query.orgId === "string" && req.query.orgId.trim()
    ? validateUuidParam(req.query.orgId.trim(), "orgId")
    : null;
  const action = typeof req.query.action === "string" && req.query.action.trim() ? req.query.action.trim() : null;
  res.json(
    await templeService.auditLogs({
      orgId,
      action,
      limit: clampLimit(req.query.limit),
      offset: clampOffset(req.query.offset),
    }),
  );
});

export const loginLogs = asyncRoute(async (req: Request, res: Response) => {
  const phone = typeof req.query.phone === "string" && req.query.phone.trim() ? req.query.phone.trim() : null;
  res.json(
    await templeService.loginLogs({
      phone,
      limit: clampLimit(req.query.limit),
      offset: clampOffset(req.query.offset),
    }),
  );
});
