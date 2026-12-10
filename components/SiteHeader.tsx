import Link from "next/link";
import { Logo } from "./Logo";
import { Icon } from "./icons";
import { currentUser } from "@/auth";

export async function SiteHeader() {
  // Staff who are already signed in get a "Dashboard" button instead of "Staff login".
  const user = await currentUser().catch(() => null);
  const isStaff = user?.role === "staff";
  const staffHref = isStaff ? "/staff" : "/staff/login";
  const staffLabel = isStaff ? "Dashboard" : "Staff login";

  return (
    <header className="sticky top-0 z-40 border-b border-white/[0.06] bg-navy-950/85 backdrop-blur-md">
      <div className="mx-auto flex max-w-7xl items-center justify-between gap-3 px-4 py-3 sm:px-8">
        <Link href="/" aria-label="MQuest Service Support home" className="shrink-0 rounded-lg">
          <Logo />
        </Link>

        {/* Tablet & desktop */}
        <nav aria-label="Main" className="hidden items-center gap-1 text-[15px] md:flex">
          <Link href="/#systems" className="hidden rounded-lg px-3 py-2 text-steel-300 transition hover:text-white lg:inline-block">Systems</Link>
          <Link href="/track" className="whitespace-nowrap rounded-lg px-3 py-2 text-steel-300 transition hover:text-white">Track request</Link>
          <a href="tel:+6563772377" className="hidden items-center gap-2 rounded-lg px-3 py-2 text-steel-300 transition hover:text-white xl:inline-flex">
            <Icon.Phone size={16} /> 6377 2377
          </a>
          <Link href={staffHref} className="btn-ghost ml-1 !min-h-10 whitespace-nowrap !rounded-lg !px-4 !py-2 text-[14px]">
            <Icon.User size={16} /> {staffLabel}
          </Link>
          <Link href="/service-call" className="btn-signal ml-1 !min-h-10 whitespace-nowrap !rounded-lg !px-4 !py-2 text-[14px]">
            Request service <Icon.Arrow size={16} />
          </Link>
        </nav>

        {/* Phone: menu button (works without JavaScript) */}
        <details className="group relative md:hidden">
          <summary className="flex min-h-11 min-w-11 cursor-pointer list-none items-center justify-center rounded-lg border border-line text-white [&::-webkit-details-marker]:hidden" aria-label="Open menu">
            <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" aria-hidden="true" className="group-open:hidden"><path d="M4 7h16M4 12h16M4 17h16" /></svg>
            <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" aria-hidden="true" className="hidden group-open:block"><path d="M6 6l12 12M18 6L6 18" /></svg>
          </summary>
          <nav aria-label="Mobile" className="absolute right-0 top-[calc(100%+10px)] flex w-[min(86vw,320px)] flex-col gap-1 rounded-2xl border border-line bg-navy-900 p-3 shadow-2xl">
            <Link href="/service-call" className="btn-signal w-full">Request service <Icon.Arrow size={16} /></Link>
            <Link href={staffHref} className="btn-ghost w-full"><Icon.User size={16} /> {staffLabel}</Link>
            <Link href="/track" className="flex min-h-11 items-center gap-3 rounded-lg px-3 text-steel-200 hover:bg-white/5"><Icon.Search size={18} /> Track request</Link>
            <Link href="/#systems" className="flex min-h-11 items-center gap-3 rounded-lg px-3 text-steel-200 hover:bg-white/5"><Icon.Grid size={18} /> Systems</Link>
            <a href="tel:+6563772377" className="flex min-h-11 items-center gap-3 rounded-lg px-3 text-steel-200 hover:bg-white/5"><Icon.Phone size={18} /> Call 6377 2377</a>
          </nav>
        </details>
      </div>
    </header>
  );
}

export function SiteFooter() {
  return (
    <footer className="border-t border-white/[0.06] bg-ink text-steel-300">
      <div className="mx-auto grid max-w-7xl gap-10 px-5 py-12 sm:px-8 md:grid-cols-[1.4fr_1fr_1fr]">
        <div className="space-y-4">
          <Logo />
          <p className="max-w-sm text-sm leading-relaxed text-steel-400">
            Engineering, installation and maintenance support for access control, safety and IoT systems across Singapore.
          </p>
        </div>
        <div className="space-y-3 text-sm">
          <div className="tag text-steel-400">Contact</div>
          <p className="flex gap-2"><Icon.Pin size={16} className="mt-0.5 shrink-0 text-pulse" />8 Kaki Bukit Road 2, #03-01/02 Ruby Warehouse Complex, Singapore 417841</p>
          <a href="tel:+6563772377" className="flex gap-2 hover:text-white"><Icon.Phone size={16} className="mt-0.5 text-pulse" />Office: 6377 2377</a>
        </div>
        <div className="space-y-3 text-sm">
          <div className="tag text-steel-400">Support</div>
          <Link href="/service-call" className="block hover:text-white">Request service</Link>
          <Link href="/track" className="block hover:text-white">Track a request</Link>
          <Link href="/staff" className="block text-steel-400 hover:text-white">Staff portal</Link>
        </div>
      </div>
      <div className="border-t border-white/[0.06]">
        <div className="mx-auto flex max-w-7xl flex-wrap items-center justify-between gap-3 px-5 py-5 text-xs text-steel-400 sm:px-8">
          <span>© {new Date().getFullYear()} MQuest Pte Ltd</span>
          <span className="flex items-center gap-2"><Icon.Lock size={14} className="text-ok" /> Secured with HTTPS · data encrypted in transit and at rest</span>
        </div>
      </div>
    </footer>
  );
}
