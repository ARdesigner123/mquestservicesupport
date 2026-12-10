// Creates the tables and loads the customer list.
// Usage:  npm run db:setup          (reads DATABASE_URL from .env.local or .env)
import { readFile } from "node:fs/promises";
import { fileURLToPath } from "node:url";
import path from "node:path";
import dotenv from "dotenv";
import pg from "pg";

dotenv.config({ path: ".env.local", quiet: true });
dotenv.config({ quiet: true });

const url = process.env.DATABASE_URL;
if (!url) {
  console.error("DATABASE_URL is not set. Add it to .env.local first.");
  process.exit(1);
}

const here = path.dirname(fileURLToPath(import.meta.url));
const client = new pg.Client({ connectionString: url });
await client.connect();
try {
  for (const file of ["schema.sql", "seed.sql"]) {
    const sql = await readFile(path.join(here, "..", "db", file), "utf8");
    await client.query(sql);
    console.log(`✓ ran db/${file}`);
  }
  const { rows } = await client.query("SELECT count(*)::int AS n FROM customers");
  console.log(`✓ ${rows[0].n} customers in the database`);
} finally {
  await client.end();
}
