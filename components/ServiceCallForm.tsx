"use client";

import { useEffect, useMemo, useRef, useState, useTransition } from "react";
import Link from "next/link";
import { submitServiceCall, loadMyTemplate, loadTemplateByCsr, staffLoadTemplate, type Template } from "@/app/actions/public";
import { customerGoogleSignIn, customerSignOut } from "@/app/actions/auth";
import { CONTACT_METHODS, EQUIPMENT, SERVICE_TYPES, SYSTEMS, URGENCY, faultsFor } from "@/lib/catalog";
import type { PublicCustomer } from "@/lib/data";
import { Icon, SYSTEM_ICON } from "./icons";

type Props = { customers: PublicCustomer[]; sessionEmail: string | null; staffEmail?: string | null; googleEnabled: boolean; initialCsr?: string };

const OTHER = -1;
const TYPE_ICON = { wrench: Icon.Wrench, plug: Icon.Plug, gauge: Icon.Gauge, spark: Icon.Spark } as const;
const URGENCY_TONE = ["border-alert text-red-200 bg-alert/15", "border-signal text-orange-200 bg-signal/15", "border-pulse text-cyan-100 bg-pulse/15", "border-ok text-emerald-100 bg-ok/15"];

const SECTIONS = [
  { id: "s-contact", n: "01", t: "Contact" },
  { id: "s-org", n: "02", t: "Organisation" },
  { id: "s-request", n: "03", t: "Request" },
  { id: "s-submit", n: "04", t: "Review & send" },
];

export function ServiceCallForm({ customers, sessionEmail, staffEmail = null, googleEnabled, initialCsr = "" }: Props) {
  const [email, setEmail] = useState(sessionEmail ?? "");
  const [contactMethod, setContactMethod] = useState<string>("Phone");
  const [customerId, setCustomerId] = useState<number | null>(null);
  const [orgName, setOrgName] = useState("");
  const [address, setAddress] = useState("");
  const [site, setSite] = useState("");
  const [department, setDepartment] = useState("");
  const [contactPerson, setContactPerson] = useState("");
  const [contactPhone, setContactPhone] = useState("");
  const [autoKeys, setAutoKeys] = useState<Set<string>>(new Set());

  const [serviceType, setServiceType] = useState<string>(SERVICE_TYPES[0].value);
  const [system, setSystem] = useState<string>(SYSTEMS[0]);
  const [equipment, setEquipment] = useState<string>("Not sure");
  const [fault, setFault] = useState("");
  const [description, setDescription] = useState("");
  const [problemStarted, setProblemStarted] = useState("");
  const [equipmentLocation, setEquipmentLocation] = useState("");
  const [systemDown, setSystemDown] = useState(false);
  const [installDate, setInstallDate] = useState("");
  const [installDetails, setInstallDetails] = useState("");
  const [featureRequest, setFeatureRequest] = useState("");
  const [featureReason, setFeatureReason] = useState("");
  const [urgency, setUrgency] = useState<string>(URGENCY[2]);
  const [remarks, setRemarks] = useState("");
  const [consent, setConsent] = useState(false);
  const [website, setWebsite] = useState(""); // honeypot

  const [error, setError] = useState<{ message: string; field?: string } | null>(null);
  const [done, setDone] = useState<{ csr: string; emailed: boolean } | null>(null);
  const [loaded, setLoaded] = useState<Template | null>(null);
  const [pending, start] = useTransition();

  // Returning customer (no Google)
  const [showCsrLoad, setShowCsrLoad] = useState(!!initialCsr);
  const [rcEmail, setRcEmail] = useState("");
  const [rcCsr, setRcCsr] = useState(initialCsr);
  const [rcMsg, setRcMsg] = useState("");
  const [rcPending, startRc] = useTransition();

  const faults = useMemo(() => faultsFor(system), [system]);
  const isFault = serviceType === "Fault / Repair" || serviceType === "Preventive maintenance";
  const isInstall = serviceType === "Installation";
  const isFeature = serviceType === "Feature request";

  function applyCustomer(id: number | null) {
    setCustomerId(id);
    if (id === null || id === OTHER) {
      if (id === OTHER) setOrgName("");
      setAutoKeys(new Set());
      return;
    }
    const c = customers.find((x) => x.id === id);
    if (!c) return;
    setOrgName(c.name);
    setAddress(c.address);
    setSite(c.site);
    setDepartment(c.department);
    setAutoKeys(new Set(["address", "site", "department"]));
  }

  function applyTemplate(t: Template) {
    setLoaded(t);
    setEmail(t.email);
    const known = t.customerId && customers.some((c) => c.id === t.customerId) ? t.customerId : OTHER;
    setCustomerId(known);
    setOrgName(t.orgName);
    setAddress(t.address);
    setSite(t.site);
    setDepartment(t.department);
    setContactPerson(t.contactPerson);
    setContactPhone(t.contactPhone);
    if ((CONTACT_METHODS as readonly string[]).includes(t.contactMethod)) setContactMethod(t.contactMethod);
    if ((SYSTEMS as readonly string[]).includes(t.lastSystem)) setSystem(t.lastSystem);
    if ((EQUIPMENT as readonly string[]).includes(t.lastEquipment)) setEquipment(t.lastEquipment);
    setEquipmentLocation(t.lastLocation);
    setAutoKeys(new Set(["address", "site", "department", "person", "phone"]));
  }

  // Signed in with Google → load the saved template automatically.
  const triedAuto = useRef(false);
  useEffect(() => {
    if (!sessionEmail || triedAuto.current) return;
    triedAuto.current = true;
    loadMyTemplate().then((r) => {
      if (r.ok && r.template) applyTemplate(r.template);
    });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [sessionEmail]);

  function loadByCsr(e: React.FormEvent) {
    e.preventDefault();
    setRcMsg("");
    startRc(async () => {
      const r = staffEmail ? await staffLoadTemplate(rcEmail) : await loadTemplateByCsr(rcEmail, rcCsr);
      if (r.ok) {
        applyTemplate(r.template);
        setShowCsrLoad(false);
      } else setRcMsg(r.error);
    });
  }

  function edit(key: string, setter: (v: string) => void) {
    return (e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement>) => {
      setter(e.target.value);
      if (autoKeys.has(key)) {
        const n = new Set(autoKeys);
        n.delete(key);
        setAutoKeys(n);
      }
    };
  }

  function onSubmit(e: React.FormEvent) {
    e.preventDefault();
    setError(null);
    start(async () => {
      const r = await submitServiceCall({
        email, customerId: customerId && customerId > 0 ? customerId : null, orgName, address, site, department, contactPerson, contactPhone,
        contactMethod, serviceType, system, equipment, fault: isFault ? fault : "", description: isFault ? description : "",
        problemStarted: isFault ? problemStarted : "", equipmentLocation, systemDown: isFault ? systemDown : false,
        installDate: isInstall ? installDate : "", installDetails: isInstall ? installDetails : "",
        featureRequest: isFeature ? featureRequest : "", featureReason: isFeature ? featureReason : "",
        urgency, remarks, website, consent: consent as true,
      });
      if (r.ok) {
        setDone({ csr: r.csr, emailed: r.emailed });
        window.scrollTo({ top: 0, behavior: "smooth" });
      } else {
        setError({ message: r.error, field: r.field });
        if (r.field) document.getElementById(`f-${r.field}`)?.focus();
      }
    });
  }

  if (done) return <Success csr={done.csr} emailed={done.emailed} email={email} />;

  const errFor = (f: string) => (error?.field === f ? error.message : "");

  return (
    <div className="relative mx-auto max-w-7xl px-4 pb-24 pt-8 sm:px-8 sm:pt-14">
      <div className="max-w-3xl">
        <span className="tag text-signal">Service call · CSR form</span>
        <h1 className="mt-3 font-display text-[34px] font-bold leading-tight tracking-tight sm:text-5xl">Tell us what you need</h1>
        <p className="mt-4 text-lg text-steel-300">Only a few details are needed. Fields marked <span className="text-signal">*</span> are required.</p>
      </div>

      <div className="mt-10 grid gap-8 lg:grid-cols-[minmax(0,1fr)_300px] xl:grid-cols-[180px_minmax(0,1fr)_320px]">
        {/* Step rail */}
        <nav aria-label="Form sections" className="hidden xl:block">
          <ol className="sticky top-24 space-y-1 border-l border-line pl-5">
            {SECTIONS.map((s) => (
              <li key={s.id}>
                <a href={`#${s.id}`} className="group flex items-center gap-3 py-2 text-sm text-steel-400 transition hover:text-white">
                  <span className="-ml-[27px] h-3 w-3 rounded-full border-2 border-line bg-navy-950 transition group-hover:border-pulse" aria-hidden="true" />
                  <span className="font-mono text-xs text-pulse">{s.n}</span>
                  {s.t}
                </a>
              </li>
            ))}
          </ol>
        </nav>

        <form onSubmit={onSubmit} noValidate className="flex min-w-0 flex-col gap-6">
          {/* Returning customer */}
          <section className="relative overflow-hidden rounded-2xl border border-pulse/30 bg-gradient-to-br from-pulse/[0.08] to-transparent p-6">
            <div className="flex flex-wrap items-start justify-between gap-4">
              <div className="flex gap-4">
                <span className="grid h-11 w-11 shrink-0 place-items-center rounded-xl bg-pulse/15 text-pulse"><Icon.History size={22} /></span>
                <div>
                  <h2 className="font-display text-lg font-semibold">Submitted before?</h2>
                  <p className="mt-1 text-sm text-steel-300">Load the details from your last service call, then only change what&apos;s different.</p>
                </div>
              </div>
              {staffEmail ? (
                <span className="rounded-lg bg-signal/15 px-3 py-2 text-sm text-orange-100">Staff mode · {staffEmail}</span>
              ) : sessionEmail ? (
                <div className="flex flex-wrap items-center gap-2 text-sm">
                  <span className="rounded-lg bg-ok/10 px-3 py-2 text-emerald-200"><Icon.Check size={14} className="mr-1 inline" />{sessionEmail}</span>
                  <button type="button" onClick={() => customerSignOut()} className="rounded-lg px-3 py-2 text-steel-300 underline-offset-4 hover:text-white hover:underline">Not you?</button>
                </div>
              ) : (
                <div className="flex flex-wrap gap-2">
                  {googleEnabled && (
                    <button type="button" onClick={() => customerGoogleSignIn()} className="inline-flex min-h-11 items-center gap-2.5 rounded-xl bg-white px-4 py-2.5 text-[15px] font-semibold text-slate-800 transition hover:bg-slate-100">
                      <Icon.Google /> Continue with Google
                    </button>
                  )}
                  <button type="button" onClick={() => setShowCsrLoad((v) => !v)} aria-expanded={showCsrLoad} className="btn-ghost !py-2.5 text-[15px]">
                    Use my email &amp; CSR No
                  </button>
                </div>
              )}
            </div>
            {loaded && (
              <p className="mt-4 flex items-center gap-2 rounded-lg border border-ok/30 bg-ok/10 px-4 py-3 text-sm text-emerald-100" role="status">
                <Icon.Check size={16} /> Loaded {staffEmail ? "this customer's" : "your"} saved details from{" "}
                {new Date(loaded.updatedAt).toLocaleDateString("en-SG", { day: "numeric", month: "short", year: "numeric", timeZone: "Asia/Singapore" })}
                {loaded.submissions > 1 ? ` · ${loaded.submissions} previous requests` : ""}. Anything you change is saved for next time.
              </p>
            )}
            {sessionEmail && !loaded && (
              <p className="mt-4 text-sm text-steel-400">No saved details yet for this account – they&apos;ll be saved when you submit.</p>
            )}
            {staffEmail && (
              <div className="mt-5 grid gap-3 border-t border-pulse/20 pt-5 sm:grid-cols-[1fr_auto]">
                <p className="text-sm text-steel-300 sm:col-span-2">Logging a phone call? Type the customer&apos;s email to load their saved template, or fill in the form for a new customer.</p>
                <div className="flex flex-col gap-1.5">
                  <label htmlFor="rc-email" className="label">Customer&apos;s email</label>
                  <input id="rc-email" className="field" type="email" value={rcEmail} onChange={(e) => setRcEmail(e.target.value)} autoComplete="off" />
                </div>
                <button type="button" onClick={loadByCsr} className="btn-signal self-end" disabled={rcPending}>{rcPending ? "Loading…" : "Load template"}</button>
                {rcMsg && <p role="alert" className="text-sm text-red-300 sm:col-span-2">{rcMsg}</p>}
              </div>
            )}
            {showCsrLoad && !sessionEmail && !staffEmail && (
              <div className="mt-5 grid gap-3 border-t border-pulse/20 pt-5 sm:grid-cols-[1.3fr_1fr_auto]">
                <div className="flex flex-col gap-1.5">
                  <label htmlFor="rc-email" className="label">Email you used before</label>
                  <input id="rc-email" className="field" type="email" value={rcEmail} onChange={(e) => setRcEmail(e.target.value)} autoComplete="email" />
                </div>
                <div className="flex flex-col gap-1.5">
                  <label htmlFor="rc-csr" className="label">A previous CSR No</label>
                  <input id="rc-csr" className="field font-mono" placeholder="202612-7" value={rcCsr} onChange={(e) => setRcCsr(e.target.value)} />
                </div>
                <button type="button" onClick={loadByCsr} className="btn-signal self-end" disabled={rcPending}>{rcPending ? "Loading…" : "Load details"}</button>
                {rcMsg && <p role="alert" className="text-sm text-red-300 sm:col-span-3">{rcMsg}</p>}
              </div>
            )}
          </section>

          {/* 01 Contact */}
          <Card id="s-contact" n="01" title="Your contact">
            <div className="grid gap-4 sm:grid-cols-2">
              <Field id="f-email" label="Email address" required error={errFor("email")}>
                <input id="f-email" className="field" type="email" value={email} onChange={(e) => setEmail(e.target.value)} placeholder="name@company.com"
                  autoComplete="email" maxLength={254} readOnly={!!sessionEmail} aria-invalid={!!errFor("email")} />
              </Field>
              <div className="flex flex-col gap-2">
                <span className="label" id="cm-label">Preferred contact method</span>
                <div className="flex flex-wrap gap-2" role="group" aria-labelledby="cm-label">
                  {CONTACT_METHODS.map((m) => (
                    <button key={m} type="button" className="chip" aria-pressed={contactMethod === m} onClick={() => setContactMethod(m)}>{m}</button>
                  ))}
                </div>
              </div>
            </div>
          </Card>

          {/* 02 Organisation */}
          <Card id="s-org" n="02" title="Who are you?" hint="Pick from the list – we fill in the rest">
            <Field id="f-orgName" label="Company / Organisation" required error={errFor("orgName")}>
              <select id="f-orgName" className="field font-semibold" value={customerId ?? ""} onChange={(e) => applyCustomer(e.target.value === "" ? null : Number(e.target.value))}>
                <option value="">Select your organisation…</option>
                {customers.map((c) => (<option key={c.id} value={c.id}>{c.name}</option>))}
                <option value={OTHER}>My organisation isn&apos;t listed</option>
              </select>
            </Field>
            {customerId === OTHER && (
              <Field id="f-orgOther" label="Organisation name" required>
                <input id="f-orgOther" className="field" value={orgName} onChange={(e) => setOrgName(e.target.value)} maxLength={200} />
              </Field>
            )}
            {autoKeys.size > 0 && (
              <p className="flex items-center gap-2 text-[13px] font-medium text-pulse"><Icon.Check size={15} /> Filled in for you – change anything that&apos;s out of date</p>
            )}
            <div className="grid gap-4 sm:grid-cols-2">
              <Field id="f-address" label="Address" className="sm:col-span-2">
                <input id="f-address" className="field" data-auto={autoKeys.has("address")} value={address} onChange={edit("address", setAddress)} maxLength={300} autoComplete="street-address" />
              </Field>
              <Field id="f-site" label="Site / Location">
                <input id="f-site" className="field" data-auto={autoKeys.has("site")} value={site} onChange={edit("site", setSite)} maxLength={200} />
              </Field>
              <Field id="f-department" label="Department / Unit">
                <input id="f-department" className="field" data-auto={autoKeys.has("department")} value={department} onChange={edit("department", setDepartment)} maxLength={120} />
              </Field>
              <Field id="f-contactPerson" label="Contact person" required error={errFor("contactPerson")}>
                <input id="f-contactPerson" className="field" data-auto={autoKeys.has("person")} value={contactPerson} onChange={edit("person", setContactPerson)} maxLength={120} autoComplete="name" />
              </Field>
              <Field id="f-contactPhone" label="Contact number" required error={errFor("contactPhone")}>
                <input id="f-contactPhone" className="field" data-auto={autoKeys.has("phone")} type="tel" value={contactPhone} onChange={edit("phone", setContactPhone)} maxLength={20} placeholder="9123 4567" autoComplete="tel" />
              </Field>
            </div>
          </Card>

          {/* 03 Request */}
          <Card id="s-request" n="03" title="What do you need?">
            <div className="grid grid-cols-2 gap-3 xl:grid-cols-4" role="group" aria-label="Type of service">
              {SERVICE_TYPES.map((t) => {
                const I = TYPE_ICON[t.icon];
                const on = serviceType === t.value;
                return (
                  <button key={t.value} type="button" aria-pressed={on} onClick={() => setServiceType(t.value)}
                    className={`group flex flex-col gap-3 rounded-xl border p-4 text-left transition ${on ? "border-signal bg-signal/10 shadow-[0_0_0_3px_rgb(255_107_44/0.15)]" : "border-line bg-navy-950/40 hover:border-steel-400"}`}>
                    <span className={`grid h-10 w-10 place-items-center rounded-lg ${on ? "bg-signal text-ink" : "bg-navy-800 text-steel-200"}`}><I size={20} /></span>
                    <span>
                      <span className="block font-semibold">{t.value}</span>
                      <span className="mt-0.5 block text-[13px] text-steel-400">{t.sub}</span>
                    </span>
                  </button>
                );
              })}
            </div>

            <div className="flex flex-col gap-2">
              <span className="label" id="sys-label">MQuest product / system <span className="text-signal">*</span></span>
              <div className="grid grid-cols-[repeat(auto-fill,minmax(104px,1fr))] gap-2" role="group" aria-labelledby="sys-label">
                {SYSTEMS.map((s) => {
                  const I = SYSTEM_ICON[s];
                  const on = system === s;
                  return (
                    <button key={s} type="button" aria-pressed={on} onClick={() => { setSystem(s); setFault(""); }}
                      className={`flex min-h-[84px] flex-col items-center justify-center gap-2 rounded-xl border px-2 py-3 text-center text-[13px] font-medium transition ${on ? "border-pulse bg-pulse/10 text-white" : "border-line bg-navy-950/40 text-steel-300 hover:border-steel-400"}`}>
                      <I size={22} className={on ? "text-pulse" : ""} />
                      {s}
                    </button>
                  );
                })}
              </div>
            </div>

            <div className="grid gap-4 sm:grid-cols-2">
              <Field id="f-equipment" label="Module / equipment affected">
                <select id="f-equipment" className="field" value={equipment} onChange={(e) => setEquipment(e.target.value)}>
                  {EQUIPMENT.map((x) => (<option key={x}>{x}</option>))}
                </select>
              </Field>
              <Field id="f-equipmentLocation" label="Location of the equipment">
                <input id="f-equipmentLocation" className="field" value={equipmentLocation} onChange={(e) => setEquipmentLocation(e.target.value)} placeholder="e.g. Level 3, main entrance" maxLength={200} />
              </Field>
            </div>

            {isFault && (
              <div className="flex flex-col gap-5 rounded-xl border border-line bg-navy-950/40 p-5">
                <div className="flex flex-col gap-2">
                  <span className="label" id="fault-label">What is the problem? Tap the closest match {serviceType === "Fault / Repair" && <span className="text-signal">*</span>}</span>
                  <div className="flex flex-wrap gap-2" role="group" aria-labelledby="fault-label" id="f-fault" tabIndex={-1}>
                    {faults.map((f) => (
                      <button key={f} type="button" className="chip" aria-pressed={fault === f} onClick={() => setFault(fault === f ? "" : f)}>
                        {fault === f && <Icon.Check size={14} />}{f}
                      </button>
                    ))}
                  </div>
                  {errFor("fault") && <p className="text-sm text-red-300">{errFor("fault")}</p>}
                </div>
                <Field id="f-description" label="Describe it in your own words">
                  <textarea id="f-description" className="field min-h-24" rows={3} value={description} onChange={(e) => setDescription(e.target.value)} maxLength={2000} placeholder="e.g. Exit gantry at level 3 stays shut, red light on" />
                </Field>
                <div className="grid gap-4 sm:grid-cols-2">
                  <Field id="f-problemStarted" label="When did it start?">
                    <input id="f-problemStarted" className="field [color-scheme:dark]" type="datetime-local" value={problemStarted} onChange={(e) => setProblemStarted(e.target.value)} />
                  </Field>
                  <div className="flex flex-col gap-2">
                    <span className="label">Is the system down?</span>
                    <button type="button" role="switch" aria-checked={systemDown} onClick={() => setSystemDown(!systemDown)}
                      className={`flex min-h-12 items-center justify-between rounded-lg border px-4 text-left text-[15px] transition ${systemDown ? "border-alert bg-alert/15 text-red-100" : "border-line bg-navy-900/80 text-steel-200"}`}>
                      <span>{systemDown ? "Yes – not working at all" : "No – partly working"}</span>
                      <span className={`relative h-6 w-11 rounded-full transition ${systemDown ? "bg-alert" : "bg-navy-700"}`} aria-hidden="true">
                        <span className={`absolute top-0.5 h-5 w-5 rounded-full bg-white transition-all ${systemDown ? "left-[22px]" : "left-0.5"}`} />
                      </span>
                    </button>
                  </div>
                </div>
              </div>
            )}

            {isInstall && (
              <div className="grid gap-4 rounded-xl border border-line bg-navy-950/40 p-5 sm:grid-cols-2">
                <Field id="f-installDate" label="Required installation date" required error={errFor("installDate")}>
                  <input id="f-installDate" className="field [color-scheme:dark]" type="date" value={installDate} onChange={(e) => setInstallDate(e.target.value)} />
                </Field>
                <Field id="f-installDetails" label="Installation details / requirements" className="sm:col-span-2">
                  <textarea id="f-installDetails" className="field min-h-24" rows={3} value={installDetails} onChange={(e) => setInstallDetails(e.target.value)} maxLength={2000} />
                </Field>
              </div>
            )}

            {isFeature && (
              <div className="grid gap-4 rounded-xl border border-line bg-navy-950/40 p-5">
                <Field id="f-featureRequest" label="What feature do you want?" required error={errFor("featureRequest")}>
                  <textarea id="f-featureRequest" className="field" rows={2} value={featureRequest} onChange={(e) => setFeatureRequest(e.target.value)} maxLength={2000} />
                </Field>
                <Field id="f-featureReason" label="Why do you need this feature?">
                  <textarea id="f-featureReason" className="field" rows={2} value={featureReason} onChange={(e) => setFeatureReason(e.target.value)} maxLength={2000} />
                </Field>
              </div>
            )}

            <div className="flex flex-col gap-2">
              <span className="label" id="urg-label">How urgent is this?</span>
              <div className="grid grid-cols-2 gap-2 md:grid-cols-4" role="group" aria-labelledby="urg-label">
                {URGENCY.map((u, i) => (
                  <button key={u} type="button" aria-pressed={urgency === u} onClick={() => setUrgency(u)}
                    className={`min-h-12 rounded-lg border px-3 py-2 text-sm font-medium transition ${urgency === u ? URGENCY_TONE[i] : "border-line bg-navy-950/40 text-steel-300 hover:border-steel-400"}`}>
                    {u}
                  </button>
                ))}
              </div>
            </div>
          </Card>

          {/* 04 Submit */}
          <Card id="s-submit" n="04" title="Anything else?">
            <Field id="f-remarks" label="Remarks">
              <textarea id="f-remarks" className="field" rows={3} value={remarks} onChange={(e) => setRemarks(e.target.value)} maxLength={2000} placeholder="Access instructions, best time to visit, photos you can send…" />
            </Field>
            {/* Honeypot – hidden from people, bots fill it in */}
            <div className="absolute -left-[9999px] h-px w-px overflow-hidden" aria-hidden="true">
              <label htmlFor="website">Website</label>
              <input id="website" tabIndex={-1} autoComplete="off" value={website} onChange={(e) => setWebsite(e.target.value)} />
            </div>
            <label className="flex cursor-pointer items-start gap-3 text-sm text-steel-300" id="f-consent">
              <input type="checkbox" checked={consent} onChange={(e) => setConsent(e.target.checked)} className="mt-0.5 h-5 w-5 shrink-0 accent-[#FF6B2C]" />
              <span>
                I agree that MQuest may store these details to handle this request and pre-fill my next one, in line with the PDPA. <span className="text-signal">*</span>
              </span>
            </label>
            {error && (
              <p role="alert" className="flex items-center gap-2 rounded-lg border border-alert/40 bg-alert/10 px-4 py-3 text-sm text-red-200">
                <Icon.Alert size={16} /> {error.message}
              </p>
            )}
            <div className="flex flex-wrap items-center gap-4">
              <button type="submit" className="btn-signal px-7 text-base" disabled={pending}>
                {pending ? "Sending…" : "Submit service call"} <Icon.Arrow size={18} />
              </button>
              <span className="flex items-center gap-2 text-sm text-steel-400"><Icon.Lock size={15} className="text-ok" /> Sent securely over HTTPS</span>
            </div>
          </Card>
        </form>

        {/* Live ticket */}
        <aside className="lg:block">
          <div className="sticky top-24 space-y-4">
            <div className="relative overflow-hidden rounded-2xl border border-line bg-navy-900">
              <div className="flex items-center justify-between border-b border-dashed border-line px-5 py-4">
                <span className="tag text-steel-300">Work order · draft</span>
                <span className="font-mono text-xs text-signal">CSR ——</span>
              </div>
              <dl className="space-y-3 px-5 py-5 text-sm">
                {[
                  ["Organisation", orgName || "—"],
                  ["Contact", contactPerson ? `${contactPerson}${contactPhone ? " · " + contactPhone : ""}` : "—"],
                  ["Service", serviceType],
                  ["System", `${system}${equipment !== "Not sure" ? " · " + equipment : ""}`],
                  ["Problem", isFault ? fault || "—" : "—"],
                  ["Urgency", urgency],
                ].map(([k, v]) => (
                  <div key={k}>
                    <dt className="tag !text-[10px] text-steel-400">{k}</dt>
                    <dd className="mt-0.5 font-medium text-white">{v}</dd>
                  </div>
                ))}
                {isFault && systemDown && (
                  <div className="flex items-center gap-2 rounded-lg bg-alert/15 px-3 py-2 text-xs font-semibold text-red-200"><Icon.Alert size={14} /> SYSTEM DOWN</div>
                )}
              </dl>
              <div className="flex h-3 justify-between px-2" aria-hidden="true">
                {Array.from({ length: 18 }).map((_, i) => (<span key={i} className="h-3 w-3 -translate-y-1.5 rounded-full bg-navy-950" />))}
              </div>
            </div>
            <div className="rounded-2xl border border-signal/30 bg-signal/[0.07] p-5 text-sm leading-relaxed text-orange-100">
              <b className="text-white">Under warranty?</b> Your organisation&apos;s contract and response time are checked by our service desk when your request arrives.
            </div>
            <a href="tel:+6563772377" className="flex items-center gap-3 rounded-2xl border border-line bg-navy-900/60 p-5 text-sm text-steel-300 transition hover:border-steel-400">
              <Icon.Phone size={18} className="text-pulse" />
              <span>Emergency? Call <b className="text-white">6377 2377</b></span>
            </a>
          </div>
        </aside>
      </div>
    </div>
  );
}

function Card({ id, n, title, hint, children }: { id: string; n: string; title: string; hint?: string; children: React.ReactNode }) {
  return (
    <section id={id} className="panel relative scroll-mt-24 p-5 sm:p-7" aria-labelledby={`${id}-h`}>
      <div className="mb-5 flex flex-wrap items-baseline justify-between gap-2">
        <h2 id={`${id}-h`} className="flex items-baseline gap-3 font-display text-xl font-semibold">
          <span className="font-mono text-sm text-pulse">{n}</span>
          {title}
        </h2>
        {hint && <span className="text-[13px] text-steel-400">{hint}</span>}
      </div>
      <div className="flex flex-col gap-5">{children}</div>
    </section>
  );
}

function Field({ id, label, required, error, className = "", children }: { id: string; label: string; required?: boolean; error?: string; className?: string; children: React.ReactNode }) {
  return (
    <div className={`flex flex-col gap-1.5 ${className}`}>
      <label htmlFor={id} className="label">
        {label} {required && <span className="text-signal">*</span>}
      </label>
      {children}
      {error && <p className="text-sm text-red-300">{error}</p>}
    </div>
  );
}

function Success({ csr, email, emailed }: { csr: string; email: string; emailed: boolean }) {
  const [copied, setCopied] = useState(false);
  return (
    <div className="relative mx-auto max-w-2xl px-5 py-20 sm:px-8">
      <div className="panel overflow-hidden text-center">
        <div className="bg-blueprint relative px-8 pb-10 pt-12">
          <span className="mx-auto grid h-16 w-16 place-items-center rounded-full border border-ok/40 bg-ok/15 text-ok"><Icon.Check size={32} /></span>
          <h1 className="mt-6 font-display text-3xl font-bold">Request received</h1>
          <p className="mt-3 text-steel-300">Our service desk has your request. Keep this number to track it.</p>
          <div className="mx-auto mt-8 inline-flex items-center gap-3 rounded-xl border border-pulse/40 bg-navy-950 px-6 py-4">
            <span className="tag text-steel-400">CSR No</span>
            <span className="font-mono text-3xl font-semibold text-pulse">{csr}</span>
            <button type="button" aria-label="Copy CSR number" className="rounded-lg p-2 text-steel-300 hover:bg-white/5 hover:text-white"
              onClick={() => navigator.clipboard?.writeText(csr).then(() => setCopied(true))}>
              {copied ? <Icon.Check size={18} /> : <Icon.Copy size={18} />}
            </button>
          </div>
          {emailed ? (
            <p className="mx-auto mt-6 flex max-w-md items-start justify-center gap-2 rounded-lg border border-ok/30 bg-ok/10 px-4 py-3 text-sm text-emerald-100">
              <Icon.Mail size={16} className="mt-0.5 shrink-0" /> <span>We&apos;ve emailed this CSR number to <b className="break-all">{email}</b>. Check your spam folder if you don&apos;t see it.</span>
            </p>
          ) : (
            <p className="mx-auto mt-6 max-w-md rounded-lg border border-warn/40 bg-warn/10 px-4 py-3 text-sm text-amber-100">
              Please write down or copy this CSR number – we couldn&apos;t email it to you right now.
            </p>
          )}
          <p className="mx-auto mt-4 max-w-md text-sm text-steel-400">
            Next time, choose <b className="text-steel-200">&ldquo;Use my email &amp; CSR No&rdquo;</b> and enter <b className="break-all text-steel-200">{email}</b> with this CSR number – your details will be filled in for you.
          </p>
        </div>
        <div className="flex flex-wrap justify-center gap-3 border-t border-line p-6">
          <Link href={`/track?csr=${encodeURIComponent(csr)}`} className="btn-signal">Track this request</Link>
          <Link href="/" className="btn-ghost">Back to home</Link>
        </div>
      </div>
    </div>
  );
}
