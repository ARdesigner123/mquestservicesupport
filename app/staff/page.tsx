import type { Metadata } from "next";
import Link from "next/link";
import { staffPage } from "@/lib/staff-guard";
import { StaffShell } from "@/components/StaffShell";
import { StatusBadge } from "@/components/StatusBadge";
import { Icon } from "@/components/icons";
import { dashboardStats, listCalls, type CallRow } from "@/lib/data";
import { STATUSES } from "@/lib/catalog";

export const metadata: Metadata = { title: "Staff dashboard", robots: { index: false } };

const FILTERS = ["All", "Open", ...STATUSES.filter((s) => s !== "Cancelled")];

export default async function StaffDashboard({ searchParams }: { searchParams: Promise<{ q?: string; status?: string }> }) {
  const user = await staffPage("/staff");
  const sp = await searchParams;
  const search = (sp.q ?? "").slice(0, 80);
  const status = sp.status && FILTERS.includes(sp.status) && sp.status !== "All" ? sp.status : "";
  const [stats, calls] = await Promise.all([dashboardStats(), listCalls({ search, status })]);
  const maxFault = Math.max(1, ...stats.faults.map((f) => f.n));
  const fmt = (d: Date) => d.toLocaleDateString("en-SG", { day: "2-digit", month: "short", year: "numeric", timeZone: "Asia/Singapore" });
  const time = (d: Date) => d.toLocaleTimeString("en-SG", { hour: "2-digit", minute: "2-digit", timeZone: "Asia/Singapore" });
  const href = (s: string) => {
    const p = new URLSearchParams();
    if (search) p.set("q", search);
    if (s !== "All") p.set("status", s);
    const qs = p.toString();
    return qs ? `/staff?${qs}` : "/staff";
  };

  return (
    <StaffShell user={user} active="/staff">
      <main className="mx-auto flex max-w-[1400px] flex-col gap-6 px-4 py-6 sm:px-8 sm:py-8">
        <div className="flex flex-wrap items-end justify-between gap-4">
          <div>
            <span className="tag text-navy-700">Service desk</span>
            <h1 className="mt-1 font-display text-2xl font-bold tracking-tight sm:text-3xl">Service calls</h1>
            <p className="mt-1 text-[15px] text-slate-600">Every form a customer submits lands here instantly.</p>
          </div>
          <div className="flex flex-wrap gap-2">
            <a href="/staff/export" className="inline-flex min-h-11 items-center gap-2 rounded-xl border border-slate-300 bg-white px-4 font-semibold text-slate-800 transition hover:border-slate-400">
              <Icon.Download size={18} /> Export .xlsx
            </a>
            <Link href="/service-call" className="inline-flex min-h-11 items-center gap-2 rounded-xl bg-signal px-4 font-semibold text-ink transition hover:bg-[#ff7d45]">
              <Icon.Plus size={18} /> Log a phone call
            </Link>
          </div>
        </div>

        <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 sm:gap-4 lg:grid-cols-5">
          {[
            { k: "Open calls", v: stats.open, c: "text-navy-900", I: Icon.Clock },
            { k: "System down", v: stats.down, c: "text-red-700", I: Icon.Alert },
            { k: "Pending spares", v: stats.spares, c: "text-amber-700", I: Icon.Wrench },
            { k: "This month", v: stats.month, c: "text-navy-900", I: Icon.List },
            { k: "Avg. rating", v: stats.rating ?? "–", c: "text-navy-900", I: Icon.Star, suffix: stats.rating ? " / 5" : "" },
          ].map(({ k, v, c, I, suffix }) => (
            <div key={k} className="scard p-4 sm:p-5">
              <div className="flex items-center justify-between text-sm font-medium text-slate-600">{k}<I size={18} className="text-slate-400" /></div>
              <div className={`mt-2 font-display text-[28px] font-bold leading-none sm:text-[34px] ${c}`}>
                {v}<span className="text-base font-medium text-slate-500">{suffix}</span>
              </div>
            </div>
          ))}
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <form className="flex min-w-0 flex-1 basis-72 items-center gap-2" role="search">
            {status && <input type="hidden" name="status" value={status} />}
            <label htmlFor="q" className="sr-only">Search</label>
            <div className="relative min-w-0 flex-1">
              <Icon.Search size={18} className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" />
              <input id="q" name="q" defaultValue={search} placeholder="Search CSR No, customer, fault, contact…" className="sfield !pl-10" maxLength={80} />
            </div>
            <button className="min-h-11 rounded-lg bg-navy-900 px-4 font-semibold text-white">Search</button>
          </form>
          <div className="-mx-4 flex gap-1.5 overflow-x-auto px-4 pb-1 [scrollbar-width:none] sm:mx-0 sm:flex-wrap sm:overflow-visible sm:px-0 sm:pb-0">
            {FILTERS.map((f) => (
              <Link key={f} href={href(f)} aria-current={(status || "All") === f ? "page" : undefined} className="schip !min-h-9 shrink-0 whitespace-nowrap !text-[13px]">{f}</Link>
            ))}
          </div>
        </div>

        <CallCards calls={calls} fmt={fmt} time={time} />

        <div className="scard hidden overflow-hidden lg:block">
          <div className="overflow-x-auto">
            <table className="w-full min-w-[980px] text-left text-sm">
              <thead className="border-b border-slate-200 bg-slate-50 text-xs uppercase tracking-wide text-slate-500">
                <tr>
                  {["CSR No", "Reported", "Customer", "Service / issue", "System", "Urgency", "Engineer", "Status", ""].map((h) => (
                    <th key={h} scope="col" className="px-4 py-3 font-semibold">{h}</th>
                  ))}
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {calls.length === 0 && (
                  <tr><td colSpan={9} className="px-4 py-16 text-center text-slate-500">No service calls {search || status ? "match this filter" : "yet"}.</td></tr>
                )}
                {calls.map((c) => (
                  <tr key={c.id} className="transition hover:bg-slate-50">
                    <th scope="row" className="px-4 py-3.5 font-mono text-[13px] font-semibold text-navy-900">
                      <Link href={`/staff/calls/${c.csr_no}`} className="hover:underline">{c.csr_no}</Link>
                    </th>
                    <td className="px-4 py-3.5 text-slate-600">{fmt(c.created_at)}<div className="text-xs text-slate-400">{time(c.created_at)}</div></td>
                    <td className="max-w-[240px] px-4 py-3.5"><div className="truncate font-medium" title={c.org_name}>{c.org_name}</div><div className="truncate text-xs text-slate-500">{c.contact_person} · {c.contact_phone}</div></td>
                    <td className="px-4 py-3.5">
                      <div className="font-medium">{c.fault || c.service_type}</div>
                      <div className="text-xs text-slate-500">{c.fault ? c.service_type : ""}</div>
                      {c.system_down && c.status !== "Completed" && <span className="mt-1 inline-block rounded bg-red-100 px-1.5 py-0.5 text-[11px] font-bold text-red-700">DOWN</span>}
                    </td>
                    <td className="px-4 py-3.5 text-slate-700">{c.system}<div className="text-xs text-slate-500">{c.equipment !== "Not sure" ? c.equipment : ""}</div></td>
                    <td className="px-4 py-3.5 text-slate-700">{c.urgency.split(" –")[0]}</td>
                    <td className="px-4 py-3.5 text-slate-700">{c.assigned_engineer || <span className="text-slate-400">Unassigned</span>}</td>
                    <td className="px-4 py-3.5"><StatusBadge status={c.status} /></td>
                    <td className="px-4 py-3.5 text-right">
                      <Link href={`/staff/calls/${c.csr_no}`} className="inline-flex min-h-9 items-center rounded-lg border border-slate-300 px-3 text-[13px] font-semibold text-navy-900 hover:border-navy-700">
                        {c.report_draft === false ? "View" : "Open"}
                      </Link>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
          <div className="border-t border-slate-100 px-4 py-3 text-xs text-slate-500">{calls.length} of {stats.total} calls shown</div>
        </div>

        <div className="grid gap-4 lg:grid-cols-2">
          <div className="scard p-6">
            <h2 className="font-display text-lg font-semibold">Most common faults</h2>
            <div className="mt-4 space-y-3">
              {stats.faults.length === 0 && <p className="text-sm text-slate-500">No faults reported yet.</p>}
              {stats.faults.map((f) => (
                <div key={f.fault}>
                  <div className="flex justify-between text-sm"><span>{f.fault}</span><b className="tabular-nums">{f.n}</b></div>
                  <div className="mt-1.5 h-2 rounded-full bg-slate-100"><div className="h-2 rounded-full bg-navy-800" style={{ width: `${(f.n / maxFault) * 100}%` }} /></div>
                </div>
              ))}
            </div>
          </div>
          <div className="scard p-6">
            <h2 className="font-display text-lg font-semibold">Calls by system</h2>
            <div className="mt-4 flex flex-wrap gap-2">
              {stats.systems.length === 0 && <p className="text-sm text-slate-500">No calls yet.</p>}
              {stats.systems.map((s) => (
                <span key={s.system} className="inline-flex items-center gap-2 rounded-full border border-slate-200 bg-slate-50 px-3 py-1.5 text-sm">
                  {s.system} <b className="tabular-nums text-navy-900">{s.n}</b>
                </span>
              ))}
            </div>
          </div>
        </div>
      </main>
    </StaffShell>
  );
}

/** Phone & tablet view of the service calls (the table is shown on large screens). */
function CallCards({ calls, fmt, time }: { calls: CallRow[]; fmt: (d: Date) => string; time: (d: Date) => string }) {
  if (calls.length === 0) return <div className="scard p-10 text-center text-slate-500 lg:hidden">No service calls to show.</div>;
  return (
    <ul className="grid gap-3 sm:grid-cols-2 lg:hidden">
      {calls.map((c) => (
        <li key={c.id}>
          <Link href={`/staff/calls/${c.csr_no}`} className="scard flex h-full flex-col gap-3 p-4 transition hover:border-slate-300">
            <div className="flex items-start justify-between gap-3">
              <div className="min-w-0">
                <div className="font-mono text-[15px] font-semibold text-navy-900">{c.csr_no}</div>
                <div className="text-xs text-slate-500">{fmt(c.created_at)} · {time(c.created_at)}</div>
              </div>
              <StatusBadge status={c.status} />
            </div>
            <div className="min-w-0">
              <div className="truncate font-medium">{c.org_name}</div>
              <div className="truncate text-sm text-slate-500">{c.contact_person} · {c.contact_phone}</div>
            </div>
            <div className="flex flex-wrap items-center gap-2 text-sm">
              <span className="font-medium">{c.fault || c.service_type}</span>
              <span className="text-slate-400">·</span>
              <span className="text-slate-600">{c.system}</span>
              {c.system_down && c.status !== "Completed" && <span className="rounded bg-red-100 px-1.5 py-0.5 text-[11px] font-bold text-red-700">DOWN</span>}
            </div>
            <div className="mt-auto flex justify-between border-t border-slate-100 pt-3 text-xs text-slate-500">
              <span>{c.urgency.split(" –")[0]}</span>
              <span>{c.assigned_engineer || "Unassigned"}</span>
            </div>
          </Link>
        </li>
      ))}
    </ul>
  );
}
