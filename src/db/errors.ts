/**
 * Maps common PostgreSQL connection/schema errors to actionable hints.
 * Surfaced three ways: server startup banner, API logs and (dev only)
 * inside the 500 response so the browser DevTools show the fix too.
 */
export function pgHint(err: unknown): string | null {
  if (!err || typeof err !== "object") return null;
  const e = err as { code?: string; message?: string };
  switch (e.code) {
    case "ECONNREFUSED":
      return `PostgreSQL is not reachable. Start the service (Windows: services.msc -> postgresql; macOS: brew services start postgresql@16; Linux: sudo systemctl start postgresql) or check PGHOST/PGPORT in backend/.env.`;
    case "28P01":
      return `PostgreSQL rejected the login — check PGUSER/PGPASSWORD in backend/.env.`;
    case "3D000":
      return `Database does not exist — run "npm run db:setup" in backend/ to create it.`;
    case "42P01":
      return `Table missing — the schema is not loaded. Run "npm run db:setup" in backend/.`;
    case "42703":
      return `Column mismatch — the running code expects a newer schema. Run "npm run db:reset" in backend/ (drops and reloads data).`;
    case "42501":
      return `Permission denied — the PGUSER lacks rights on this database/table.`;
    default:
      if ((e.message || "").includes("ECONNREFUSED")) return pgHint({ code: "ECONNREFUSED" });
      return null;
  }
}
