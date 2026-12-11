import "server-only";
import { q } from "./db";

export type CustomerRow = {
  id: number; name: string; address: string; unit_no: string; postal_code: string; site: string; department: string;
  contact_person: string; contact_phone: string; contract_type: string; response_hours: number;
};

/** Public organisation info used for auto-fill (no personal contact details). */
export async function publicCustomers() {
  const rows = await q<CustomerRow>(`SELECT * FROM customers WHERE active ORDER BY name`);
  return rows.map((c) => ({
    id: c.id,
    name: c.name,
    address: [c.address, c.unit_no].filter(Boolean).join(", ") + (c.postal_code ? `, Singapore ${c.postal_code}` : ""),
    site: c.site,
    department: c.department,
  }));
}
export type PublicCustomer = Awaited<ReturnType<typeof publicCustomers>>[number];

/** Escapes % _ \ so a search term is matched literally in ILIKE. */
function likePattern(term: string) {
  return `%${term.replace(/[\\%_]/g, (m) => "\\" + m)}%`;
}

/** Real counts for the public home page. */
export async function publicStats() {
  const [r] = await q<{ total: number; completed: number; orgs: number }>(
    `SELECT count(*)::int AS total,
            count(*) FILTER (WHERE status = 'Completed')::int AS completed,
            (SELECT count(*)::int FROM customers WHERE active) AS orgs
       FROM service_calls`,
  );
  return r;
}

export type TemplateRow = {
  email: string; customer_id: number | null; org_name: string; address: string; site: string; department: string;
  contact_person: string; contact_phone: string; contact_method: string; last_system: string; last_equipment: string;
  last_location: string; submissions: number; created_at: Date; updated_at: Date; last_csr: string | null; open_calls: number;
};

/** Every customer's saved template – the details they submitted most recently. */
export async function listTemplates(search = "") {
  const params: unknown[] = [];
  let where = "";
  if (search) {
    params.push(likePattern(search));
    where = `WHERE p.email ILIKE $1 OR p.org_name ILIKE $1 OR p.contact_person ILIKE $1 OR p.contact_phone ILIKE $1`;
  }
  return q<TemplateRow>(
    `SELECT p.*,
            (SELECT c.csr_no FROM service_calls c WHERE lower(c.email) = p.email ORDER BY c.created_at DESC LIMIT 1) AS last_csr,
            (SELECT count(*)::int FROM service_calls c WHERE lower(c.email) = p.email AND c.status NOT IN ('Completed','Cancelled')) AS open_calls
       FROM customer_profiles p ${where}
      ORDER BY p.updated_at DESC LIMIT 500`,
    params,
  );
}

export async function allCustomers() {
  return q<CustomerRow>(`SELECT * FROM customers ORDER BY name`);
}

export type CallRow = {
  id: number; csr_no: string; email: string; signed_in_google: boolean; customer_id: number | null; org_name: string; address: string;
  site: string; department: string; contact_person: string; contact_phone: string; contact_method: string; service_type: string;
  system: string; equipment: string; fault: string; description: string; problem_started: string; equipment_location: string;
  system_down: boolean; install_date: string; install_details: string; feature_request: string; feature_reason: string;
  urgency: string; remarks: string; status: string; assigned_engineer: string; created_at: Date; updated_at: Date;
  email_status?: string; email_sent_at?: Date | null; whatsapp_status?: string; whatsapp_sent_at?: Date | null;
  contract_type?: string | null; response_hours?: number | null;
  report_outcome?: string | null; report_rating?: number | null; report_draft?: boolean | null;
};

export async function listCalls(opts: { search?: string; status?: string } = {}) {
  const params: unknown[] = [];
  const where: string[] = [];
  if (opts.search) {
    params.push(likePattern(opts.search));
    where.push(`(c.csr_no ILIKE $${params.length} OR c.org_name ILIKE $${params.length} OR c.fault ILIKE $${params.length} OR c.contact_person ILIKE $${params.length} OR c.system ILIKE $${params.length} OR c.email ILIKE $${params.length})`);
  }
  if (opts.status === "Open") where.push(`c.status NOT IN ('Completed','Cancelled')`);
  else if (opts.status) {
    params.push(opts.status);
    where.push(`c.status = $${params.length}`);
  }
  return q<CallRow>(
    `SELECT c.*, cu.contract_type, cu.response_hours, r.outcome AS report_outcome, r.rating AS report_rating, r.is_draft AS report_draft
       FROM service_calls c
       LEFT JOIN customers cu ON cu.id = c.customer_id
       LEFT JOIN service_reports r ON r.service_call_id = c.id
      ${where.length ? "WHERE " + where.join(" AND ") : ""}
      ORDER BY c.created_at DESC LIMIT 500`,
    params,
  );
}

export async function getCall(csr: string) {
  const rows = await q<CallRow>(
    `SELECT c.*, cu.contract_type, cu.response_hours FROM service_calls c LEFT JOIN customers cu ON cu.id = c.customer_id WHERE c.csr_no = $1`,
    [csr],
  );
  return rows[0] ?? null;
}

export type ReportRow = {
  id: number; service_call_id: number; engineer: string; date_start: string; time_start: string; date_end: string; time_end: string;
  system: string; faults: string[]; actions: string[]; equipment_type: string; model: string; serial_no: string; install_location: string;
  parts: { name: string; reason: string; used: boolean }[]; outcome: string; chargeable: boolean; staff_remarks: string;
  rating: number | null; customer_remarks: string; signature_png: string; submitted_by: string; is_draft: boolean;
  created_at: Date; updated_at: Date;
};

export async function getReport(callId: number) {
  const rows = await q<ReportRow>(`SELECT * FROM service_reports WHERE service_call_id = $1`, [callId]);
  return rows[0] ?? null;
}

export async function dashboardStats() {
  const [counts] = await q<{ open: number; down: number; spares: number; total: number; month: number; rating: number | null }>(
    `SELECT
       count(*) FILTER (WHERE status NOT IN ('Completed','Cancelled'))::int AS open,
       count(*) FILTER (WHERE system_down AND status NOT IN ('Completed','Cancelled'))::int AS down,
       count(*) FILTER (WHERE status = 'Pending spares')::int AS spares,
       count(*)::int AS total,
       -- start of the current month in Singapore time (converted back to a real timestamp)
       count(*) FILTER (WHERE created_at >= (date_trunc('month', now() AT TIME ZONE 'Asia/Singapore') AT TIME ZONE 'Asia/Singapore'))::int AS month,
       (SELECT round(avg(rating)::numeric, 1)::float FROM service_reports WHERE rating IS NOT NULL AND NOT is_draft) AS rating
     FROM service_calls`,
  );
  const faults = await q<{ fault: string; n: number }>(
    `SELECT fault, count(*)::int AS n FROM service_calls WHERE fault <> '' GROUP BY fault ORDER BY n DESC, fault LIMIT 5`,
  );
  const systems = await q<{ system: string; n: number }>(
    `SELECT system, count(*)::int AS n FROM service_calls GROUP BY system ORDER BY n DESC LIMIT 7`,
  );
  return { ...counts, faults, systems };
}

export async function exportRows() {
  return q<CallRow & ReportRow & { r_system: string; r_install_location: string }>(
    `SELECT c.*, r.engineer, r.date_start, r.time_start, r.date_end, r.time_end, r.system AS r_system, r.faults, r.actions, r.equipment_type,
            r.model, r.serial_no, r.install_location AS r_install_location, r.parts, r.outcome, r.chargeable, r.staff_remarks, r.rating,
            r.customer_remarks, r.is_draft, r.submitted_by
       FROM service_calls c LEFT JOIN service_reports r ON r.service_call_id = c.id
      ORDER BY c.created_at DESC`,
  );
}
