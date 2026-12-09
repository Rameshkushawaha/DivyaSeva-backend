import type { Request } from "express";
import type { AuthContext } from "../../types";
import { conflict, forbidden, notFound } from "../../utils";
import { recordAudit } from "../../middleware/audit";
import * as data from "./staff.data";
import { assertPerformanceTransition, canManage, serializeChadhava, staffScope } from "./staff.shared";
import type { PerformanceInput, StatusInput } from "./staff.validation";

/**
 * Staff workspace — chadhava request pipeline. Mirrors the booking
 * rules in staff.service.ts (same scope fragment, transitions and audit
 * action naming, prefixed chadhava.*).
 */

export const listChadhava = async (auth: AuthContext, status?: string) => {
  const scope = staffScope("r", auth);
  const rows = await data.listChadhava(scope.sql, scope.params, status);
  return { requests: rows.map(serializeChadhava) };
};

export const getChadhava = async (auth: AuthContext, id: string) => {
  const scope = staffScope("r", auth);
  const rows = await data.findChadhavaInScope(scope.sql, scope.params, id);
  const request = rows[0];
  if (!request) throw notFound("Chadhava request not found.");
  return { request: serializeChadhava(request) };
};

export const assignChadhava = async (auth: AuthContext, id: string, pujariUserId: string, req: Request | null) => {
  if (!canManage(auth)) throw forbidden("Only org admins and temple managers can assign pujaris.");
  const scope = staffScope("r", auth);
  const rows = await data.findChadhavaInScope(scope.sql, scope.params, id);
  const request = rows[0];
  if (!request) throw notFound("Chadhava request not found.");
  if (!["unassigned", "scheduled"].includes(request.performed_status)) {
    throw conflict("This request is already in progress and cannot be reassigned.");
  }
  await data.withTransaction(async (client) => {
    const userRows = await data.pujariUserActive(client, pujariUserId);
    if (!userRows[0]?.ok) throw notFound("Pujari account not found or inactive.");
    const pujariRows = await data.pujariExistsForTemple(client, request.temple_id, pujariUserId);
    if (!pujariRows[0]?.ok) {
      throw forbidden("Selected pujari does not serve this temple.");
    }
    await data.assignPujari(client, "chadhava_requests", request.id, pujariUserId);
    await recordAudit(client, req, {
      action: "chadhava.assign_pujari",
      entityType: "chadhava_request",
      entityId: request.id,
      orgId: request.org_id,
      templeId: request.temple_id,
      changes: { after: { pujariUserId, performedStatus: "scheduled" } },
    });
  });
  return getChadhava(auth, id);
};

export const chadhavaPerformance = async (auth: AuthContext, id: string, input: PerformanceInput, req: Request | null) => {
  const scope = staffScope("r", auth);
  const rows = await data.findChadhavaInScope(scope.sql, scope.params, id);
  const request = rows[0];
  if (!request) throw notFound("Chadhava request not found.");
  assertPerformanceTransition(request.performed_status, input.performedStatus);
  await data.withTransaction(async (client) => {
    await data.updatePerformance(
      client,
      "chadhava_requests",
      request.id,
      input.performedStatus,
      input.performedAt ? new Date(`${input.performedAt}T00:00:00`) : new Date(),
    );
    await recordAudit(client, req, {
      action: "chadhava.performance",
      entityType: "chadhava_request",
      entityId: request.id,
      orgId: request.org_id,
      templeId: request.temple_id,
      changes: { before: { performedStatus: request.performed_status }, after: { performedStatus: input.performedStatus } },
    });
  });
  return getChadhava(auth, id);
};

export const chadhavaStatus = async (auth: AuthContext, id: string, input: StatusInput, req: Request | null) => {
  if (!canManage(auth)) throw forbidden("Only org admins and temple managers can change request status.");
  const scope = staffScope("r", auth);
  const rows = await data.findChadhavaInScope(scope.sql, scope.params, id);
  const request = rows[0];
  if (!request) throw notFound("Chadhava request not found.");
  await data.withTransaction(async (client) => {
    await data.updateStatus(client, "chadhava_requests", request.id, input.status);
    await recordAudit(client, req, {
      action: "chadhava.status",
      entityType: "chadhava_request",
      entityId: request.id,
      orgId: request.org_id,
      templeId: request.temple_id,
      changes: { before: { status: request.status }, after: { status: input.status } },
    });
  });
  return getChadhava(auth, id);
};
