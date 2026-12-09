import dotenv from "dotenv";
import path from "path";
import { pgSsl } from "./db/pgssl";

dotenv.config({ path: path.resolve(__dirname, "../.env") });

/**
 * Central configuration. Everything comes from backend/.env so the same
 * build runs locally, against Supabase/Neon, or in production.
 */
export const config = {
  
  port: Number(process.env.PORT || 4000),
  env: process.env.NODE_ENV || "development",
  pg: {
    host: process.env.PGHOST || "127.0.0.1",
    port: Number(process.env.PGPORT || 5432),
    user: process.env.PGUSER || "postgres",
    password: process.env.PGPASSWORD || "postgres",
    database: process.env.PGDATABASE || "divyaseva",
    ssl: pgSsl(),
  },
  jwt: {
    secret: process.env.JWT_SECRET || "dev-secret-change-me",
    /** Access-token lifetime (devotee OTP sessions). Staff sessions additionally hold a refresh token. */
    expires: process.env.JWT_EXPIRES || "7d",
  },
  /** Refresh-token lifetime for staff (password) sessions. */
  refreshExpiresDays: Number(process.env.REFRESH_EXPIRES_DAYS || 30),
  /** Demo mode: OTP is returned in the API response instead of being sent by SMS. */
  demoOtpMode: (process.env.DEMO_OTP_MODE || "true") === "true",
  /**
   * Demo payments: when no real gateway keys are configured the UPI
   * flow is confirmed locally (mock-confirm endpoint) so the full
   * booking -> pay -> confirm journey works offline.
   */
  demoPayments: (process.env.DEMO_PAYMENTS || "true") === "true",
} as const;
