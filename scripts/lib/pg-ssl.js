/**
 * SSL settings for managed PostgreSQL providers (Supabase, Neon, Render,
 * AWS RDS...). Set PGSSL=true in backend/.env when connecting to a hosted
 * database; local installations need nothing (default: no SSL).
 */
module.exports = function pgSsl(env = process.env) {
  const v = (env.PGSSL || "").toLowerCase();
  return v === "true" || v === "require"
    ? { rejectUnauthorized: false }
    : false;
};
