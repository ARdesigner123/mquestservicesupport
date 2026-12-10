// Who counts as MQuest staff. Configured with STAFF_EMAILS / STAFF_DOMAIN.
export function isStaffEmail(email?: string | null): boolean {
  if (!email) return false;
  const e = email.trim().toLowerCase();
  const list = (process.env.STAFF_EMAILS ?? "")
    .split(",")
    .map((s) => s.trim().toLowerCase())
    .filter(Boolean);
  if (list.includes(e)) return true;
  const domain = (process.env.STAFF_DOMAIN ?? "").trim().toLowerCase().replace(/^@/, "");
  return !!domain && e.endsWith(`@${domain}`);
}
