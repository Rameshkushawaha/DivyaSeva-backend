const config = require("./config");

/**
 * Translate the PostgreSQL failures a fresh environment almost always
 * hits (service down, wrong credentials, missing database, missing
 * tables) into one actionable sentence. Returns null for ordinary
 * application errors so we never mislabel them.
 */
function pgHint(err) {
  if (!err) return null;
  const { host, port, user, database } = config.pg;

  // Connection-level failures: err.code holds a system errno, not a SQLSTATE.
  if (
    ["ECONNREFUSED", "ETIMEDOUT", "ENOTFOUND", "EAI_AGAIN", "EHOSTUNREACH"].includes(err.code)
  ) {
    return `PostgreSQL is not reachable at ${host}:${port}. Start the PostgreSQL service and check PGHOST/PGPORT in backend/.env.`;
  }
  if (err.code === "28P01") {
    return `PostgreSQL rejected the login for user "${user}". Check PGUSER/PGPASSWORD in backend/.env against your database credentials.`;
  }
  if (err.code === "3D000" || /database "[^"]+" does not exist/i.test(err.message || "")) {
    return `Database "${database}" does not exist yet. Run "npm run db:setup" in backend/ — it creates the database and loads schema + seed data in one step.`;
  }
  if (err.code === "42P01") {
    return `A required table is missing — schema.sql has not been applied to this database. Run "npm run db:reset" in backend/.`;
  }
  if (err.code === "42703") {
    return `A column the API expects is missing — schema.sql is outdated. Run "npm run db:reset" in backend/.`;
  }
  if (err.code === "42501") {
    return `PostgreSQL permission denied for user "${user}". Grant rights on "${database}" (e.g. GRANT ALL ON SCHEMA public ...) or connect as a superuser.`;
  }
  return null;
}

module.exports = { pgHint };
