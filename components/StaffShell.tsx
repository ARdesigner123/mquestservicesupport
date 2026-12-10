import Link from "next/link";
import { Logo } from "./Logo";
import { Icon } from "./icons";
import { staffSignOut } from "@/app/actions/staff";

const NAV = [
  { href: "/staff", label: "Service calls", I: Icon.List },
  { href: "/staff/templates", label: "Customer templates", I: Icon.History },
  { href: "/staff/customers", label: "Customer list", I: Icon.Building },
];

export function StaffShell({ user, active, children }: { user: { email: string; name: string }; active: string; children: React.ReactNode }) {
  return (
    <div className="min-h-screen bg-slate-100 text-slate-900 lg:grid lg:grid-cols-[248px_1fr]">
      <aside className="bg-navy-950 text-white lg:sticky lg:top-0 lg:h-screen">
        <div className="flex h-full flex-col gap-2 p-4 lg:p-5">
          <div className="flex items-center justify-between gap-4 lg:block">
            <Link href="/staff" className="block rounded-lg lg:mb-8"><Logo sub="Staff portal" /></Link>
            <form action={staffSignOut} className="lg:hidden"><button className="rounded-lg p-2 text-steel-300 hover:text-white" aria-label="Sign out"><Icon.Logout /></button></form>
          </div>
          <nav aria-label="Staff" className="-mx-4 flex gap-1 overflow-x-auto px-4 [scrollbar-width:none] lg:mx-0 lg:flex-col lg:px-0">
            {NAV.map(({ href, label, I }) => (
              <Link key={href} href={href} aria-current={active === href ? "page" : undefined}
                className={`flex shrink-0 items-center gap-3 rounded-lg px-3 py-2.5 text-[15px] transition ${active === href ? "bg-white/10 font-semibold text-white" : "text-steel-300 hover:bg-white/5 hover:text-white"}`}>
                <I size={18} /> {label}
              </Link>
            ))}
            <a href="/staff/export" className="flex shrink-0 items-center gap-3 rounded-lg px-3 py-2.5 text-[15px] text-steel-300 transition hover:bg-white/5 hover:text-white">
              <Icon.Download size={18} /> Export to Excel
            </a>
            <Link href="/service-call" className="flex shrink-0 items-center gap-3 rounded-lg px-3 py-2.5 text-[15px] text-steel-300 transition hover:bg-white/5 hover:text-white">
              <Icon.Phone size={18} /> Log a phone call
            </Link>
          </nav>
          <div className="mt-auto hidden border-t border-white/10 pt-4 lg:block">
            <div className="text-xs text-steel-400">Signed in as</div>
            <div className="truncate text-sm font-semibold" title={user.email}>{user.email}</div>
            <form action={staffSignOut}>
              <button className="mt-3 flex items-center gap-2 text-sm text-steel-300 hover:text-white"><Icon.Logout size={16} /> Sign out</button>
            </form>
          </div>
        </div>
      </aside>
      <div className="min-w-0">{children}</div>
    </div>
  );
}
