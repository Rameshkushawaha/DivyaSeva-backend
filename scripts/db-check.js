/* Quick database diagnostic — pinpoints every common failure mode in one
   command. Usage: npm run db:check   (from backend/)
   Prints OK only when PostgreSQL is reachable, the database exists,
   and the schema tables are loaded. */
const path = require("path");
require("dotenv").config({ path: path.resolve(__dirname, "../.env") });
const { Client } = require("pg");
const { pgHint } = require("./lib/db-errors");
const pgSsl = require("./lib/pg-ssl");

const cfg = {
  host: process.env.PGHOST || "127.0.0.1",
  port: Number(process.env.PGPORT || 5432),
  user: process.env.PGUSER || "postgres",
  password: process.env.PGPASSWORD || "postgres",
  database: process.env.PGDATABASE || "divyaseva",
  ssl: pgSsl(),
};

(async () => {
  console.log(
    `Checking PostgreSQL at ${cfg.host}:${cfg.port}, database "${cfg.database}", user "${cfg.user}"...\n`,
  );

  const client = new Client(cfg);
  try {
    await client.connect();
  } catch (error) {
    console.log("FAILED: cannot connect to PostgreSQL.");
    console.log(`  detail: ${error.message}`);
    const hint = pgHint(error);
    if (hint) console.log(`  fix: ${hint}`);
    process.exit(1);
  }

  console.log("OK: connection established.");

  const tables = await client.query(
    `SELECT table_name FROM information_schema.tables
     WHERE table_schema = 'public' ORDER BY table_name`,
  );
  const names = tables.rows.map((r) => r.table_name);
  const required = ["organizations", "temples", "users", "user_roles", "pujas", "offerings", "chadhava_campaigns", "donation_causes", "faqs", "panchang_entries", "audit_logs", "login_logs"];
  const missing = required.filter((t) => !names.includes(t));

  if (names.length === 0) {
    console.log("FAILED: connected, but the database has no tables.");
    console.log("  fix: run \"npm run db:setup\" in backend/ to load schema + seed data.");
    process.exitCode = 1;
  } else if (missing.length > 0) {
    console.log(`FAILED: schema incomplete — missing: ${missing.join(", ")}`);
    console.log("  fix: run \"npm run db:reset\" in backend/ (drops + reloads all data).");
    process.exitCode = 1;
  } else {
    const counts = await client.query(
      `SELECT 'pujas' k, count(*) FROM pujas UNION ALL
       SELECT 'temples', count(*) FROM temples UNION ALL
       SELECT 'offerings', count(*) FROM offerings UNION ALL
       SELECT 'faqs', count(*) FROM faqs`,
    );
    console.log("OK: schema tables present.");
    console.log("  " + counts.rows.map((r) => `${r.k}=${r.count}`).join("  "));
    console.log("\nAll good — restart the API (npm run dev) and reload the site.");
  }
  await client.end();
})().catch((error) => {
  console.log("FAILED:", error.message);
  const hint = pgHint(error);
  if (hint) console.log(`fix: ${hint}`);
  process.exit(1);
});
