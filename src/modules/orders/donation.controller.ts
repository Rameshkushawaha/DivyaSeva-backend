import type { Request, Response } from "express";
import { asyncRoute } from "../../utils";
import * as service from "./donation.service";
import { validateDonationCreate } from "./donation.validation";

/** Controller for /api/donations: create (guest ok) + mine (auth). */

export const create = asyncRoute(async (req: Request, res: Response) => {
  const input = validateDonationCreate((req.body || {}) as Record<string, unknown>);
  res.status(201).json(await service.createDonation(input, req.auth, req));
});

export const mine = asyncRoute(async (req: Request, res: Response) => {
  res.json(await service.mine(req.auth!.user.id));
});
