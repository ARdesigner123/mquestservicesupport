"use client";

import { useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { saveCustomer } from "@/app/actions/staff";
import { Icon } from "@/components/icons";

type C = {
  id: number | null; name: string; address: string; unit_no: string; postal_code: string; site: string; department: string;
  contact_person: string; contact_phone: string; contract_type: string; response_hours: number;
};
const EMPTY: C = { id: null, name: "", address: "", unit_no: "", postal_code: "", site: "", department: "", contact_person: "", contact_phone: "", contract_type: "Warranty", response_hours: 4 };
const CONTRACTS = ["Warranty", "Maintenance contract", "Ad-hoc / chargeable"];

export function CustomerEditor({ customers }: { customers: C[] }) {
  const router = useRouter();
  const [edit, setEdit] = useState<C | null>(null);
  const [msg, setMsg] = useState("");
  const [pending, start] = useTransition();

  const set = (k: keyof C) => (e: React.ChangeEvent<HTMLInputElement | HTMLSelectElement>) =>
    setEdit((c) => (c ? { ...c, [k]: k === "response_hours" ? Number(e.target.value) : e.target.value } : c));

  return (
    <div className="mt-6 space-y-4">
      <button type="button" onClick={() => { setEdit({ ...EMPTY }); setMsg(""); }} className="inline-flex min-h-11 items-center gap-2 rounded-xl bg-navy-900 px-4 font-semibold text-white">
        <Icon.Plus size={18} /> Add customer
      </button>

      {edit && (
        <form
          className="scard grid gap-4 p-6 sm:grid-cols-2 xl:grid-cols-4"
          onSubmit={(e) => {
            e.preventDefault();
            start(async () => {
              const r = await saveCustomer(edit as C & { contract_type: "Warranty" });
              if (r.ok) { setEdit(null); setMsg("Saved."); router.refresh(); } else setMsg(r.error);
            });
          }}
        >
          <h2 className="font-display text-lg font-semibold sm:col-span-2 xl:col-span-4">{edit.id ? `Edit ${edit.name}` : "New customer"}</h2>
          {([
            ["name", "Organisation name *", "xl:col-span-2"], ["address", "Street address", "xl:col-span-2"], ["unit_no", "Unit No", ""], ["postal_code", "Postal code", ""],
            ["site", "Site / location", ""], ["department", "Department / unit", ""], ["contact_person", "Contact person (decision maker)", ""], ["contact_phone", "Phone number", ""],
          ] as [keyof C, string, string][]).map(([k, label, cls]) => (
            <div key={k} className={`flex flex-col gap-1.5 ${cls}`}>
              <label htmlFor={`c-${k}`} className="slabel">{label}</label>
              <input id={`c-${k}`} className="sfield" value={String(edit[k] ?? "")} onChange={set(k)} required={k === "name"} />
            </div>
          ))}
          <div className="flex flex-col gap-1.5">
            <label htmlFor="c-ct" className="slabel">Contract</label>
            <select id="c-ct" className="sfield" value={edit.contract_type} onChange={set("contract_type")}>{CONTRACTS.map((c) => <option key={c}>{c}</option>)}</select>
          </div>
          <div className="flex flex-col gap-1.5">
            <label htmlFor="c-rh" className="slabel">Response time (hours)</label>
            <input id="c-rh" type="number" min={1} max={168} className="sfield" value={edit.response_hours} onChange={set("response_hours")} />
          </div>
          <div className="flex items-end gap-2 sm:col-span-2">
            <button className="min-h-11 rounded-xl bg-signal px-5 font-semibold text-ink" disabled={pending}>{pending ? "Saving…" : "Save"}</button>
            <button type="button" className="min-h-11 rounded-xl border border-slate-300 px-5 font-semibold" onClick={() => setEdit(null)}>Cancel</button>
          </div>
        </form>
      )}
      {msg && <p role="status" className="text-sm text-slate-600">{msg}</p>}

      <div className="scard overflow-x-auto">
        <table className="w-full min-w-[900px] text-left text-sm">
          <thead className="border-b border-slate-200 bg-slate-50 text-xs uppercase tracking-wide text-slate-500">
            <tr>{["Organisation", "Address", "Site", "Department", "Contact", "Contract", ""].map((h) => <th key={h} scope="col" className="px-4 py-3 font-semibold">{h}</th>)}</tr>
          </thead>
          <tbody className="divide-y divide-slate-100">
            {customers.map((c) => (
              <tr key={c.id} className="hover:bg-slate-50">
                <th scope="row" className="px-4 py-3 font-medium">{c.name}</th>
                <td className="px-4 py-3 text-slate-600">{[c.address, c.unit_no, c.postal_code && `S${c.postal_code}`].filter(Boolean).join(", ")}</td>
                <td className="px-4 py-3 text-slate-600">{c.site}</td>
                <td className="px-4 py-3 text-slate-600">{c.department}</td>
                <td className="px-4 py-3 text-slate-600">{c.contact_person ? `${c.contact_person} · ${c.contact_phone}` : <span className="text-amber-700">Missing</span>}</td>
                <td className="px-4 py-3 text-slate-600">{c.contract_type} · {c.response_hours}h</td>
                <td className="px-4 py-3 text-right">
                  <button type="button" onClick={() => { setEdit({ ...c }); setMsg(""); window.scrollTo({ top: 0, behavior: "smooth" }); }} className="rounded-lg border border-slate-300 px-3 py-1.5 text-[13px] font-semibold hover:border-navy-700">Edit</button>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}
