"use server";

import { revalidatePath } from "next/cache";
import { requireStaff, signOut } from "@/auth";
import { q, pool } from "@/lib/db";
import { audit, clean } from "@/lib/security";
import { updateCallSchema, reportSchema, firstError, type ReportInput } from "@/lib/validation";
import { z } from "zod";
import { sendCsrEmail, sendWhatsAppGroup, siteUrl, type CallForNotify } from "@/lib/notify";

export async function updateCall(input: { csr: string; status: string; engineer: string }) {
  const user = await requireStaff();
  const p = updateCallSchema.safeParse(input);
  if (!p.success) return { ok: false as const, error: firstError(p.error).message };
  const rows = await q(`UPDATE service_calls SET status = $2, assigned_engineer = $3, updated_at = now() WHERE csr_no = $1 RETURNING id`, [
    p.data.csr, p.data.status, p.data.engineer,
  ]);
  if (!rows.length) return { ok: false as const, error: "Service call not found" };
  await audit(user.email, "update_call", p.data.csr, `status=${p.data.status}; engineer=${p.data.engineer}`);
  revalidatePath("/staff");
  return { ok: true as const };
}

export async function saveReport(input: ReportInput) {
  const user = await requireStaff();
  const p = reportSchema.safeParse(input);
  if (!p.success) return { ok: false as const, error: firstError(p.error).message };
  const v = p.data;
  if (!v.isDraft && !v.signature) return { ok: false as const, error: "Please get the customer's signature before submitting." };
  if (!v.isDraft && v.faults.length === 0) return { ok: false as const, error: "Please tick at least one fault." };

  const client = await pool().connect();
  try {
    await client.query("BEGIN");
    const call = await client.query<{ id: number }>(`SELECT id FROM service_calls WHERE csr_no = $1 FOR UPDATE`, [v.csr]);
    if (!call.rows[0]) throw new Error("not found");
    const id = call.rows[0].id;
    const parts = v.parts.map((x) => ({ name: clean(x.name), reason: clean(x.reason), used: x.used }));
    await client.query(
      `INSERT INTO service_reports (service_call_id, engineer, date_start, time_start, date_end, time_end, system, faults, actions, equipment_type,
         model, serial_no, install_location, parts, outcome, chargeable, staff_remarks, rating, customer_remarks, signature_png, submitted_by, is_draft)
       VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10,$11,$12,$13,$14,$15,$16,$17,$18,$19,$20,$21,$22)
       ON CONFLICT (service_call_id) DO UPDATE SET engineer=EXCLUDED.engineer, date_start=EXCLUDED.date_start, time_start=EXCLUDED.time_start,
         date_end=EXCLUDED.date_end, time_end=EXCLUDED.time_end, system=EXCLUDED.system, faults=EXCLUDED.faults, actions=EXCLUDED.actions,
         equipment_type=EXCLUDED.equipment_type, model=EXCLUDED.model, serial_no=EXCLUDED.serial_no, install_location=EXCLUDED.install_location,
         parts=EXCLUDED.parts, outcome=EXCLUDED.outcome, chargeable=EXCLUDED.chargeable, staff_remarks=EXCLUDED.staff_remarks, rating=EXCLUDED.rating,
         customer_remarks=EXCLUDED.customer_remarks, signature_png=EXCLUDED.signature_png, submitted_by=EXCLUDED.submitted_by,
         is_draft=EXCLUDED.is_draft, updated_at=now()`,
      [id, v.engineer, v.dateStart, v.timeStart, v.dateEnd, v.timeEnd, v.system, v.faults, v.actions, v.equipmentType, clean(v.model),
        clean(v.serialNo), clean(v.installLocation), JSON.stringify(parts), v.outcome, v.chargeable, clean(v.staffRemarks), v.rating,
        clean(v.customerRemarks), v.signature, user.email, v.isDraft],
    );
    if (!v.isDraft) {
      const status = v.outcome === "Completed" ? "Completed" : v.outcome;
      await client.query(`UPDATE service_calls SET status = $2, assigned_engineer = $3, updated_at = now() WHERE id = $1`, [id, status, v.engineer]);
    } else {
      await client.query(
        `UPDATE service_calls SET status = CASE WHEN status IN ('New','Assigned') THEN 'In progress' ELSE status END,
           assigned_engineer = CASE WHEN assigned_engineer = '' THEN $2 ELSE assigned_engineer END, updated_at = now() WHERE id = $1`,
        [id, v.engineer],
      );
    }
    await client.query("COMMIT");
  } catch (e) {
    await client.query("ROLLBACK");
    console.error("saveReport failed", e);
    return { ok: false as const, error: "Could not save the report. Please try again." };
  } finally {
    client.release();
  }
  await audit(user.email, v.isDraft ? "save_report_draft" : "submit_report", v.csr);
  revalidatePath("/staff");
  revalidatePath(`/staff/calls/${v.csr}`);
  return { ok: true as const };
}

const customerSchema = z.object({
  id: z.number().int().positive().nullable(),
  name: z.string().trim().min(2).max(200),
  address: z.string().trim().max(300),
  unit_no: z.string().trim().max(60),
  postal_code: z.string().trim().regex(/^\d{0,6}$/, "Postal code must be up to 6 digits"),
  site: z.string().trim().max(200),
  department: z.string().trim().max(120),
  contact_person: z.string().trim().max(120),
  contact_phone: z.string().trim().max(20),
  contract_type: z.enum(["Warranty", "Maintenance contract", "Ad-hoc / chargeable"]),
  response_hours: z.number().int().min(1).max(168),
});

export async function saveCustomer(input: z.input<typeof customerSchema>) {
  const user = await requireStaff();
  const p = customerSchema.safeParse(input);
  if (!p.success) return { ok: false as const, error: firstError(p.error).message };
  const c = p.data;
  const vals = [c.name, c.address, c.unit_no, c.postal_code, c.site, c.department, c.contact_person, c.contact_phone, c.contract_type, c.response_hours].map(
    (x) => (typeof x === "string" ? clean(x) : x),
  );
  try {
    if (c.id) {
      await q(
        `UPDATE customers SET name=$2, address=$3, unit_no=$4, postal_code=$5, site=$6, department=$7, contact_person=$8, contact_phone=$9,
           contract_type=$10, response_hours=$11, updated_at=now() WHERE id=$1`,
        [c.id, ...vals],
      );
    } else {
      await q(
        `INSERT INTO customers (name, address, unit_no, postal_code, site, department, contact_person, contact_phone, contract_type, response_hours)
         VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10)`,
        vals,
      );
    }
  } catch {
    return { ok: false as const, error: "Could not save – is the organisation name already used?" };
  }
  await audit(user.email, c.id ? "update_customer" : "add_customer", c.name);
  revalidatePath("/staff/customers");
  return { ok: true as const };
}

export async function staffSignOut() {
  await signOut({ redirectTo: "/" });
}

/** Staff: send the CSR email or the WhatsApp group alert again for one call. */
export async function resendNotification(csr: string, channel: "email" | "whatsapp") {
  const user = await requireStaff();
  if (!/^\d{6}-\d{1,5}$/.test(csr) || (channel !== "email" && channel !== "whatsapp")) return { ok: false as const, error: "Invalid request" };
  const rows = await q<CallForNotify>(`SELECT * FROM service_calls WHERE csr_no = $1`, [csr]);
  if (!rows[0]) return { ok: false as const, error: "Service call not found" };
  const site = await siteUrl();
  const status = channel === "email" ? await sendCsrEmail(rows[0], site) : await sendWhatsAppGroup(rows[0], site);
  await audit(user.email, `resend_${channel}`, csr, status);
  revalidatePath(`/staff/calls/${csr}`);
  return status === "sent" ? { ok: true as const } : { ok: false as const, error: status === "skipped" ? "Not set up yet – add the settings in Vercel (see README)." : status };
}
