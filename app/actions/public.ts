"use server";

import { auth, currentUser } from "@/auth";
import { q, pool } from "@/lib/db";
import { rateLimit, clientIp, clean } from "@/lib/security";
import { notifyNewCall } from "@/lib/notify";
import { serviceCallSchema, trackSchema, firstError, csrRe, type ServiceCallInput } from "@/lib/validation";

export type Template = {
  email: string;
  customerId: number | null;
  orgName: string;
  address: string;
  site: string;
  department: string;
  contactPerson: string;
  contactPhone: string;
  contactMethod: string;
  lastSystem: string;
  lastEquipment: string;
  lastLocation: string;
  submissions: number;
  updatedAt: string;
};

type ProfileRow = {
  email: string; customer_id: number | null; org_name: string; address: string; site: string; department: string;
  contact_person: string; contact_phone: string; contact_method: string; last_system: string; last_equipment: string;
  last_location: string; submissions: number; updated_at: Date;
};

const toTemplate = (r: ProfileRow): Template => ({
  email: r.email, customerId: r.customer_id, orgName: r.org_name, address: r.address, site: r.site, department: r.department,
  contactPerson: r.contact_person, contactPhone: r.contact_phone, contactMethod: r.contact_method, lastSystem: r.last_system,
  lastEquipment: r.last_equipment, lastLocation: r.last_location, submissions: r.submissions, updatedAt: r.updated_at.toISOString(),
});

async function profileFor(email: string): Promise<Template | null> {
  const rows = await q<ProfileRow>(`SELECT * FROM customer_profiles WHERE email = $1`, [email.toLowerCase()]);
  return rows[0] ? toTemplate(rows[0]) : null;
}

/** Returning customer signed in with Google: their saved details. */
export async function loadMyTemplate(): Promise<{ ok: true; template: Template | null; email: string } | { ok: false; error: string }> {
  const session = await auth();
  const email = session?.user?.email;
  if (!email) return { ok: false, error: "Please sign in with Google first." };
  return { ok: true, email, template: await profileFor(email) };
}

/** Staff logging a phone call: load any customer's saved template by email. */
export async function staffLoadTemplate(emailRaw: string): Promise<{ ok: true; template: Template } | { ok: false; error: string }> {
  const user = await currentUser();
  if (user?.role !== "staff") return { ok: false, error: "Not authorised" };
  const email = String(emailRaw ?? "").trim().toLowerCase().slice(0, 254);
  const t = email ? await profileFor(email) : null;
  return t ? { ok: true, template: t } : { ok: false, error: "No saved template for that email yet." };
}

/**
 * Returning customer without Google: proves it is their template by giving
 * the email AND one of their previous CSR numbers (sent to them by email).
 */
export async function loadTemplateByCsr(emailRaw: string, csrRaw: string): Promise<{ ok: true; template: Template } | { ok: false; error: string }> {
  const email = String(emailRaw ?? "").trim().toLowerCase().slice(0, 254);
  const csr = String(csrRaw ?? "").trim();
  if (!(await rateLimit("template", await clientIp(), 8, 15 * 60))) return { ok: false, error: "Too many attempts. Please try again in 15 minutes." };
  const generic = { ok: false as const, error: "We couldn't find a past request with that email and CSR number." };
  if (!csrRe.test(csr) || !email.includes("@")) return generic;
  const match = await q(`SELECT 1 FROM service_calls WHERE lower(email) = $1 AND csr_no = $2`, [email, csr]);
  if (!match.length) return generic;
  const t = await profileFor(email);
  return t ? { ok: true, template: t } : generic;
}

function sgPeriod(d = new Date()) {
  const parts = new Intl.DateTimeFormat("en-CA", { timeZone: "Asia/Singapore", year: "numeric", month: "2-digit" }).formatToParts(d);
  return `${parts.find((p) => p.type === "year")!.value}${parts.find((p) => p.type === "month")!.value}`;
}

export type SubmitResult =
  | { ok: true; csr: string; emailed: boolean }
  | { ok: false; error: string; field?: string };

export async function submitServiceCall(input: ServiceCallInput): Promise<SubmitResult> {
  if (input && typeof input === "object" && (input as { website?: string }).website) {
    return { ok: true, csr: "000000-0", emailed: false }; // honeypot hit: pretend success, store nothing
  }
  const ip = await clientIp();
  if (!(await rateLimit("submit", ip, 6, 10 * 60))) return { ok: false, error: "Too many requests from your network. Please wait a few minutes or call 6377 2377." };

  const parsed = serviceCallSchema.safeParse(input);
  if (!parsed.success) { const fe = firstError(parsed.error); return { ok: false, error: fe.message, field: fe.field }; }
  const v = parsed.data;
  const s = (x: string) => clean(x);

  const session = await auth();
  const signedInGoogle = !!session?.user?.email && session.user.email.toLowerCase() === v.email;

  let customerId: number | null = null;
  if (v.customerId) {
    const c = await q<{ id: number }>(`SELECT id FROM customers WHERE id = $1 AND active`, [v.customerId]);
    customerId = c[0]?.id ?? null;
  }

  const period = sgPeriod();
  const client = await pool().connect();
  let csr = "";
  try {
    await client.query("BEGIN");
    const n = await client.query<{ last_no: number }>(
      `INSERT INTO csr_counters (period, last_no) VALUES ($1, 1)
       ON CONFLICT (period) DO UPDATE SET last_no = csr_counters.last_no + 1 RETURNING last_no`,
      [period],
    );
    csr = `${period}-${n.rows[0].last_no}`;
    await client.query(
      `INSERT INTO service_calls (csr_no, email, signed_in_google, customer_id, org_name, address, site, department, contact_person, contact_phone,
         contact_method, service_type, system, equipment, fault, description, problem_started, equipment_location, system_down,
         install_date, install_details, feature_request, feature_reason, urgency, remarks)
       VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10,$11,$12,$13,$14,$15,$16,$17,$18,$19,$20,$21,$22,$23,$24,$25)`,
      [csr, v.email, signedInGoogle, customerId, s(v.orgName), s(v.address), s(v.site), s(v.department), s(v.contactPerson), s(v.contactPhone),
        v.contactMethod, v.serviceType, v.system, v.equipment, v.fault, s(v.description), s(v.problemStarted), s(v.equipmentLocation), v.systemDown,
        s(v.installDate), s(v.installDetails), s(v.featureRequest), s(v.featureReason), v.urgency, s(v.remarks)],
    );
    // Update the customer's re-usable template with what they just sent.
    await client.query(
      `INSERT INTO customer_profiles (email, customer_id, org_name, address, site, department, contact_person, contact_phone, contact_method,
         last_system, last_equipment, last_location, submissions)
       VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10,$11,$12,1)
       ON CONFLICT (email) DO UPDATE SET customer_id = EXCLUDED.customer_id, org_name = EXCLUDED.org_name, address = EXCLUDED.address,
         site = EXCLUDED.site, department = EXCLUDED.department, contact_person = EXCLUDED.contact_person, contact_phone = EXCLUDED.contact_phone,
         contact_method = EXCLUDED.contact_method, last_system = EXCLUDED.last_system, last_equipment = EXCLUDED.last_equipment,
         last_location = EXCLUDED.last_location, submissions = customer_profiles.submissions + 1, updated_at = now()`,
      [v.email, customerId, s(v.orgName), s(v.address), s(v.site), s(v.department), s(v.contactPerson), s(v.contactPhone), v.contactMethod,
        v.system, v.equipment, s(v.equipmentLocation)],
    );
    await client.query("COMMIT");
  } catch (e) {
    await client.query("ROLLBACK");
    console.error("submitServiceCall failed", e);
    return { ok: false, error: "Sorry, we couldn't save your request. Please try again or call 6377 2377." };
  } finally {
    client.release();
  }

  // The request is saved. Now email the CSR to the customer and alert the WhatsApp group.
  // A failure here never loses the request: it is recorded and staff can resend from the staff portal.
  let emailed = false;
  try {
    const n = await notifyNewCall(csr);
    emailed = n.email === "sent";
  } catch (e) {
    console.error("notifyNewCall failed", csr, e);
  }
  return { ok: true, csr, emailed };
}

export type TrackResult = {
  csr: string; status: string; createdAt: string; updatedAt: string; orgName: string; serviceType: string; system: string;
  fault: string; engineer: string; outcome: string | null;
};

export async function trackRequest(csrRaw: string, emailRaw: string): Promise<{ ok: true; result: TrackResult } | { ok: false; error: string }> {
  if (!(await rateLimit("track", await clientIp(), 20, 15 * 60))) return { ok: false, error: "Too many lookups. Please try again in 15 minutes." };
  const parsed = trackSchema.safeParse({ csr: csrRaw, email: emailRaw });
  if (!parsed.success) return { ok: false, error: firstError(parsed.error).message };
  const rows = await q<{
    csr_no: string; status: string; created_at: Date; updated_at: Date; org_name: string; service_type: string; system: string;
    fault: string; assigned_engineer: string; outcome: string | null; is_draft: boolean | null;
  }>(
    `SELECT c.csr_no, c.status, c.created_at, c.updated_at, c.org_name, c.service_type, c.system, c.fault, c.assigned_engineer, r.outcome, r.is_draft
       FROM service_calls c LEFT JOIN service_reports r ON r.service_call_id = c.id
      WHERE c.csr_no = $1 AND lower(c.email) = $2`,
    [parsed.data.csr, parsed.data.email],
  );
  const r = rows[0];
  if (!r) return { ok: false, error: "No request found for that CSR number and email." };
  return {
    ok: true,
    result: {
      csr: r.csr_no, status: r.status, createdAt: r.created_at.toISOString(), updatedAt: r.updated_at.toISOString(), orgName: r.org_name,
      serviceType: r.service_type, system: r.system, fault: r.fault, engineer: r.assigned_engineer,
      outcome: r.is_draft === false ? r.outcome : null,
    },
  };
}
