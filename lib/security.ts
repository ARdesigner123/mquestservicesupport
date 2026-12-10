import "server-only";
import { headers } from "next/headers";
import { createHash } from "node:crypto";
import { q } from "./db";

/** Best-effort client IP (Vercel sets x-forwarded-for / x-real-ip). */
export async function clientIp(): Promise<string> {
  const h = await headers();
  const fwd = h.get("x-forwarded-for")?.split(",")[0]?.trim();
  return fwd || h.get("x-real-ip") || "unknown";
}

/** IPs are hashed before storage so the rate-limit table holds no personal data. */
function hashKey(s: string) {
  return createHash("sha256").update(s).digest("hex").slice(0, 32);
}

/**
 * Fixed-window rate limit stored in Postgres, so it holds across serverless
 * instances. Returns true when the request is allowed.
 */
export async function rateLimit(bucket: string, id: string, limit: number, windowSeconds: number): Promise<boolean> {
  const key = `${bucket}:${hashKey(id)}`;
  const rows = await q<{ hits: number }>(
    `INSERT INTO rate_limits (key, window_start, hits) VALUES ($1, now(), 1)
     ON CONFLICT (key) DO UPDATE SET
       hits = CASE WHEN rate_limits.window_start < now() - make_interval(secs => $2) THEN 1 ELSE rate_limits.hits + 1 END,
       window_start = CASE WHEN rate_limits.window_start < now() - make_interval(secs => $2) THEN now() ELSE rate_limits.window_start END
     RETURNING hits`,
    [key, windowSeconds],
  );
  // Housekeeping: occasionally drop stale rows.
  if (Math.random() < 0.02) await q(`DELETE FROM rate_limits WHERE window_start < now() - interval '1 day'`);
  return (rows[0]?.hits ?? 0) <= limit;
}

export async function audit(actor: string, action: string, target = "", detail = "") {
  await q(`INSERT INTO audit_log (actor, action, target, detail) VALUES ($1,$2,$3,$4)`, [actor, action, target, detail.slice(0, 500)]);
}

/** Remove control characters (keeps newlines/tabs) and trim. */
export function clean(s: string): string {
  // eslint-disable-next-line no-control-regex
  return s.replace(/[\u0000-\u0008\u000B\u000C\u000E-\u001F\u007F]/g, "").trim();
}

/** Stops spreadsheet formula injection when data is opened in Excel. */
export function excelSafe(v: string): string {
  return /^[=+\-@\t\r]/.test(v) ? `'${v}` : v;
}
