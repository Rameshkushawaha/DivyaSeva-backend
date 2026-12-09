import type { Request, Response } from "express";
import { asyncRoute } from "../../utils";
import * as service from "./booking.service";
import { validateBookingCreate } from "./booking.validation";

/** Controller for /api/bookings: create (guest ok) + my bookings (auth). */

export const create = asyncRoute(async (req: Request, res: Response) => {
  const input = validateBookingCreate((req.body || {}) as Record<string, unknown>);
  res.status(201).json(await service.createBooking(input, req.auth, req));
});

export const mine = asyncRoute(async (req: Request, res: Response) => {
  res.json(await service.mine(req.auth!.user.id));
});
