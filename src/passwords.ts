import crypto from "crypto";

/**
 * Staff password hashing with Node's built-in scrypt (no extra
 * dependency). Stored format: "scrypt:<saltHex>:<keyHex>" — matches the
 * hashes baked into sql/seed-v2-multitenant.sql.
 */
const KEY_LEN = 64;

export function hashPassword(password: string): string {
  const salt = crypto.randomBytes(16);
  const key = crypto.scryptSync(password, salt, KEY_LEN);
  return `scrypt:${salt.toString("hex")}:${key.toString("hex")}`;
}

/** Constant-shape verification; false for null/legacy formats. */
export function verifyPassword(password: string, stored: string | null | undefined): boolean {
  if (!stored) return false;
  const parts = stored.split(":");
  if (parts.length !== 3 || parts[0] !== "scrypt") return false;
  try {
    const salt = Buffer.from(parts[1], "hex");
    const expected = Buffer.from(parts[2], "hex");
    const actual = crypto.scryptSync(password, salt, expected.length);
    return crypto.timingSafeEqual(actual, expected);
  } catch {
    return false;
  }
}

/** Opaque refresh token (plaintext goes to the client only once). */
export function newRefreshToken(): string {
  return crypto.randomBytes(48).toString("hex");
}

export const sha256 = (value: string): string =>
  crypto.createHash("sha256").update(value).digest("hex");
