import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { staffPage } from "@/lib/staff-guard";
import { StaffShell } from "@/components/StaffShell";
import { StatusBadge } from "@/components/StatusBadge";
import { CallUpdater } from "@/components/staff/CallUpdater";
import { NotifyStatus } from "@/components/staff/NotifyStatus";
import { ReportForm } from "@/components/staff/ReportForm";
import { Icon } from "@/components/icons";
import { getCall, getReport } from "@/lib/data";
import { csrRe } from "@/lib/validation";

export const metadata: Metadata = { title: "Service call", robots: { index: false } };

export default async function CallPage({ params }: { params: Promise<{ csr: string }> }) {
  const { csr } = await params;
  if (!csrRe.test(csr)) notFound();
  const user = await staffPage(`/staff/calls/${csr}`);
  const call = await getCall(csr);
  if (!call) notFound();
  const report = await getReport(call.id);
  const when = call.created_at.toLocaleString("en-SG", { dateStyle: "medium", timeStyle: "short", timeZone: "Asia/Singapore" });

  const rows: [string, string][] = [
    ["Organisation", call.org_name],
    ["Address", call.address],
    ["Site / location", call.site],
    ["Department", call.department],
    ["Contact", `${call.contact_person} · ${call.contact_phone} (prefers ${call.contact_method})`],
    ["Email", `${call.email}${call.signed_in_google ? " ✓ Google verified" : ""}`],
    ["Service", call.service_type],
    ["System", `${call.system}${call.equipment !== "Not sure" ? " · " + call.equipment : ""}`],
    ["Equipment location", call.equipment_location],
    ["Problem", call.fault],
    ["Description", call.description],
    ["Started", call.problem_started.replace("T", " ")],
    ["System down", call.service_type === "Installation" || call.service_type === "Feature request" ? "" : call.system_down ? "Yes" : "No"],
    ["Install date", call.install_date],
    ["Install details", call.install_details],
    ["Feature wanted", call.feature_request],
    ["Why", call.feature_reason],
    ["Urgency", call.urgency],
    ["Remarks", call.remarks],
    ["Contract", call.contract_type ? `${call.contract_type} · ${call.response_hours}h response` : "Not a listed customer"],
  ];

  return (
    <StaffShell user={user} active="/staff">
      <main className="mx-auto max-w-[1400px] px-4 py-6 sm:px-8 sm:py-8">
        <Link href="/staff" className="inline-flex items-center gap-2 text-sm font-medium text-slate-600 hover:text-navy-900"><Icon.ArrowLeft size={16} /> All service calls</Link>
        <div className="mt-4 flex flex-wrap items-center justify-between gap-4">
          <div>
            <div className="flex flex-wrap items-center gap-3">
              <h1 className="font-mono text-2xl font-semibold text-navy-900 sm:text-3xl">CSR {call.csr_no}</h1>
              <StatusBadge status={call.status} />
              {call.system_down && call.status !== "Completed" && <span className="rounded bg-red-100 px-2 py-1 text-xs font-bold text-red-700">SYSTEM DOWN</span>}
            </div>
            <p className="mt-1 text-slate-600">{call.org_name} · reported {when}</p>
            <Link href={`/staff/templates?q=${encodeURIComponent(call.email)}`} className="mt-2 inline-flex items-center gap-1.5 text-sm font-semibold text-navy-700 hover:underline">
              <Icon.History size={15} /> View this customer&apos;s saved template
            </Link>
          </div>
        </div>

        <div className="mt-6 grid gap-6 xl:grid-cols-[380px_minmax(0,1fr)]">
          <div className="space-y-6">
            <CallUpdater key={`${call.status}|${call.assigned_engineer}`} csr={call.csr_no} status={call.status} engineer={call.assigned_engineer} />
            <NotifyStatus csr={call.csr_no} items={[
              { channel: "email", label: `CSR email to ${call.email}`, status: call.email_status ?? "", sentAt: call.email_sent_at?.toISOString() ?? null },
              { channel: "whatsapp", label: "WhatsApp group alert", status: call.whatsapp_status ?? "", sentAt: call.whatsapp_sent_at?.toISOString() ?? null },
            ]} />
            <section className="scard p-6">
              <h2 className="font-display text-lg font-semibold">From the customer</h2>
              <dl className="mt-4 space-y-3 text-sm">
                {rows.filter(([, v]) => v).map(([k, v]) => (
                  <div key={k} className="grid grid-cols-[minmax(96px,120px)_1fr] gap-3">
                    <dt className="text-slate-500">{k}</dt>
                    <dd className="whitespace-pre-wrap break-words font-medium text-slate-900">{v}</dd>
                  </div>
                ))}
              </dl>
            </section>
          </div>
          <ReportForm
            csr={call.csr_no}
            defaults={{
              engineer: report?.engineer || call.assigned_engineer,
              system: report?.system || call.system,
              faults: report?.faults ?? (call.fault ? [call.fault] : []),
              actions: report?.actions ?? [],
              dateStart: report?.date_start ?? "",
              timeStart: report?.time_start ?? "",
              dateEnd: report?.date_end ?? "",
              timeEnd: report?.time_end ?? "",
              equipmentType: report?.equipment_type ?? (call.equipment !== "Not sure" ? call.equipment : ""),
              model: report?.model ?? "",
              serialNo: report?.serial_no ?? "",
              installLocation: report?.install_location || call.equipment_location,
              parts: report?.parts ?? null,
              outcome: report?.outcome ?? "Completed",
              chargeable: report?.chargeable ?? call.contract_type === "Ad-hoc / chargeable",
              staffRemarks: report?.staff_remarks ?? "",
              rating: report?.rating ?? null,
              customerRemarks: report?.customer_remarks ?? "",
              signature: report?.signature_png ?? "",
              isDraft: report?.is_draft ?? true,
              submittedBy: report?.submitted_by ?? "",
              updatedAt: report?.updated_at?.toISOString() ?? null,
            }}
          />
        </div>
      </main>
    </StaffShell>
  );
}
