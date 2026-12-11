import "server-only";
import nodemailer, { type Transporter } from "nodemailer";
import { headers } from "next/headers";
import { q } from "./db";
import { partsFor } from "./catalog";

// Notifications sent when a customer submits a service call:
//   1. an email to the customer with their CSR number (SMTP – Gmail, Outlook/M365 or any mail server)
//   2. a message to the MQuest technical-support WhatsApp group (WhatsMate WhatsApp Gateway API)
// Both are optional: if the settings are missing, that channel is skipped and the request is still saved.

export type CallForNotify = {
  csr_no: string; email: string; org_name: string; address: string; site: string; department: string;
  contact_person: string; contact_phone: string; contact_method: string; service_type: string; system: string;
  equipment: string; fault: string; description: string; problem_started: string; equipment_location: string;
  system_down: boolean; install_date: string; install_details: string; feature_request: string; feature_reason: string;
  urgency: string; remarks: string; created_at: Date;
};

const TIMEOUT_MS = 8000;

/** Public address of the site, used for links in the email and WhatsApp message. */
export async function siteUrl(): Promise<string> {
  const fixed = process.env.SITE_URL?.replace(/\/+$/, "");
  if (fixed) return fixed;
  // Set automatically by Vercel – safer than trusting the request's Host header.
  if (process.env.VERCEL_PROJECT_PRODUCTION_URL) return `https://${process.env.VERCEL_PROJECT_PRODUCTION_URL}`;
  const h = await headers();
  const host = h.get("x-forwarded-host") ?? h.get("host") ?? "localhost:3000";
  const proto = h.get("x-forwarded-proto") ?? (host.startsWith("localhost") ? "http" : "https");
  return `${proto}://${host}`;
}

// ---------- shared ----------

const oneLine = (s: string) => s.replace(/[\u0000-\u001F\u007F]+/g, " ").trim();
// eslint-disable-next-line no-control-regex
const multiLine = (s: string) => s.replace(/[\u0000-\u0009\u000B-\u001F\u007F]/g, "").trim();
const sgTime = (d: Date) => d.toLocaleString("en-SG", { dateStyle: "medium", timeStyle: "short", timeZone: "Asia/Singapore" });
const isFaultType = (t: string) => t === "Fault / Repair" || t === "Preventive maintenance";

function requestLines(c: CallForNotify): [string, string][] {
  const rows: [string, string][] = [
    ["Service", c.service_type],
    ["System", c.system + (c.equipment && c.equipment !== "Not sure" ? ` · ${c.equipment}` : "")],
  ];
  if (c.fault) rows.push(["Problem", c.fault]);
  if (isFaultType(c.service_type)) rows.push(["System down", c.system_down ? "YES – not working at all" : "No – partly working"]);
  rows.push(["Urgency", c.urgency]);
  if (c.equipment_location) rows.push(["Equipment location", c.equipment_location]);
  if (c.problem_started) rows.push(["Started", c.problem_started.replace("T", " ")]);
  if (c.description) rows.push(["Customer says", c.description]);
  if (c.install_date) rows.push(["Installation date", c.install_date]);
  if (c.install_details) rows.push(["Installation details", c.install_details]);
  if (c.feature_request) rows.push(["Feature wanted", c.feature_request]);
  if (c.feature_reason) rows.push(["Why", c.feature_reason]);
  if (c.remarks) rows.push(["Remarks", c.remarks]);
  return rows;
}

async function record(csr: string, channel: "email" | "whatsapp", status: string) {
  const col = channel === "email" ? "email" : "whatsapp";
  await q(
    `UPDATE service_calls SET ${col}_status = $2, ${col}_sent_at = CASE WHEN $2 = 'sent' THEN now() ELSE ${col}_sent_at END WHERE csr_no = $1`,
    [csr, status.slice(0, 300)],
  );
}

// ---------- 1. Email to the customer ----------

export const emailConfigured = () => !!(process.env.SMTP_HOST && process.env.SMTP_USER && process.env.SMTP_PASS);

const esc = (s: string) => s.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;").replace(/'/g, "&#39;");

export function buildCsrEmail(c: CallForNotify, site: string) {
  const track = `${site}/track?csr=${encodeURIComponent(c.csr_no)}`;
  const again = `${site}/service-call?csr=${encodeURIComponent(c.csr_no)}`;
  const rows = [["Organisation", c.org_name], ["Contact", `${c.contact_person} · ${c.contact_phone}`], ...requestLines(c)];
  const subject = `Your MQuest service request – CSR ${c.csr_no}`;

  const text = [
    `Dear ${oneLine(c.contact_person)},`,
    "",
    `Thank you for contacting MQuest. We have received your service request.`,
    "",
    `Your CSR number: ${c.csr_no}`,
    `Submitted: ${sgTime(c.created_at)}`,
    "",
    ...rows.map(([k, v]) => `${k}: ${multiLine(v)}`),
    "",
    `Track this request: ${track}`,
    "",
    `Next time you need us, open ${again} , choose "Use my email & CSR No" and enter this email address and CSR number – your details will be filled in for you.`,
    "",
    "For emergencies please call 6377 2377.",
    "",
    "MQuest Pte Ltd – Technical Support",
    "8 Kaki Bukit Road 2, #03-01/02 Ruby Warehouse Complex, Singapore 417841",
  ].join("\n");

  const html = `<!doctype html><html><body style="margin:0;background:#F4F6FA;font-family:Arial,Helvetica,sans-serif;color:#0B1A2E">
<table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="background:#F4F6FA;padding:24px 12px"><tr><td align="center">
<table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="max-width:600px;background:#ffffff;border-radius:14px;overflow:hidden;border:1px solid #DDE3EC">
<tr><td style="background:#07111F;padding:22px 28px;color:#ffffff">
  <div style="font-size:20px;font-weight:bold">MQuest <span style="color:#22D3EE;font-size:12px;letter-spacing:2px">SERVICE SUPPORT</span></div>
</td></tr>
<tr><td style="padding:28px">
  <p style="margin:0 0 12px;font-size:16px">Dear ${esc(oneLine(c.contact_person))},</p>
  <p style="margin:0 0 20px;font-size:15px;line-height:1.5;color:#33475D">Thank you for contacting MQuest. We have received your service request and our service desk will be in touch.</p>
  <table role="presentation" cellpadding="0" cellspacing="0" style="background:#07111F;border-radius:10px;margin:0 0 22px"><tr><td style="padding:16px 22px">
    <div style="color:#8AA0BD;font-size:11px;letter-spacing:2px">YOUR CSR NUMBER</div>
    <div style="color:#22D3EE;font-size:28px;font-weight:bold;font-family:Consolas,Menlo,monospace;margin-top:4px">${esc(c.csr_no)}</div>
    <div style="color:#8AA0BD;font-size:12px;margin-top:4px">Submitted ${esc(sgTime(c.created_at))}</div>
  </td></tr></table>
  <table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="font-size:14px;border-collapse:collapse">
    ${rows.map(([k, v]) => `<tr><td style="padding:7px 12px 7px 0;color:#5B6B80;vertical-align:top;width:150px;border-bottom:1px solid #EEF1F5">${esc(k)}</td><td style="padding:7px 0;vertical-align:top;border-bottom:1px solid #EEF1F5;white-space:pre-wrap">${esc(multiLine(v))}</td></tr>`).join("")}
  </table>
  <p style="margin:24px 0 8px"><a href="${esc(track)}" style="display:inline-block;background:#FF6B2C;color:#050B16;text-decoration:none;font-weight:bold;padding:12px 20px;border-radius:10px">Track this request</a></p>
  <p style="margin:18px 0 0;font-size:14px;line-height:1.5;color:#33475D"><b>Need us again?</b> On the <a href="${esc(again)}" style="color:#0B5CAD">service call page</a>, choose <b>&ldquo;Use my email &amp; CSR No&rdquo;</b> and enter this email address and CSR number. Your details will be filled in for you.</p>
  <p style="margin:18px 0 0;font-size:14px;color:#33475D">Emergency? Call <b>6377 2377</b>.</p>
</td></tr>
<tr><td style="background:#F7F9FB;padding:16px 28px;font-size:12px;color:#5B6B80">MQuest Pte Ltd · 8 Kaki Bukit Road 2, #03-01/02 Ruby Warehouse Complex, Singapore 417841<br>You received this email because a service request was submitted with this address.</td></tr>
</table></td></tr></table></body></html>`;

  return { subject, text, html };
}

let transporter: Transporter | null = null;
function mailer() {
  if (!transporter) {
    const port = Number(process.env.SMTP_PORT || 465);
    const local = /^(localhost|127\.0\.0\.1)$/.test(process.env.SMTP_HOST ?? ""); // local test mail server only
    transporter = nodemailer.createTransport({
      host: process.env.SMTP_HOST,
      port,
      secure: port === 465, // 465 = TLS from the start; 587 = STARTTLS (required below)
      requireTLS: port !== 465 && !local,
      ignoreTLS: local,
      auth: { user: process.env.SMTP_USER, pass: process.env.SMTP_PASS },
      connectionTimeout: TIMEOUT_MS,
      greetingTimeout: TIMEOUT_MS,
      socketTimeout: TIMEOUT_MS,
      disableFileAccess: true,
      disableUrlAccess: true,
    });
  }
  return transporter;
}

export async function sendCsrEmail(c: CallForNotify, site: string): Promise<string> {
  if (!emailConfigured()) {
    await record(c.csr_no, "email", "skipped");
    return "skipped";
  }
  try {
    const { subject, text, html } = buildCsrEmail(c, site);
    const from = process.env.MAIL_FROM || `MQuest Service Support <${process.env.SMTP_USER}>`;
    await mailer().sendMail({
      from, to: c.email, subject, text, html,
      replyTo: process.env.MAIL_REPLY_TO || undefined,
      disableFileAccess: true, disableUrlAccess: true,
    });
    await record(c.csr_no, "email", "sent");
    return "sent";
  } catch (e) {
    const msg = `failed: ${e instanceof Error ? e.message : String(e)}`;
    console.error("CSR email", c.csr_no, msg);
    await record(c.csr_no, "email", msg);
    return msg;
  }
}

// ---------- 2. WhatsApp group alert (WhatsMate) ----------

export const whatsappConfigured = () =>
  !!(process.env.WHATSMATE_INSTANCE_ID && process.env.WHATSMATE_CLIENT_ID && process.env.WHATSMATE_CLIENT_SECRET &&
    process.env.WHATSMATE_GROUP_NAME && process.env.WHATSMATE_GROUP_ADMIN);

export function buildWhatsAppMessage(c: CallForNotify, site: string) {
  const L = (k: string, v: string) => `*${k}:* ${oneLine(v)}`;
  const isFault = isFaultType(c.service_type);
  const parts = isFault && c.fault ? partsFor([c.fault]).filter((p) => p.reason !== "Standard kit").map((p) => p.name) : [];
  const urgent = c.urgency.startsWith("Emergency") || (isFault && c.system_down);

  const lines = [
    `${urgent ? "🚨 *URGENT* – " : "🔔 "}*New Service Call · CSR ${c.csr_no}*`,
    `_${sgTime(c.created_at)}_`,
    "",
    "*CUSTOMER*",
    L("Organisation", c.org_name),
    L("Contact", `${c.contact_person} · ${c.contact_phone} (prefers ${c.contact_method})`),
    L("Email", c.email),
  ];
  if (c.address) lines.push(L("Address", c.address));
  if (c.site || c.department) lines.push(L("Site / Dept", [c.site, c.department].filter(Boolean).join(" · ")));
  lines.push("", "*REQUEST*");
  for (const [k, v] of requestLines(c)) {
    if (k === "Customer says" || k === "Installation details" || k === "Feature wanted" || k === "Why" || k === "Remarks") {
      lines.push(`*${k}:* ${multiLine(v).slice(0, 1500)}`);
    } else lines.push(L(k, v));
  }
  lines.push("", "*TO DO*");
  lines.push("• Assign an engineer and contact the customer");
  if (parts.length) lines.push(`• Bring: ${parts.join(", ")} (+ standard toolkit)`);
  if (c.service_type === "Installation") lines.push("• Confirm the installation date and site requirements");
  if (c.service_type === "Feature request") lines.push("• Review the feature request with the product team");
  lines.push("", `Open in staff portal: ${site}/staff/calls/${c.csr_no}`);
  return lines.join("\n");
}

export async function sendWhatsAppGroup(c: CallForNotify, site: string): Promise<string> {
  if (!whatsappConfigured()) {
    await record(c.csr_no, "whatsapp", "skipped");
    return "skipped";
  }
  const base = (process.env.WHATSMATE_API_BASE || "https://api.whatsmate.net").replace(/\/+$/, "");
  const url = `${base}/v3/whatsapp/group/text/message/${encodeURIComponent(process.env.WHATSMATE_INSTANCE_ID!)}`;
  try {
    const res = await fetch(url, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        "X-WM-CLIENT-ID": process.env.WHATSMATE_CLIENT_ID!,
        "X-WM-CLIENT-SECRET": process.env.WHATSMATE_CLIENT_SECRET!,
      },
      body: JSON.stringify({
        group_name: process.env.WHATSMATE_GROUP_NAME,
        group_admin: process.env.WHATSMATE_GROUP_ADMIN!.replace(/\D/g, ""), // country code + number, digits only
        message: buildWhatsAppMessage(c, site),
      }),
      signal: AbortSignal.timeout(TIMEOUT_MS),
    });
    const body = (await res.text()).slice(0, 200);
    if (!res.ok) throw new Error(`HTTP ${res.status} ${body}`);
    await record(c.csr_no, "whatsapp", "sent");
    return "sent";
  } catch (e) {
    const msg = `failed: ${e instanceof Error ? e.message : String(e)}`;
    console.error("WhatsApp group", c.csr_no, msg);
    await record(c.csr_no, "whatsapp", msg);
    return msg;
  }
}

/** Sends both notifications in parallel; never throws. */
export async function notifyNewCall(csr: string) {
  const rows = await q<CallForNotify>(`SELECT * FROM service_calls WHERE csr_no = $1`, [csr]);
  const c = rows[0];
  if (!c) return { email: "failed: not found", whatsapp: "failed: not found" };
  const site = await siteUrl();
  const [email, whatsapp] = await Promise.all([sendCsrEmail(c, site), sendWhatsAppGroup(c, site)]);
  return { email, whatsapp };
}
