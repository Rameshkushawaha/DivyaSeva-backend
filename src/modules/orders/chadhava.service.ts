import type { Request } from "express";
import type { AuthContext } from "../../types";
import { badRequest, referenceNo } from "../../utils";
import { recordAudit } from "../../middleware/audit";
import * as data from "./chadhava.data";
import type { ChadhavaCreateInput } from "./chadhava.validation";

/**
 * Chadhava request rules: campaign amount comes from the DB, addons are
 * priced server-side, and the campaign's org/temple scope the request.
 */

export async function createChadhavaRequest(
  input: ChadhavaCreateInput,
  auth: AuthContext | undefined,
  req: Request | null,
): Promise<{
  referenceNo: string;
  totalAmount: number;
  message: string;
  request: Record<string, unknown>;
}> {
  const result = await data.withTransaction(async (client) => {
    const campRows = await data.findActiveCampaignBySlug(client, input.campaignSlug);
    const campaign = campRows[0];
    if (!campaign) throw badRequest("Chadhava campaign not found.");

    let addonsAmount = 0;
    const priced: { offeringId: string; quantity: number; unitPrice: number }[] = [];
    for (const addon of input.addons) {
      const rows = await data.findActiveOfferingBySlug(client, addon.offeringSlug);
      const offer = rows[0];
      if (!offer) throw badRequest(`Unknown offering: ${addon.offeringSlug}`);
      addonsAmount += offer.price * addon.quantity;
      priced.push({ offeringId: offer.id, quantity: addon.quantity, unitPrice: offer.price });
    }

    const created = (
      await data.insertChadhavaRequest(client, {
        referenceNo: referenceNo(),
        userId: auth?.user.id ?? null,
        campaignId: campaign.id,
        orgId: campaign.org_id,
        templeId: campaign.temple_id,
        devoteeName: input.devoteeName,
        phone: input.phone,
        gotra: input.gotra ?? null,
        intention: input.intention ?? null,
        campaignAmount: campaign.amount,
        addonsAmount,
        totalAmount: campaign.amount + addonsAmount,
        paymentMethod: input.paymentMethod ?? null,
      })
    )[0];

    // v1 demo flow: a chosen method immediately records a payment row.
    if (input.paymentMethod) {
      await data.insertPlaceholderPayment(
        client,
        referenceNo(),
        created.id,
        campaign.org_id,
        campaign.temple_id,
        input.paymentMethod,
        created.total_amount,
      );
    }
    for (const addon of priced) {
      await data.insertRequestAddon(client, created.id, addon.offeringId, addon.quantity, addon.unitPrice);
    }
    await recordAudit(client, req, {
      action: "chadhava.create",
      entityType: "chadhava_request",
      entityId: created.id,
      orgId: campaign.org_id,
      templeId: campaign.temple_id,
      changes: { after: { referenceNo: created.reference_no, totalAmount: created.total_amount } },
    });
    return created;
  });

  return {
    referenceNo: result.reference_no,
    totalAmount: result.total_amount,
    message: "Chadhava request saved.",
    request: {
      id: result.id,
      referenceNo: result.reference_no,
      status: "pending",
      totalAmount: result.total_amount,
    },
  };
}

export const mine = async (userId: string) => ({ requests: await data.listMyRequests(userId) });
