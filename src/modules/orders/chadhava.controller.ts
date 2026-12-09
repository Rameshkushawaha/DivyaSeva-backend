import type { Request, Response } from "express";
import { asyncRoute } from "../../utils";
import * as service from "./chadhava.service";
import { validateChadhavaCreate } from "./chadhava.validation";

/** Controller for /api/chadhava-requests: create (guest ok) + mine (auth). */

export const create = asyncRoute(async (req: Request, res: Response) => {
  const input = validateChadhavaCreate((req.body || {}) as Record<string, unknown>);
  res.status(201).json(await service.createChadhavaRequest(input, req.auth, req));
});

export const mine = asyncRoute(async (req: Request, res: Response) => {
  res.json(await service.mine(req.auth!.user.id));
});
