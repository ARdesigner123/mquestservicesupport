"use client";

import { useMemo, useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { saveReport } from "@/app/actions/staff";
import { CORRECTIVE_ACTIONS, ENGINEERS, EQUIPMENT_TYPES, REPORT_OUTCOMES, SYSTEMS, faultsFor, partsFor } from "@/lib/catalog";
import { Icon } from "@/components/icons";
import { SignaturePad } from "./SignaturePad";

type Part = { name: string; reason: string; used: boolean };
type Defaults = {
  engineer: string; system: string; faults: string[]; actions: string[]; dateStart: string; timeStart: string; dateEnd: string; timeEnd: string;
  equipmentType: string; model: string; serialNo: string; installLocation: string; parts: Part[] | null; outcome: string; chargeable: boolean;
  staffRemarks: string; rating: number | null; customerRemarks: string; signature: string; isDraft: boolean; submittedBy: string; updatedAt: string | null;
};

export function ReportForm({ csr, defaults: d }: { csr: string; defaults: Defaults }) {
  const router = useRouter();
  const [engineer, setEngineer] = useState(d.engineer);
  const [system, setSystem] = useState(d.system);
  const [faults, setFaults] = useState<string[]>(d.faults);
  const [actions, setActions] = useState<string[]>(d.actions);
  const [dateStart, setDateStart] = useState(d.dateStart);
  const [timeStart, setTimeStart] = useState(d.timeStart);
  const [dateEnd, setDateEnd] = useState(d.dateEnd);
  const [timeEnd, setTimeEnd] = useState(d.timeEnd);
  const [equipmentType, setEquipmentType] = useState(d.equipmentType);
  const [model, setModel] = useState(d.model);
  const [serialNo, setSerialNo] = useState(d.serialNo);
  const [installLocation, setInstallLocation] = useState(d.installLocation);
  // Parts: the saved list, or a list suggested from the faults. Extra parts typed by the engineer are kept.
  const [unused, setUnused] = useState<Set<string>>(new Set((d.parts ?? []).filter((p) => !p.used).map((p) => p.name)));
  const [extra, setExtra] = useState<Part[]>(() => {
    if (!d.parts) return [];
    const suggested = new Set(partsFor(d.faults).map((p) => p.name));
    return d.parts.filter((p) => !suggested.has(p.name));
  });
  const [newPart, setNewPart] = useState("");
  const [outcome, setOutcome] = useState(d.outcome);
  const [chargeable, setChargeable] = useState(d.chargeable);
  const [staffRemarks, setStaffRemarks] = useState(d.staffRemarks);
  const [rating, setRating] = useState<number | null>(d.rating);
  const [customerRemarks, setCustomerRemarks] = useState(d.customerRemarks);
  const [signature, setSignature] = useState(d.signature);
  const [msg, setMsg] = useState<{ ok: boolean; text: string } | null>(null);
  const [pending, start] = useTransition();

  const faultList = useMemo(() => faultsFor(system), [system]);
  const parts: Part[] = useMemo(() => {
    const list = partsFor(faults).map((p) => ({ ...p, used: !unused.has(p.name) }));
    for (const p of extra) if (!list.find((x) => x.name === p.name)) list.push({ ...p, used: !unused.has(p.name) });
    return list;
  }, [faults, extra, unused]);

  const toggle = (list: string[], set: (v: string[]) => void, v: string) => set(list.includes(v) ? list.filter((x) => x !== v) : [...list, v]);
  const submitted = !d.isDraft;

  function save(isDraft: boolean) {
    setMsg(null);
    start(async () => {
      const r = await saveReport({
        csr, engineer, dateStart, timeStart, dateEnd, timeEnd, system, faults: faults.filter((f) => faultList.includes(f)), actions, equipmentType,
        model, serialNo, installLocation, parts, outcome, chargeable, staffRemarks, rating, customerRemarks, signature, isDraft,
      });
      if (r.ok) {
        setMsg({ ok: true, text: isDraft ? "Draft saved." : "Report submitted – call status updated." });
        router.refresh();
      } else setMsg({ ok: false, text: r.error });
    });
  }

  return (
    <form onSubmit={(e) => { e.preventDefault(); save(false); }} className="flex min-w-0 flex-col gap-6">
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <span className="tag text-navy-700">Engineer · on site</span>
          <h2 className="mt-1 font-display text-2xl font-bold">Post-Technical Support Report</h2>
        </div>
        {d.updatedAt && (
          <span className={`rounded-full px-3 py-1 text-xs font-semibold ${submitted ? "bg-emerald-100 text-emerald-800" : "bg-amber-100 text-amber-900"}`}>
            {submitted ? "Submitted" : "Draft"} · {new Date(d.updatedAt).toLocaleString("en-SG", { dateStyle: "medium", timeStyle: "short", timeZone: "Asia/Singapore" })}
            {d.submittedBy ? ` · ${d.submittedBy}` : ""}
          </span>
        )}
      </div>

      <Section n="1" title="Job">
        <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
          <L id="r-eng" label="Service engineer *">
            <select id="r-eng" className="sfield" value={engineer} onChange={(e) => setEngineer(e.target.value)}>
              <option value="">Select…</option>
              {ENGINEERS.map((n) => (<option key={n}>{n}</option>))}
            </select>
          </L>
          <L id="r-ds" label="Date start"><input id="r-ds" type="date" className="sfield" value={dateStart} onChange={(e) => setDateStart(e.target.value)} /></L>
          <L id="r-ts" label="Time start"><input id="r-ts" type="time" className="sfield" value={timeStart} onChange={(e) => setTimeStart(e.target.value)} /></L>
          <div className="hidden xl:block" />
          <L id="r-de" label="Date end"><input id="r-de" type="date" className="sfield" value={dateEnd} onChange={(e) => setDateEnd(e.target.value)} /></L>
          <L id="r-te" label="Time end"><input id="r-te" type="time" className="sfield" value={timeEnd} onChange={(e) => setTimeEnd(e.target.value)} /></L>
        </div>
      </Section>

      <Section n="2" title="Fault & corrective action">
        <Group label="System or product *">
          {SYSTEMS.map((s) => (
            <button key={s} type="button" className="schip" aria-pressed={system === s} onClick={() => { setSystem(s); setFaults([]); }}>{s}</button>
          ))}
        </Group>
        <Group label={`${system} fault – select all that apply *`}>
          {faultList.map((f) => (
            <button key={f} type="button" className="schip" aria-pressed={faults.includes(f)} onClick={() => toggle(faults, setFaults, f)}>
              {faults.includes(f) && <Icon.Check size={14} />}{f}
            </button>
          ))}
        </Group>
        <Group label="Service / corrective action *">
          {CORRECTIVE_ACTIONS.map((a) => (
            <button key={a} type="button" className="schip" aria-pressed={actions.includes(a)} onClick={() => toggle(actions, setActions, a)}>
              {actions.includes(a) && <Icon.Check size={14} />}{a}
            </button>
          ))}
        </Group>
        <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
          <L id="r-et" label="Equipment type">
            <select id="r-et" className="sfield" value={equipmentType} onChange={(e) => setEquipmentType(e.target.value)}>
              <option value="">—</option>
              {EQUIPMENT_TYPES.map((x) => (<option key={x}>{x}</option>))}
            </select>
          </L>
          <L id="r-md" label="Model"><input id="r-md" className="sfield" value={model} onChange={(e) => setModel(e.target.value)} placeholder="e.g. M1234" maxLength={80} /></L>
          <L id="r-sn" label="Serial No"><input id="r-sn" className="sfield" value={serialNo} onChange={(e) => setSerialNo(e.target.value)} placeholder="e.g. S123456" maxLength={80} /></L>
          <L id="r-li" label="Location of installation"><input id="r-li" className="sfield" value={installLocation} onChange={(e) => setInstallLocation(e.target.value)} maxLength={200} /></L>
        </div>
      </Section>

      <Section n="3" title="Parts & tools to bring / used" hint="Suggested from the faults you picked · untick what wasn't used">
        <div className="grid gap-2.5 sm:grid-cols-2 xl:grid-cols-3">
          {parts.map((p) => (
            <label key={p.name} className={`flex cursor-pointer items-center gap-3 rounded-xl border px-4 py-3 transition ${p.used ? "border-sky-300 bg-sky-50" : "border-slate-200 bg-white"}`}>
              <input type="checkbox" checked={p.used} className="h-[18px] w-[18px] accent-[#12294A]"
                onChange={() => { const n = new Set(unused); if (n.has(p.name)) n.delete(p.name); else n.add(p.name); setUnused(n); }} />
              <span className="flex flex-col">
                <span className="text-[15px] font-medium">{p.name}</span>
                <span className="text-xs text-slate-500">{p.reason}</span>
              </span>
            </label>
          ))}
        </div>
        <div className="flex flex-wrap gap-2">
          <label htmlFor="r-np" className="sr-only">Add another part</label>
          <input id="r-np" className="sfield max-w-xs" placeholder="Add another part…" value={newPart} onChange={(e) => setNewPart(e.target.value)} maxLength={120}
            onKeyDown={(e) => { if (e.key === "Enter") { e.preventDefault(); if (newPart.trim()) { setExtra([...extra, { name: newPart.trim(), reason: "Added on site", used: true }]); setNewPart(""); } } }} />
          <button type="button" className="inline-flex min-h-11 items-center gap-1.5 rounded-lg border border-dashed border-slate-400 px-3 text-sm font-semibold text-slate-700"
            onClick={() => { if (newPart.trim()) { setExtra([...extra, { name: newPart.trim(), reason: "Added on site", used: true }]); setNewPart(""); } }}>
            <Icon.Plus size={16} /> Add
          </button>
        </div>
      </Section>

      <Section n="4" title="Outcome">
        <Group label="Status after service *">
          {REPORT_OUTCOMES.map((o) => (
            <button key={o} type="button" className="schip" aria-pressed={outcome === o} onClick={() => setOutcome(o)}>{o}</button>
          ))}
        </Group>
        <div className="grid gap-4 sm:grid-cols-2">
          <L id="r-ch" label="Chargeable?">
            <select id="r-ch" className="sfield" value={chargeable ? "yes" : "no"} onChange={(e) => setChargeable(e.target.value === "yes")}>
              <option value="no">No – under warranty / contract</option>
              <option value="yes">Yes – chargeable</option>
            </select>
          </L>
          <L id="r-sr" label="Staff remarks" className="sm:col-span-2">
            <textarea id="r-sr" className="sfield" rows={2} value={staffRemarks} onChange={(e) => setStaffRemarks(e.target.value)} maxLength={2000} placeholder="e.g. Replaced flap, tested 10 cycles OK" />
          </L>
        </div>
      </Section>

      <section className="relative overflow-hidden rounded-2xl bg-navy-950 p-6 text-white">
        <div className="bg-blueprint absolute inset-0 opacity-50" aria-hidden="true" />
        <div className="relative flex flex-col gap-5">
          <h3 className="flex items-baseline gap-3 font-display text-lg font-semibold"><span className="font-mono text-sm text-pulse">5</span>Customer sign-off</h3>
          <div className="flex flex-col gap-2">
            <span className="label" id="rate-l">Rate our service</span>
            <div className="flex gap-2" role="group" aria-labelledby="rate-l">
              {[1, 2, 3, 4, 5].map((n) => (
                <button key={n} type="button" aria-label={`${n} star${n > 1 ? "s" : ""}`} aria-pressed={rating === n} onClick={() => setRating(n)}
                  className="grid h-12 w-12 place-items-center rounded-xl border border-line bg-navy-900 transition hover:border-signal">
                  <Icon.Star size={24} className="text-signal" fill={rating && n <= rating ? "currentColor" : "none"} />
                </button>
              ))}
            </div>
          </div>
          <div className="flex flex-col gap-1.5">
            <label htmlFor="r-cr" className="label">Customer remarks</label>
            <input id="r-cr" className="field" value={customerRemarks} onChange={(e) => setCustomerRemarks(e.target.value)} placeholder="e.g. Very good" maxLength={1000} />
          </div>
          <SignaturePad value={signature} onChange={setSignature} />
          {msg && (
            <p role="status" className={`rounded-lg px-4 py-3 text-sm ${msg.ok ? "border border-ok/40 bg-ok/10 text-emerald-100" : "border border-alert/40 bg-alert/10 text-red-200"}`}>{msg.text}</p>
          )}
          <div className="flex flex-wrap gap-3">
            <button type="submit" className="btn-signal" disabled={pending}>{pending ? "Saving…" : submitted ? "Update submitted report" : "Submit report"}</button>
            <button type="button" className="btn-ghost" disabled={pending} onClick={() => save(true)}>Save draft</button>
          </div>
        </div>
      </section>
    </form>
  );
}

function Section({ n, title, hint, children }: { n: string; title: string; hint?: string; children: React.ReactNode }) {
  return (
    <section className="scard flex flex-col gap-5 p-6">
      <div className="flex flex-wrap items-baseline justify-between gap-2">
        <h3 className="flex items-baseline gap-3 font-display text-lg font-semibold"><span className="font-mono text-sm text-navy-700">{n}</span>{title}</h3>
        {hint && <span className="text-[13px] text-slate-500">{hint}</span>}
      </div>
      {children}
    </section>
  );
}
function Group({ label, children }: { label: string; children: React.ReactNode }) {
  return (
    <div className="flex flex-col gap-2">
      <span className="slabel">{label}</span>
      <div className="flex flex-wrap gap-2">{children}</div>
    </div>
  );
}
function L({ id, label, className = "", children }: { id: string; label: string; className?: string; children: React.ReactNode }) {
  return (
    <div className={`flex flex-col gap-1.5 ${className}`}>
      <label htmlFor={id} className="slabel">{label}</label>
      {children}
    </div>
  );
}
