import type { AuthContext } from "../../types";
import { conflict } from "../../utils";
import * as data from "./staff.data";

/**
 * Shared staff-workspace helpers: the tenant scope fragment, role
 * gating, the performance state machine and row serializers. Both the
 * booking and chadhava service halves depend on these.
 */

/** OR-combined tenant scope fragment for the given table alias. */
export function staffScope(alias: "b" | "r" | "ur", auth: AuthContext): { sql: string; params: unknown[] } {
  if (auth.isSuperAdmin) return { sql: "TRUE", params: [] };
  const parts: string[] = [];
  const params: unknown[] = [];
  const anyOf = (column: string, ids: string[]) => {
    if (!ids.length) return;
    params.push(ids);
    parts.push(`${alias}.${column} = ANY($${params.length}::uuid[])`);
  };
  const pujariTemples = auth.templeIdsOf("pujari");
  if (pujariTemples.length) {
    anyOf("temple_id", pujariTemples);
    params.push(auth.user.id);
    parts.push(`${alias}.assigned_pujari_id = $${params.length}::uuid`);
  }
  anyOf("temple_id", auth.templeIdsOf("temple_manager"));
  anyOf("org_id", Array.from(new Set(auth.scopes.filter((s) => s.role === "org_admin").map((s) => s.org_id))));
  return { sql: parts.length ? `(${parts.join(" OR ")})` : "FALSE", params };
}

/** Status changes + assignment are management actions, not pujari ones. */
export const canManage = (auth: AuthContext): boolean =>
  auth.isSuperAdmin || auth.scopes.some((s) => s.role === "org_admin" || s.role === "temple_manager");

/** Sequential pipeline: unassigned→scheduled→in_progress→performed→completed. */
const NEXT_STATE: Record<string, string[]> = {
  unassigned: ["scheduled"],
  scheduled: ["in_progress"],
  in_progress: ["performed"],
  performed: ["completed"],
};

export function assertPerformanceTransition(current: string, next: string): void {
  if (current === "unassigned" && next === "scheduled") {
    // scheduled without a pujari is meaningless — require assignment first
    throw conflict("Assign a pujari before scheduling the ritual.");
  }
  const allowed = NEXT_STATE[current] ?? [];
  if (!allowed.includes(next)) {
    throw conflict(`Cannot move from ${current} to ${next}.`);
  }
}

export function serializeBooking(row: data.StaffBookingRow): Record<string, unknown> {
  return {
    id: row.id,
    referenceNo: row.reference_no,
    temple: row.temple_name,
    puja: row.puja_name,
    package: row.package_name,
    preferredDate: row.preferred_date,
    devotees: row.devotees,
    participants: row.participants,
    totalAmount: row.total_amount,
    status: row.status,
    performedStatus: row.performed_status,
    performedAt: row.performed_at,
    assignedPujariId: row.assigned_pujari_id,
    pujariName: row.pujari_name,
    createdAt: row.created_at,
  };
}

export function serializeChadhava(row: data.StaffChadhavaRow): Record<string, unknown> {
  return {
    id: row.id,
    referenceNo: row.reference_no,
    temple: row.temple_name,
    campaign: row.campaign_name,
    devoteeName: row.devotee_name,
    phone: row.phone,
    totalAmount: row.total_amount,
    status: row.status,
    performedStatus: row.performed_status,
    performedAt: row.performed_at,
    assignedPujariId: row.assigned_pujari_id,
    pujariName: row.pujari_name,
    createdAt: row.created_at,
  };
}
