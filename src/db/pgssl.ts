/**
 * SSL settings for managed PostgreSQL providers (Supabase, Neon, Render,
 * AWS RDS...). Set PGSSL=true in backend/.env when connecting to a hosted
 * database; local installations need nothing (default: no SSL).
 */
export function pgSsl(env: NodeJS.ProcessEnv = process.env): boolean | { rejectUnauthorized: boolean } {
  const v = (env.PGSSL || "").toLowerCase();
  return v === "true" || v === "require" ? { rejectUnauthorized: false } : false;
}
