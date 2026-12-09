import { badRequest, isNonEmpty, isSlug } from "../../utils";

/** Temple module input checks: public directory filters + org CRUD payloads. */

export interface TempleListQuery {
  region?: string;
  q?: string;
}

const REGIONS = ["North", "West", "South", "East"] as const;

const textParam = (v: unknown, max: number): string | undefined =>
  isNonEmpty(v, max) ? (v as string).trim() : undefined;

export function validatePublicList(query: Record<string, unknown>): TempleListQuery {
  const region = textParam(query.region, 10);
  if (region && region !== "All" && !REGIONS.includes(region as (typeof REGIONS)[number])) {
    throw badRequest("Region must be one of North, West, South or East.");
  }
  return { region: region && region !== "All" ? region : undefined, q: textParam(query.q, 120) };
}

export const validateIdParam = (value: unknown): string => {
  if (typeof value !== "string" || !/^[0-9a-f-]{36}$/i.test(value)) {
    throw badRequest("Invalid temple id.");
  }
  return value;
};

export interface TempleProfileInput {
  name: string;
  slug: string;
  city: string;
  state: string;
  region: string;
  deity: string;
  image?: string;
  description: string;
  detail?: string;
}

function checkProfile(b: Record<string, unknown>): void {
  if (!isNonEmpty(b.name, 160)) throw badRequest("Temple name is required.");
  if (!isSlug(b.slug, 120)) throw badRequest("Slug must be lowercase-with-dashes.");
  if (!isNonEmpty(b.city, 80)) throw badRequest("City is required.");
  if (!isNonEmpty(b.state, 80)) throw badRequest("State is required.");
  if (!b.region || !REGIONS.includes(b.region as (typeof REGIONS)[number])) {
    throw badRequest("Region must be one of North, West, South or East.");
  }
  if (!isNonEmpty(b.deity, 80)) throw badRequest("Presiding deity is required.");
  if (!isNonEmpty(b.description, 2000)) throw badRequest("Description is required.");
}

/** POST /org/temples — full profile required at creation. */
export function validateTempleCreate(body: Record<string, unknown>): TempleProfileInput {
  checkProfile(body);
  return {
    name: (body.name as string).trim(),
    slug: body.slug as string,
    city: (body.city as string).trim(),
    state: (body.state as string).trim(),
    region: body.region as string,
    deity: (body.deity as string).trim(),
    image: textParam(body.image, 200),
    description: (body.description as string).trim(),
    detail: textParam(body.detail, 4000),
  };
}

/** PUT /org/temples/:id — partial profile update. */
export function validateTempleUpdate(body: Record<string, unknown>): Partial<TempleProfileInput> {
  const out: Partial<TempleProfileInput> = {};
  if (body.name !== undefined) {
    if (!isNonEmpty(body.name, 160)) throw badRequest("Temple name is required.");
    out.name = (body.name as string).trim();
  }
  if (body.slug !== undefined) {
    if (!isSlug(body.slug, 120)) throw badRequest("Slug must be lowercase-with-dashes.");
    out.slug = body.slug as string;
  }
  if (body.city !== undefined) {
    if (!isNonEmpty(body.city, 80)) throw badRequest("City is required.");
    out.city = (body.city as string).trim();
  }
  if (body.state !== undefined) {
    if (!isNonEmpty(body.state, 80)) throw badRequest("State is required.");
    out.state = (body.state as string).trim();
  }
  if (body.region !== undefined) {
    if (!REGIONS.includes(body.region as (typeof REGIONS)[number])) {
      throw badRequest("Region must be one of North, West, South or East.");
    }
    out.region = body.region as string;
  }
  if (body.deity !== undefined) {
    if (!isNonEmpty(body.deity, 80)) throw badRequest("Presiding deity is required.");
    out.deity = (body.deity as string).trim();
  }
  if (body.image !== undefined) out.image = textParam(body.image, 200);
  if (body.description !== undefined) {
    if (!isNonEmpty(body.description, 2000)) throw badRequest("Description is required.");
    out.description = (body.description as string).trim();
  }
  if (body.detail !== undefined) out.detail = textParam(body.detail, 4000);
  return out;
}

export interface KycDocumentInput {
  docType: string;
  docNumber?: string;
  fileUrl: string;
}

const DOC_TYPES = [
  "trust_deed",
  "registration_certificate",
  "pan_card",
  "address_proof",
  "id_proof",
  "bank_proof",
  "other",
] as const;

/** POST /org/temples/:id/kyc — at least one document required. */
export function validateKycSubmit(body: Record<string, unknown>): KycDocumentInput[] {
  const docs = body.documents;
  if (!Array.isArray(docs) || docs.length === 0 || docs.length > 10) {
    throw badRequest("Provide 1-10 KYC documents.");
  }
  return docs.map((raw) => {
    const doc = (raw || {}) as Record<string, unknown>;
    if (!doc.docType || !DOC_TYPES.includes(doc.docType as (typeof DOC_TYPES)[number])) {
      throw badRequest("Unknown KYC document type.");
    }
    if (!isNonEmpty(doc.fileUrl, 300)) throw badRequest("Each document needs a file URL.");
    return {
      docType: doc.docType as string,
      docNumber: textParam(doc.docNumber, 60),
      fileUrl: (doc.fileUrl as string).trim(),
    };
  });
}

export interface PaymentAccountInput {
  templeId: string;
  method: "upi_qr" | "gateway" | "bank_transfer";
  provider?: string;
  upiVpa?: string;
  qrImageUrl?: string;
  accountHolder?: string;
  accountNumberMasked?: string;
  ifscMasked?: string;
}

const METHODS = ["upi_qr", "gateway", "bank_transfer"] as const;
const PROVIDERS = ["none", "razorpay", "paytm", "phonepe", "cashfree", "other"] as const;

/** POST /org/payment-accounts. */
export function validatePaymentAccountCreate(body: Record<string, unknown>): PaymentAccountInput {
  if (typeof body.templeId !== "string" || !/^[0-9a-f-]{36}$/i.test(body.templeId)) {
    throw badRequest("templeId is required.");
  }
  if (!body.method || !METHODS.includes(body.method as (typeof METHODS)[number])) {
    throw badRequest("Method must be upi_qr, gateway or bank_transfer.");
  }
  const method = body.method as PaymentAccountInput["method"];
  if (method === "upi_qr" && !isNonEmpty(body.upiVpa, 120)) {
    throw badRequest("UPI VPA is required for a UPI QR account.");
  }
  if (body.provider !== undefined && body.provider !== null && body.provider !== "" &&
      !PROVIDERS.includes(body.provider as (typeof PROVIDERS)[number])) {
    throw badRequest("Unknown provider.");
  }
  return {
    templeId: body.templeId,
    method,
    provider: textParam(body.provider, 40),
    upiVpa: textParam(body.upiVpa, 120),
    qrImageUrl: textParam(body.qrImageUrl, 300),
    accountHolder: textParam(body.accountHolder, 120),
    accountNumberMasked: textParam(body.accountNumberMasked, 20),
    ifscMasked: textParam(body.ifscMasked, 15),
  };
}
