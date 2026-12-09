/* One-shot database bootstrap — the easiest path to a working API:
     1. connects to the "postgres" maintenance database
     2. creates the configured database (PGDATABASE, default divyaseva)
       if it does not exist yet
     3. resets the public schema and applies schema.sql
     4. loads seed.sql (all data from the static prototype)
   Usage: npm run db:setup   (from backend/) */
const fs = require("fs");
const path = require("path");
require("dotenv").config({ path: path.resolve(__dirname, "../.env") });
const { Client } = require("pg");
const pgSsl = require("./lib/pg-ssl");

const cfg = {
  host: process.env.PGHOST || "127.0.0.1",
  port: Number(process.env.PGPORT || 5432),
  user: process.env.PGUSER || "postgres",
  password: process.env.PGPASSWORD || "postgres",
  ssl: pgSsl(),
};
const dbName = process.env.PGDATABASE || "divyaseva";

const runFile = async (client, file) => {
  const sql = fs.readFileSync(path.resolve(__dirname, "../sql", file), "utf8");
  await client.query(sql);
};

(async () => {
  // 1) create the database if missing
  const admin = new Client({ ...cfg, database: "postgres" });
  await admin.connect();
  const exists = await admin.query(
    "SELECT 1 FROM pg_database WHERE datname = $1",
    [dbName],
  );
  if (exists.rowCount === 0) {
    await admin.query(`CREATE DATABASE "${dbName}"`);
    console.log(`Created database "${dbName}".`);
  } else {
    console.log(`Database "${dbName}" already exists.`);
  }
  await admin.end();

  // 2) reset schema, then load data
  const client = new Client({ ...cfg, database: dbName });
  await client.connect();
  await client.query("DROP SCHEMA public CASCADE; CREATE SCHEMA public;");
  await runFile(client, "schema-v2-multitenant.sql");
  console.log("schema-v2-multitenant.sql applied (28 tables).");
  await runFile(client, "seed-v2-multitenant.sql");
  const counts = await client.query(
    `SELECT 'pujas' k, count(*) FROM pujas UNION ALL
     SELECT 'temples', count(*) FROM temples UNION ALL
     SELECT 'offerings', count(*) FROM offerings UNION ALL
     SELECT 'campaigns', count(*) FROM chadhava_campaigns UNION ALL
     SELECT 'donation_causes', count(*) FROM donation_causes UNION ALL
     SELECT 'users', count(*) FROM users`,
  );
  console.log("seed-v2-multitenant.sql applied.");
  console.log(counts.rows.map((r) => `${r.k}=${r.count}`).join("  "));
  await client.end();
  console.log("\nDatabase ready. Start the API with: npm run dev");
})().catch((error) => {
  console.error("FAILED:", error.message);
  if (error.code === "ECONNREFUSED") {
    console.error(
      `PostgreSQL is not reachable at ${cfg.host}:${cfg.port} — start the PostgreSQL service first (on Windows: services.msc → postgresql; on macOS: brew services start postgresql; on Linux: sudo systemctl start postgresql).`,
    );
  } else if (error.code === "28P01") {
    console.error(
      `Login rejected for user "${cfg.user}" — set the correct PGUSER/PGPASSWORD in backend/.env.`,
    );
  }
  process.exit(1);
});
