import type { Request, Response } from "express";
import { asyncRoute } from "../../utils";
import * as service from "./staff.service";
import {
  validateAssign,
  validatePerformance,
  validateStatus,
  validateUuidParam,
  listStatusFilter,
} from "./staff.validation";

/** Controller for /api/staff — every route carries requireStaffRole and
 * the service re-checks tenant scope per row. */

export const overview = asyncRoute(async (req: Request, res: Response) => {
  res.json(await service.overview(req.auth!));
});

export const listBookings = asyncRoute(async (req: Request, res: Response) => {
  const status = listStatusFilter(req.query.status);
  res.json(await service.listBookings(req.auth!, status));
});

export const getBooking = asyncRoute(async (req: Request, res: Response) => {
  res.json(await service.getBooking(req.auth!, validateUuidParam(req.params.id, "booking id")));
});

export const assignBooking = asyncRoute(async (req: Request, res: Response) => {
  const id = validateUuidParam(req.params.id, "booking id");
  const input = validateAssign((req.body || {}) as Record<string, unknown>);
  res.json(await service.assignBooking(req.auth!, id, input.pujariUserId, req));
});

export const bookingPerformance = asyncRoute(async (req: Request, res: Response) => {
  const id = validateUuidParam(req.params.id, "booking id");
  const input = validatePerformance((req.body || {}) as Record<string, unknown>);
  res.json(await service.bookingPerformance(req.auth!, id, input, req));
});

export const bookingStatus = asyncRoute(async (req: Request, res: Response) => {
  const id = validateUuidParam(req.params.id, "booking id");
  const input = validateStatus((req.body || {}) as Record<string, unknown>);
  res.json(await service.bookingStatus(req.auth!, id, input, req));
});

/* --------------------------------- chadhava -------------------------------- */

export const listChadhava = asyncRoute(async (req: Request, res: Response) => {
  const status = listStatusFilter(req.query.status);
  res.json(await service.listChadhava(req.auth!, status));
});

export const getChadhava = asyncRoute(async (req: Request, res: Response) => {
  res.json(await service.getChadhava(req.auth!, validateUuidParam(req.params.id, "request id")));
});

export const assignChadhava = asyncRoute(async (req: Request, res: Response) => {
  const id = validateUuidParam(req.params.id, "request id");
  const input = validateAssign((req.body || {}) as Record<string, unknown>);
  res.json(await service.assignChadhava(req.auth!, id, input.pujariUserId, req));
});

export const chadhavaPerformance = asyncRoute(async (req: Request, res: Response) => {
  const id = validateUuidParam(req.params.id, "request id");
  const input = validatePerformance((req.body || {}) as Record<string, unknown>);
  res.json(await service.chadhavaPerformance(req.auth!, id, input, req));
});

export const chadhavaStatus = asyncRoute(async (req: Request, res: Response) => {
  const id = validateUuidParam(req.params.id, "request id");
  const input = validateStatus((req.body || {}) as Record<string, unknown>);
  res.json(await service.chadhavaStatus(req.auth!, id, input, req));
});

export const listPujaris = asyncRoute(async (req: Request, res: Response) => {
  res.json(await service.listPujaris(req.auth!));
});
