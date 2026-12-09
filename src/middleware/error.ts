import type { NextFunction, Request, Response } from "express";
import { config } from "../config";
import { pgHint } from "../db/errors";
import { HttpError } from "../utils";

/** 404 for unmatched /api routes (SPA fallback is handled in server.ts). */
export function notFoundHandler(req: Request, res: Response): void {
  res.status(404).json({ error: "Not found." });
}

/** Final error middleware: known HttpErrors keep their status; pg errors get hints. */
export function errorHandler(
  err: unknown,
  _req: Request,
  res: Response,
  _next: NextFunction,
): void {
  const parseError = (err as { type?: string })?.type === "entity.parse.failed";
  if (parseError) {
    res.status(400).json({ error: "Invalid JSON body." });
    return;
  }

  if (err instanceof HttpError) {
    res.status(err.status).json({ error: err.message });
    return;
  }

  console.error("[api] unhandled error:", err);
  const hint = pgHint(err);
  if (hint) console.error(`[api] hint: ${hint}`);

  const body: Record<string, unknown> = { error: "Something went wrong. Please try again." };
  if (hint && config.env !== "production") body.hint = hint;
  res.status(500).json(body);
}
