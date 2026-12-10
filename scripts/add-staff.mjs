// Adds a staff login (or resets its password).
// Usage:  npm run staff:add
// It asks for the email, name and password. The password is stored only as a salted scrypt hash.
import { readFile } from "node:fs/promises";
import { fileURLToPath } from "node:url";
import { scrypt, randomBytes } from "node:crypto";
import { createInterface } from "node:readline/promises";
import path from "node:path";
import dotenv from "dotenv";
import pg from "pg";

dotenv.config({ path: ".env.local", quiet: true });
dotenv.config({ quiet: true });
if (!process.env.DATABASE_URL) {
  console.error("DATABASE_URL is not set. Add it to .env.local first.");
  process.exit(1);
}

let email, name, password;
if (process.stdin.isTTY) {
  const rl = createInterface({ input: process.stdin, output: process.stdout });
  email = (await rl.question("Staff email: ")).trim().toLowerCase();
  name = (await rl.question("Name (optional): ")).trim();
  // Hide the password while it is typed.
  process.stdout.write("Password (min 10 characters, hidden): ");
  rl._writeToOutput = () => {};
  password = await rl.question("");
  rl.close();
  process.stdout.write("\n");
} else {
  // Answers piped in, one per line: email, name, password.
  let input = "";
  for await (const chunk of process.stdin) input += chunk;
  [email = "", name = "", password = ""] = input.split(/\r?\n/);
  email = email.trim().toLowerCase();
  name = name.trim();
}

if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) { console.error("That email doesn't look right."); process.exit(1); }
if (password.length < 10) { console.error("Password must be at least 10 characters."); process.exit(1); }

const salt = randomBytes(16);
const key = await new Promise((res, rej) => scrypt(password, salt, 64, { N: 16384, r: 8, p: 1 }, (e, k) => (e ? rej(e) : res(k))));
const hash = `scrypt$16384$8$1$${salt.toString("base64")}$${key.toString("base64")}`;

const here = path.dirname(fileURLToPath(import.meta.url));
const client = new pg.Client({ connectionString: process.env.DATABASE_URL });
await client.connect();
try {
  await client.query(await readFile(path.join(here, "..", "db", "schema.sql"), "utf8")); // makes sure the table exists
  await client.query(
    `INSERT INTO staff_users (email, name, password_hash) VALUES ($1, $2, $3)
     ON CONFLICT (email) DO UPDATE SET password_hash = EXCLUDED.password_hash, name = COALESCE(NULLIF(EXCLUDED.name, ''), staff_users.name),
       active = TRUE, updated_at = now()`,
    [email, name, hash],
  );
  console.log(`✓ ${email} can now sign in to the staff area with that password.`);
} finally {
  await client.end();
}
