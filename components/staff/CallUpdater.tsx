"use client";

import { useState, useTransition } from "react";
import { updateCall } from "@/app/actions/staff";
import { ENGINEERS, STATUSES } from "@/lib/catalog";

export function CallUpdater({ csr, status, engineer }: { csr: string; status: string; engineer: string }) {
  const [s, setS] = useState(status);
  const [e, setE] = useState(engineer);
  const [msg, setMsg] = useState("");
  const [pending, start] = useTransition();
  const dirty = s !== status || e !== engineer;

  return (
    <section className="scard p-6">
      <h2 className="font-display text-lg font-semibold">Assign &amp; status</h2>
      <div className="mt-4 grid gap-4">
        <div className="flex flex-col gap-1.5">
          <label htmlFor="cu-eng" className="slabel">Engineer</label>
          <select id="cu-eng" className="sfield" value={e} onChange={(x) => setE(x.target.value)}>
            <option value="">Unassigned</option>
            {ENGINEERS.map((n) => (<option key={n}>{n}</option>))}
          </select>
        </div>
        <div className="flex flex-col gap-1.5">
          <label htmlFor="cu-st" className="slabel">Status</label>
          <select id="cu-st" className="sfield" value={s} onChange={(x) => setS(x.target.value)}>
            {STATUSES.map((n) => (<option key={n}>{n}</option>))}
          </select>
        </div>
        <button
          type="button"
          disabled={!dirty || pending}
          onClick={() =>
            start(async () => {
              const r = await updateCall({ csr, status: s, engineer: e });
              setMsg(r.ok ? "Saved" : r.error);
            })
          }
          className="min-h-11 rounded-xl bg-navy-900 font-semibold text-white transition hover:bg-navy-800 disabled:opacity-50"
        >
          {pending ? "Saving…" : "Save changes"}
        </button>
        {msg && <p role="status" className="text-sm text-slate-600">{msg}</p>}
      </div>
    </section>
  );
}
