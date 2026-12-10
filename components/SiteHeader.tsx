import Link from "next/link";
import { Logo } from "./Logo";
import { Icon } from "./icons";

export function SiteHeader() {
  return (
    <header className="sticky top-0 z-40 border-b border-white/[0.06] bg-navy-950/80 backdrop-blur-md">
      <div className="mx-auto flex max-w-7xl flex-wrap items-center justify-between gap-3 px-5 py-3.5 sm:px-8">
        <Link href="/" aria-label="MQuest Service Support home" className="rounded-lg">
          <Logo />
        </Link>
        <nav aria-label="Main" className="flex flex-wrap items-center gap-1 text-[15px]">
          <Link href="/#systems" className="hidden rounded-lg px-3 py-2 text-steel-300 transition hover:text-white md:inline-block">Systems</Link>
          <Link href="/track" className="rounded-lg px-3 py-2 text-steel-300 transition hover:text-white">Track request</Link>
          <a href="tel:+6563772377" className="hidden items-center gap-2 rounded-lg px-3 py-2 text-steel-300 transition hover:text-white lg:inline-flex">
            <Icon.Phone size={16} /> 6377 2377
          </a>
          <Link href="/service-call" className="btn-signal ml-1 !min-h-10 !rounded-lg !px-4 !py-2 text-[14px]">
            Request service <Icon.Arrow size={16} />
          </Link>
        </nav>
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
