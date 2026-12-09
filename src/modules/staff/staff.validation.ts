import { badRequest, isIsoDate } from "../../utils";

/** Staff workspace input checks: id params, assignment, performance + status. */

const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

export const validateUuidParam = (value: unknown, label = "id"): string => {
  if (typeof value !== "string" || !UUID.test(value)) throw badRequest(`Invalid ${label}.`);
  return value;
};

export const BOOKING_STATUSES = ["pending", "confirmed", "cancelled", "completed"] as const;
export const PERFORMANCE_STATES = ["scheduled", "in_progress", "performed", "completed"] as const;

export interface AssignInput {
  pujariUserId: string;
}

export function validateAssign(body: Record<string, unknown>): AssignInput {
  const userId = body.pujariUserId;
  if (typeof userId !== "string" || !UUID.test(userId)) {
    throw badRequest("Select a pujari to assign.");
  }
  return { pujariUserId: userId };
}

export interface PerformanceInput {
  performedStatus: (typeof PERFORMANCE_STATES)[number];
  performedAt?: string;
}

export function validatePerformance(body: Record<string, unknown>): PerformanceInput {
  const state = body.performedStatus;
  if (typeof state !== "string" || !PERFORMANCE_STATES.includes(state as (typeof PERFORMANCE_STATES)[number])) {
    throw badRequest("performedStatus must be scheduled, in_progress, performed or completed.");
  }
  let performedAt: string | undefined;
  if (body.performedAt !== undefined && body.performedAt !== null) {
    if (!isIsoDate(body.performedAt)) throw badRequest("performedAt must be a valid ISO date.");
    performedAt = body.performedAt as string;
  }
  return { performedStatus: state as (typeof PERFORMANCE_STATES)[number], performedAt };
}

export interface StatusInput {
  status: (typeof BOOKING_STATUSES)[number];
}

export function validateStatus(body: Record<string, unknown>): StatusInput {
  const status = body.status;
  if (typeof status !== "string" || !BOOKING_STATUSES.includes(status as (typeof BOOKING_STATUSES)[number])) {
    throw badRequest("status must be pending, confirmed, cancelled or completed.");
  }
  return { status: status as (typeof BOOKING_STATUSES)[number] };
}

/** Shared ?status= list filter. */
export const listStatusFilter = (raw: unknown): string | undefined => {
  if (typeof raw !== "string" || !raw.trim()) return undefined;
  const value = raw.trim();
  if (!BOOKING_STATUSES.includes(value as (typeof BOOKING_STATUSES)[number])) {
    throw badRequest("Unknown status filter.");
  }
  return value;
};
