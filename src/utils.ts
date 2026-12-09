/**
 * Shared validation helpers + tiny HTTP helpers used by every module's
 * validation layer. Keep them dependency-free so the API stays light.
 */

const PHONE = /^[0-9]{10}$/;
const EMAIL = /^[^@\s]+@[^@\s]+\.[^@\s]+$/;
const OTP = /^[0-9]{6}$/;

export const isPhone = (v: unknown): v is string =>
  typeof v === "string" && PHONE.test(v);

export const isOtp = (v: unknown): v is string =>
  typeof v === "string" && OTP.test(v);

export const isEmail = (v: unknown): v is string =>
  typeof v === "string" && v.length <= 120 && EMAIL.test(v);

export const isNonEmpty = (v: unknown, max = 240): v is string =>
  typeof v === "string" && v.trim().length > 0 && v.trim().length <= max;

export const isPositiveInt = (v: unknown, max = 10000000): v is number =>
  typeof v === "number" && Number.isInteger(v) && v > 0 && v <= max;

export const isIsoDate = (v: unknown): v is string =>
  typeof v === "string" &&
  /^\d{4}-\d{2}-\d{2}$/.test(v) &&
  !Number.isNaN(Date.parse(`${v}T00:00:00`));

export const isSlug = (v: unknown, max = 160): v is string =>
  typeof v === "string" && /^[a-z0-9]+(?:-[a-z0-9]+)*$/.test(v) && v.length <= max;

/** Example: AR-MF2X8Q-4K7P (same shape as the static prototype). */
export const referenceNo = (prefix = "AR"): string => {
  const stamp = Date.now().toString(36).toUpperCase();
  const rand = Math.random().toString(36).slice(2, 6).toUpperCase();
  return `${prefix}-${stamp}-${rand}`;
};

/** Wrap async route handlers so rejections reach the error middleware. */
import type { NextFunction, Request, RequestHandler, Response } from "express";
type AsyncRequestHandler = (req: Request, res: Response, next: NextFunction) => Promise<unknown>;
export const asyncRoute =
  (fn: AsyncRequestHandler): RequestHandler =>
  (req: Request, res: Response, next: NextFunction): void => {
    fn(req, res, next).catch(next);
  };

/** Throwing this anywhere in service/data code maps to an HTTP status. */
export class HttpError extends Error {
  constructor(
    public readonly status: number,
    message: string,
  ) {
    super(message);
  }
}

export const badRequest = (message: string) => new HttpError(400, message);
export const unauthorized = (message = "Login required.") => new HttpError(401, message);
export const forbidden = (message = "You do not have access to this resource.") => new HttpError(403, message);
export const notFound = (message = "Not found.") => new HttpError(404, message);
export const conflict = (message: string) => new HttpError(409, message);
