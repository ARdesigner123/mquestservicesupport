import type { Metadata } from "next";
import Link from "next/link";
import { staffPage } from "@/lib/staff-guard";
import { StaffShell } from "@/components/StaffShell";
import { Icon } from "@/components/icons";
import { listTemplates } from "@/lib/data";

export const metadata: Metadata = { title: "Customer templates", robots: { index: false } };

const sg = (d: Date) => d.toLocaleString("en-SG", { day: "2-digit", month: "short", year: "numeric", hour: "2-digit", minute: "2-digit", timeZone: "Asia/Singapore" });

export default async function TemplatesPage({ searchParams }: { searchParams: Promise<{ q?: string }> }) {
  const user = await staffPage("/staff/templates");
  const search = ((await searchParams).q ?? "").slice(0, 80);
  const rows = await listTemplates(search);

  return (
    <StaffShell user={user} active="/staff/templates">
      <main className="mx-auto flex max-w-[1400px] flex-col gap-6 px-4 py-6 sm:px-8 sm:py-8">
        <div>
          <span className="tag text-navy-700">Returning customers</span>
          <h1 className="mt-1 font-display text-2xl font-bold tracking-tight sm:text-3xl">Customer templates</h1>
          <p className="mt-1 max-w-3xl text-[15px] text-slate-600">
            The details each customer submitted most recently. They are updated every time that email sends a service call, and are what the customer sees when they press &ldquo;Submitted before?&rdquo;.
          </p>
        </div>

        <form className="flex flex-wrap gap-2" role="search">
          <label htmlFor="tq" className="sr-only">Search templates</label>
          <div className="relative min-w-0 flex-1 basis-60">
            <Icon.Search size={18} className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" />
            <input id="tq" name="q" defaultValue={search} maxLength={80} placeholder="Search email, organisation, contact, phone…" className="sfield !pl-10" />
          </div>
          <button className="min-h-11 rounded-lg bg-navy-900 px-4 font-semibold text-white">Search</button>
        </form>

        <p className="text-sm text-slate-500">{rows.length} saved template{rows.length === 1 ? "" : "s"}{search ? " match your search" : ""}</p>

        {rows.length === 0 && (
          <div className="scard p-10 text-center text-slate-500">No customer has submitted a service call {search ? "matching this search" : "yet"}.</div>
        )}

        {/* Cards: phones & tablets */}
        <ul className="grid gap-3 sm:grid-cols-2 xl:hidden">
          {rows.map((t) => (
            <li key={t.email} className="scard flex flex-col gap-3 p-5">
              <div className="min-w-0">
                <div className="truncate font-semibold text-navy-900">{t.org_name || "—"}</div>
                <div className="truncate text-sm text-slate-500">{t.email}</div>
              </div>
              <dl className="grid grid-cols-[96px_1fr] gap-x-3 gap-y-1.5 text-sm">
                <dt className="text-slate-500">Contact</dt><dd className="min-w-0 break-words">{t.contact_person} · {t.contact_phone}</dd>
                <dt className="text-slate-500">Prefers</dt><dd>{t.contact_method}</dd>
                <dt className="text-slate-500">Address</dt><dd className="min-w-0 break-words">{t.address || "—"}</dd>
                <dt className="text-slate-500">Site / dept</dt><dd className="min-w-0 break-words">{[t.site, t.department].filter(Boolean).join(" · ") || "—"}</dd>
                <dt className="text-slate-500">Last system</dt><dd>{t.last_system}{t.last_equipment && t.last_equipment !== "Not sure" ? ` · ${t.last_equipment}` : ""}</dd>
                <dt className="text-slate-500">Requests</dt><dd>{t.submissions}{t.open_calls ? ` (${t.open_calls} open)` : ""}</dd>
                <dt className="text-slate-500">Updated</dt><dd>{sg(t.updated_at)}</dd>
              </dl>
              <div className="mt-auto flex flex-wrap gap-2 pt-1">
                <Link href={`/staff?q=${encodeURIComponent(t.email)}`} className="inline-flex min-h-10 items-center rounded-lg border border-slate-300 px-3 text-sm font-semibold text-navy-900">All requests</Link>
                {t.last_csr && <Link href={`/staff/calls/${t.last_csr}`} className="inline-flex min-h-10 items-center rounded-lg bg-navy-900 px-3 font-mono text-sm font-semibold text-white">{t.last_csr}</Link>}
              </div>
            </li>
          ))}
        </ul>

        {/* Table: large screens */}
        {rows.length > 0 && (
          <div className="scard hidden overflow-x-auto xl:block">
            <table className="w-full text-left text-sm">
              <thead className="border-b border-slate-200 bg-slate-50 text-xs uppercase tracking-wide text-slate-500">
                <tr>{["Customer email", "Organisation", "Address / site", "Contact", "Last system", "Requests", "Last updated", ""].map((h) => <th key={h} scope="col" className="px-4 py-3 font-semibold">{h}</th>)}</tr>
              </thead>
              <tbody className="divide-y divide-slate-100 align-top">
                {rows.map((t) => (
                  <tr key={t.email} className="hover:bg-slate-50">
                    <th scope="row" className="max-w-[220px] break-words px-4 py-3 font-medium text-navy-900">{t.email}</th>
                    <td className="max-w-[220px] px-4 py-3">{t.org_name}<div className="text-xs text-slate-500">{t.department}</div></td>
                    <td className="max-w-[260px] px-4 py-3 text-slate-600">{t.address}<div className="text-xs text-slate-500">{t.site}</div></td>
                    <td className="px-4 py-3">{t.contact_person}<div className="text-xs text-slate-500">{t.contact_phone} · {t.contact_method}</div></td>
                    <td className="px-4 py-3">{t.last_system}<div className="text-xs text-slate-500">{[t.last_equipment !== "Not sure" ? t.last_equipment : "", t.last_location].filter(Boolean).join(" · ")}</div></td>
                    <td className="px-4 py-3 tabular-nums">{t.submissions}{t.open_calls ? <div className="text-xs text-amber-700">{t.open_calls} open</div> : null}</td>
                    <td className="whitespace-nowrap px-4 py-3 text-slate-600">{sg(t.updated_at)}</td>
                    <td className="whitespace-nowrap px-4 py-3 text-right">
                      <Link href={`/staff?q=${encodeURIComponent(t.email)}`} className="inline-flex min-h-9 items-center rounded-lg border border-slate-300 px-3 text-[13px] font-semibold text-navy-900 hover:border-navy-700">Requests</Link>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </main>
    </StaffShell>
  );
}
