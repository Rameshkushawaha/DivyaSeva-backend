/* Runs backend/sql/schema.sql or backend/sql/seed.sql against the
   configured database. Usage: node scripts/run-sql.js schema|seed */
const fs = require("fs");
const path = require("path");
require("dotenv").config({ path: path.resolve(__dirname, "../.env") });
const { Client } = require("pg");
const pgSsl = require("./lib/pg-ssl");

const target = process.argv[2];
const FILE_MAP = { schema: "schema-v2-multitenant.sql", seed: "seed-v2-multitenant.sql" };
const file = path.resolve(__dirname, `../sql/${FILE_MAP[target] || target + ".sql"}`);
if (!fs.existsSync(file)) {
  console.error(`Unknown target '${target}'. Use: schema | seed`);
  process.exit(1);
}

(async () => {
  const client = new Client({
    host: process.env.PGHOST || "127.0.0.1",
    port: Number(process.env.PGPORT || 5432),
    user: process.env.PGUSER || "postgres",
    password: process.env.PGPASSWORD || "postgres",
    database: process.env.PGDATABASE || "divyaseva",
    ssl: pgSsl(),
  });
  await client.connect();
  if (target === "schema") {
    // Reset: drop everything, then recreate from schema.sql.
    await client.query("DROP SCHEMA public CASCADE; CREATE SCHEMA public;");
    console.log("Schema reset (public schema dropped and recreated).");
  }
  const sql = fs.readFileSync(file, "utf8");
  await client.query(sql);
  const counts = await client.query(
    `SELECT 'pujas' k, count(*) FROM pujas UNION ALL
     SELECT 'temples', count(*) FROM temples UNION ALL
     SELECT 'offerings', count(*) FROM offerings UNION ALL
     SELECT 'campaigns', count(*) FROM chadhava_campaigns UNION ALL
     SELECT 'donation_causes', count(*) FROM donation_causes UNION ALL
     SELECT 'users', count(*) FROM users`,
  );
  console.log(`${target}.sql applied.`);
  console.log(counts.rows.map((r) => `${r.k}=${r.count}`).join("  "));
  await client.end();
})().catch((error) => {
  console.error("FAILED:", error.message);
  process.exit(1);
});
