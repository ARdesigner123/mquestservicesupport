import Link from "next/link";
import { SiteHeader, SiteFooter } from "@/components/SiteHeader";
import { FlowDiagram } from "@/components/FlowDiagram";
import { Icon, SYSTEM_ICON } from "@/components/icons";
import { SYSTEMS } from "@/lib/catalog";
import { TrackForm } from "@/components/TrackForm";
import { publicStats } from "@/lib/data";

const SYSTEM_BLURB: Record<string, string> = {
  "Library Gantry": "Entry & exit gantries, RFID security gates",
  SafeAccess: "Secure access & visitor control",
  Turnstile: "Tripod, flap & full-height turnstiles",
  "Door Access": "Card, PIN & biometric door control",
  EZCall: "Help-point & emergency call units",
  Carpark: "Barrier gates & vehicle access",
  Golf: "Golf facility access & systems",
};

export default async function Home() {
  // Live numbers straight from the database (no made-up figures).
  const stats = await publicStats().catch(() => null);
  const fmtN = (n: number) => n.toLocaleString("en-SG");
  const figures: [string, string][] = [
    [String(SYSTEMS.length), "systems supported"],
    [stats ? fmtN(stats.total) : "–", "service requests logged"],
    [stats ? fmtN(stats.completed) : "–", "requests completed"],
  ];
  return (
    <div className="min-h-screen bg-navy-950 text-white">
      <SiteHeader />

      {/* HERO */}
      <section className="relative overflow-hidden">
        <div className="bg-blueprint bg-blueprint-fade absolute inset-0" aria-hidden="true" />
        <div className="pointer-events-none absolute -top-40 right-[-10%] h-[520px] w-[520px] rounded-full bg-pulse/10 blur-[120px]" aria-hidden="true" />
        <div className="pointer-events-none absolute bottom-[-200px] left-[-10%] h-[420px] w-[420px] rounded-full bg-signal/10 blur-[120px]" aria-hidden="true" />

        <div className="relative mx-auto grid max-w-7xl items-center gap-12 px-5 pb-20 pt-14 sm:px-8 lg:grid-cols-[1.1fr_0.9fr] lg:pb-28 lg:pt-20">
          <div>
            <div className="mb-6 inline-flex items-center gap-2 rounded-full border border-pulse/30 bg-pulse/[0.07] px-3 py-1.5">
              <span className="relative flex h-2 w-2">
                <span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-pulse opacity-60" />
                <span className="relative inline-flex h-2 w-2 rounded-full bg-pulse" />
              </span>
              <span className="tag text-pulse">IoT · Fire safety · Access engineering</span>
            </div>
            <h1 className="font-display text-[40px] font-bold leading-[1.05] tracking-tight sm:text-6xl">
              Engineering support,
              <br />
              <span className="bg-gradient-to-r from-signal via-[#ff9a3d] to-pulse bg-clip-text text-transparent">right when you need it.</span>
            </h1>
            <p className="mt-6 max-w-xl text-lg leading-relaxed text-steel-300">
              Report a fault, book an installation or request a new feature for your MQuest system. Your request goes straight to our engineers
              with a CSR number you can track.
            </p>
            <div className="mt-9 flex flex-wrap gap-3">
              <Link href="/service-call" className="btn-signal text-base">
                Start a service call <Icon.Arrow size={18} />
              </Link>
              <Link href="/track" className="btn-ghost text-base">
                <Icon.Search size={18} /> Track a request
              </Link>
            </div>
            <dl className="mt-10 grid max-w-xl grid-cols-3 gap-3 border-t border-white/[0.07] pt-6 sm:mt-12 sm:gap-4">
              {figures.map(([k, v]) => (
                <div key={v} className="flex flex-col">
                  <dt className="order-2 mt-1 text-[13px] text-steel-400">{v}</dt>
                  <dd className="order-1 font-display text-2xl font-semibold tabular-nums text-white sm:text-[28px]">{k}</dd>
                </div>
              ))}
            </dl>
          </div>
          <FlowDiagram />
        </div>
      </section>

      {/* ACTIONS */}
      <section className="relative border-y border-white/[0.06] bg-navy-900/60">
        <div className="mx-auto grid max-w-7xl gap-6 px-5 py-16 sm:px-8 lg:grid-cols-2">
          <Link
            href="/service-call"
            className="group relative overflow-hidden rounded-3xl border border-line bg-gradient-to-br from-navy-850 to-navy-950 p-8 transition hover:border-signal/60"
          >
            <div className="absolute -right-10 -top-10 h-48 w-48 rounded-full bg-signal/10 blur-3xl transition group-hover:bg-signal/20" aria-hidden="true" />
            <span className="tag text-signal">01 · Customers</span>
            <h2 className="mt-4 font-display text-3xl font-semibold">Start a service call</h2>
            <p className="mt-3 max-w-md leading-relaxed text-steel-300">
              Pick your organisation and we fill in your site details. Returning? Load your last request and just update what changed.
            </p>
            <ul className="mt-6 space-y-2 text-[15px] text-steel-200">
              {["Auto-filled organisation details", "Tap-to-select problems", "CSR number issued instantly"].map((t) => (
                <li key={t} className="flex items-center gap-2"><Icon.Check size={16} className="text-ok" />{t}</li>
              ))}
            </ul>
            <span className="mt-8 inline-flex items-center gap-2 font-semibold text-signal">
              Open the form <Icon.Arrow size={18} className="transition group-hover:translate-x-1" />
            </span>
          </Link>

          <div id="track" className="relative overflow-hidden rounded-3xl border border-line bg-navy-950 p-8">
            <div className="bg-blueprint absolute inset-0 opacity-60" aria-hidden="true" />
            <div className="relative">
              <span className="tag text-pulse">02 · Track</span>
              <h2 className="mt-4 font-display text-3xl font-semibold">Track a request</h2>
              <p className="mt-3 max-w-md leading-relaxed text-steel-300">Enter the CSR number we gave you and the email you used.</p>
              <div className="mt-6">
                <TrackForm compact />
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* SYSTEMS */}
      <section id="systems" className="mx-auto max-w-7xl scroll-mt-20 px-5 py-20 sm:px-8">
        <div className="flex flex-wrap items-end justify-between gap-6">
          <div>
            <span className="tag text-pulse">Systems we support</span>
            <h2 className="mt-3 font-display text-4xl font-semibold tracking-tight">Built, installed and maintained by MQuest</h2>
          </div>
          <p className="max-w-md text-steel-400">Choose your system in the service form and we show the right questions and send an engineer with the right spares.</p>
        </div>
        <div className="mt-10 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
          {SYSTEMS.map((s, i) => {
            const I = SYSTEM_ICON[s];
            return (
              <div key={s} className="group relative overflow-hidden rounded-2xl border border-line bg-navy-900/60 p-6 transition hover:-translate-y-0.5 hover:border-pulse/50">
                <div className="flex items-center justify-between">
                  <span className="grid h-12 w-12 place-items-center rounded-xl border border-pulse/30 bg-pulse/10 text-pulse">
                    <I size={24} />
                  </span>
                  <span className="font-mono text-xs text-steel-400">SYS-{String(i + 1).padStart(2, "0")}</span>
                </div>
                <h3 className="mt-5 font-display text-lg font-semibold">{s}</h3>
                <p className="mt-1.5 text-sm text-steel-400">{SYSTEM_BLURB[s]}</p>
              </div>
            );
          })}
          <Link href="/service-call" className="flex flex-col justify-between rounded-2xl border border-dashed border-signal/50 bg-signal/[0.05] p-6 transition hover:bg-signal/10">
            <Icon.Wrench size={26} className="text-signal" />
            <div>
              <h3 className="mt-5 font-display text-lg font-semibold">Something else?</h3>
              <p className="mt-1.5 text-sm text-steel-300">Tell us in the service form →</p>
            </div>
          </Link>
        </div>
      </section>

      {/* CAPABILITIES */}
      <section className="border-t border-white/[0.06] bg-gradient-to-b from-navy-900/40 to-navy-950">
        <div className="mx-auto grid max-w-7xl gap-6 px-5 py-20 sm:px-8 md:grid-cols-3">
          {[
            { I: Icon.Chip, c: "text-pulse border-pulse/30 bg-pulse/10", t: "IoT & smart buildings", d: "Connected controllers, sensors and help points kept online and up to date." },
            { I: Icon.Flame, c: "text-signal border-signal/30 bg-signal/10", t: "Fire & life safety", d: "Mark a fault as an emergency or the system as down, and it is highlighted to engineers on the service desk." },
            { I: Icon.Shield, c: "text-ok border-ok/30 bg-ok/10", t: "Secure by design", d: "HTTPS everywhere, verified sign-in for staff and encrypted customer records." },
          ].map(({ I, c, t, d }) => (
            <div key={t} className="rounded-2xl border border-line bg-navy-900/50 p-7">
              <span className={`grid h-12 w-12 place-items-center rounded-xl border ${c}`}><I size={24} /></span>
              <h3 className="mt-5 font-display text-xl font-semibold">{t}</h3>
              <p className="mt-2 leading-relaxed text-steel-400">{d}</p>
            </div>
          ))}
        </div>
      </section>

      <SiteFooter />
    </div>
  );
}
