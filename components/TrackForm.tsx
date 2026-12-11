"use client";

import { useState, useTransition } from "react";
import { trackRequest, type TrackResult } from "@/app/actions/public";
import { Icon } from "./icons";

const STEPS = ["New", "Assigned", "In progress", "Completed"];

function stepIndex(status: string) {
  if (status === "Completed") return 3;
  if (status === "In progress" || status === "Pending spares" || status === "Follow-up needed") return 2;
  if (status === "Assigned") return 1;
  return 0;
}

export function TrackForm({ compact = false, initialCsr = "" }: { compact?: boolean; initialCsr?: string }) {
  const [csr, setCsr] = useState(initialCsr);
  const [email, setEmail] = useState("");
  const [error, setError] = useState("");
  const [result, setResult] = useState<TrackResult | null>(null);
  const [pending, start] = useTransition();

  function onSubmit(e: React.FormEvent) {
    e.preventDefault();
    setError("");
    start(async () => {
      const r = await trackRequest(csr, email);
      if (r.ok) setResult(r.result);
      else {
        setResult(null);
        setError(r.error);
      }
    });
  }

  const idx = result ? stepIndex(result.status) : 0;
  const fmt = (s: string) => new Date(s).toLocaleString("en-SG", { dateStyle: "medium", timeStyle: "short", timeZone: "Asia/Singapore" });

  return (
    <div className="space-y-5">
      <form onSubmit={onSubmit} className={`grid gap-3 ${compact ? "sm:grid-cols-[1fr_1.3fr_auto]" : "sm:grid-cols-[1fr_1.3fr_auto]"}`}>
        <div className="flex flex-col gap-1.5">
          <label htmlFor="t-csr" className="label">CSR No</label>
          <input id="t-csr" className="field font-mono" placeholder="202612-7" value={csr} onChange={(e) => setCsr(e.target.value)} required inputMode="numeric" autoComplete="off" maxLength={12} />
        </div>
        <div className="flex flex-col gap-1.5">
          <label htmlFor="t-email" className="label">Email used</label>
          <input id="t-email" className="field" type="email" placeholder="name@company.com" value={email} onChange={(e) => setEmail(e.target.value)} required autoComplete="email" maxLength={254} />
        </div>
        <button type="submit" className="btn-signal self-end" disabled={pending}>
          {pending ? "Checking…" : "Check status"}
        </button>
      </form>
      {error && (
        <p role="alert" className="flex items-center gap-2 rounded-lg border border-alert/40 bg-alert/10 px-4 py-3 text-sm text-red-200">
          <Icon.Alert size={16} /> {error}
        </p>
      )}
      {result && (
        <div className="rounded-2xl border border-pulse/30 bg-navy-900/80 p-5" aria-live="polite">
          <div className="flex flex-wrap items-baseline justify-between gap-2">
            <span className="font-mono text-lg text-pulse">CSR {result.csr}</span>
            <span className="text-sm text-steel-300">Logged {fmt(result.createdAt)}</span>
          </div>
          <p className="mt-1 text-[15px] text-white">
            {result.serviceType} · {result.system}
            {result.fault ? ` · ${result.fault}` : ""}
          </p>
          {result.status === "Cancelled" ? (
            <p className="mt-4 text-sm text-steel-200">This request was cancelled. Please call 6377 2377 if that's unexpected.</p>
          ) : (
            <ol className="mt-5 grid grid-cols-4 gap-2">
              {STEPS.map((s, i) => (
                <li key={s} className="flex flex-col gap-2">
                  <span className={`h-1.5 rounded-full ${i <= idx ? "bg-gradient-to-r from-pulse to-ok" : "bg-line"}`} />
                  <span className={`text-xs ${i <= idx ? "text-white" : "text-steel-400"}`}>{s}</span>
                </li>
              ))}
            </ol>
          )}
          <dl className="mt-4 grid gap-1 text-sm text-steel-300 sm:grid-cols-2">
            <div><dt className="inline text-steel-400">Status: </dt><dd className="inline font-semibold text-white">{result.status}</dd></div>
            {result.engineer && <div><dt className="inline text-steel-400">Engineer: </dt><dd className="inline text-white">{result.engineer}</dd></div>}
            <div><dt className="inline text-steel-400">Last update: </dt><dd className="inline">{fmt(result.updatedAt)}</dd></div>
          </dl>
          <a href={`/service-call?csr=${encodeURIComponent(result.csr)}`} className="mt-5 inline-flex min-h-11 items-center gap-2 rounded-lg border border-pulse/40 px-4 text-sm font-semibold text-pulse transition hover:bg-pulse/10">
            <Icon.History size={16} /> New request using these details
          </a>
        </div>
      )}
    </div>
  );
}
