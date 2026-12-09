import type { Request, Response } from "express";
import { asyncRoute, badRequest } from "../../utils";
import * as service from "./payment.service";
import { validateMockConfirm, validateSelect } from "./payment.validation";

/** Controller for /api/payments: select, demo confirm, webhook, lookups. */

export const select = asyncRoute(async (req: Request, res: Response) => {
  const input = validateSelect((req.body || {}) as Record<string, unknown>);
  res.status(201).json(await service.select(input, req.auth, req));
});

export const mockConfirm = asyncRoute(async (req: Request, res: Response) => {
  const input = validateMockConfirm((req.body || {}) as Record<string, unknown>);
  res.json(await service.mockConfirm(input, req.auth, req));
});

export const webhook = asyncRoute(async (req: Request, res: Response) => {
  const provider = typeof req.params.provider === "string" ? req.params.provider : "";
  if (!provider) throw badRequest("Unknown gateway provider.");
  const body = (req.body || {}) as Record<string, unknown>;
  res.json(await service.webhook(provider, body, req));
});

export const mine = asyncRoute(async (req: Request, res: Response) => {
  res.json(await service.mine(req.auth!.user.id));
});

export const byReference = asyncRoute(async (req: Request, res: Response) => {
  const reference = typeof req.params.referenceNo === "string" ? req.params.referenceNo : "";
  if (!reference) throw badRequest("Payment reference is required.");
  res.json(await service.byReference(reference));
});
