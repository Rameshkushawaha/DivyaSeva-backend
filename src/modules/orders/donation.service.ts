import type { Request } from "express";
import type { AuthContext } from "../../types";
import { badRequest, referenceNo } from "../../utils";
import { recordAudit } from "../../middleware/audit";
import * as data from "./donation.data";
import type { DonationCreateInput } from "./donation.validation";

/**
 * Donation business rules: the cause pins the org/temple (v2 tenancy
 * columns), the declared amount is validated in the validation layer,
 * and a demo payment row is only created when a method was chosen.
 */

export async function createDonation(
  input: DonationCreateInput,
  auth: AuthContext | undefined,
  req: Request | null,
): Promise<{
  referenceNo: string;
  amount: number;
  message: string;
  donation: Record<string, unknown>;
}> {
  const result = await data.withTransaction(async (client) => {
    const causeRows = await data.findActiveCauseBySlug(client, input.causeSlug);
    const cause = causeRows[0];
    if (!cause) throw badRequest("Selected seva not found.");

    const donation = (
      await data.insertDonation(client, {
        referenceNo: referenceNo(),
        userId: auth?.user.id ?? null,
        causeId: cause.id,
        orgId: cause.org_id,
        templeId: cause.temple_id,
        sevaType: input.sevaType,
        amount: input.amount,
        devoteeName: input.devoteeName,
        phone: input.phone,
        email: input.email ?? null,
        donationDate: input.donationDate,
        panNumber: input.panNumber ?? null,
        country: input.country ?? "India",
        state: input.state ?? null,
        city: input.city ?? null,
        landmark: input.landmark ?? null,
        address: input.address ?? null,
        postalCode: input.postalCode ?? null,
        purpose: input.purpose ?? null,
      })
    )[0];

    if (input.paymentMethod) {
      await data.insertPlaceholderPayment(
        client,
        referenceNo(),
        donation.id,
        cause.org_id,
        cause.temple_id,
        input.paymentMethod,
        donation.amount,
      );
    }
    await recordAudit(client, req, {
      action: "donation.create",
      entityType: "donation",
      entityId: donation.id,
      orgId: cause.org_id,
      templeId: cause.temple_id,
      changes: { after: { referenceNo: donation.reference_no, amount: donation.amount } },
    });
    return donation;
  });

  return {
    referenceNo: result.reference_no,
    amount: result.amount,
    message: "Donation intention saved.",
    donation: {
      id: result.id,
      referenceNo: result.reference_no,
      status: "pending",
      amount: result.amount,
    },
  };
}

export const mine = async (userId: string) => ({ donations: await data.listMyDonations(userId) });
