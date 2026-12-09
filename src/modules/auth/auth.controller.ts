import type { Request, Response } from "express";
import { asyncRoute } from "../../utils";
import * as service from "./auth.service";
import {
  validateProfileUpdate,
  validateRefresh,
  validateRequestOtp,
  validateStaffLogin,
  validateVerifyOtp,
} from "./auth.validation";

/**
 * Controller layer for /api/auth: validate -> call service -> serialize.
 * No SQL and no business rules live here.
 */

export const requestOtp = asyncRoute(async (req: Request, res: Response) => {
  const input = validateRequestOtp((req.body || {}) as Record<string, unknown>);
  res.json(await service.requestOtp(input.phone, input.name, req));
});

export const verifyOtp = asyncRoute(async (req: Request, res: Response) => {
  const input = validateVerifyOtp((req.body || {}) as Record<string, unknown>);
  res.json(await service.verifyOtp(input, req));
});

export const staffLogin = asyncRoute(async (req: Request, res: Response) => {
  const input = validateStaffLogin((req.body || {}) as Record<string, unknown>);
  res.json(await service.staffLogin(input, req));
});

export const refresh = asyncRoute(async (req: Request, res: Response) => {
  const input = validateRefresh((req.body || {}) as Record<string, unknown>);
  res.json(await service.refreshSession(input.refreshToken, req));
});

export const logout = asyncRoute(async (req: Request, res: Response) => {
  const body = (req.body || {}) as { refreshToken?: string };
  const token = typeof body.refreshToken === "string" ? body.refreshToken : undefined;
  res.json(await service.logout(token));
});

export const me = asyncRoute(async (req: Request, res: Response) => {
  res.json(await service.me(req.auth!));
});

export const updateMe = asyncRoute(async (req: Request, res: Response) => {
  const input = validateProfileUpdate((req.body || {}) as Record<string, unknown>);
  res.json(await service.updateProfile(req.auth!, input, req));
});
