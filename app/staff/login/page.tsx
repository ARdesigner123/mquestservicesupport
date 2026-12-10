import type { Metadata } from "next";
import Link from "next/link";
import { redirect } from "next/navigation";
import { auth, signIn, signOut, googleEnabled, devLoginEnabled } from "@/auth";
import { isStaffEmail } from "@/lib/roles";
import { Logo } from "@/components/Logo";
import { Icon } from "@/components/icons";

export const metadata: Metadata = { title: "Staff sign in", robots: { index: false } };

const safeNext = (n?: string) => (n && n.startsWith("/staff") && !n.startsWith("//") ? n : "/staff");

export default async function StaffLogin({ searchParams }: { searchParams: Promise<{ next?: string; error?: string }> }) {
  const sp = await searchParams;
  const session = await auth();
  const email = session?.user?.email;
  const next = safeNext(sp.next);
  if (email && isStaffEmail(email)) redirect(next);

  async function google() {
    "use server";
    await signIn("google", { redirectTo: next });
  }
  async function dev(formData: FormData) {
    "use server";
    await signIn("dev", { email: String(formData.get("email") ?? ""), redirectTo: next });
  }
  async function out() {
    "use server";
    await signOut({ redirectTo: "/staff/login" });
  }

  const notStaff = (email && !isStaffEmail(email)) || sp.error === "NotStaff";

  return (
    <main className="bg-blueprint relative grid min-h-screen place-items-center px-5 py-16 text-white">
      <div className="panel w-full max-w-md p-8 shadow-[0_30px_80px_-30px_rgb(34_211_238/0.35)]">
        <Link href="/" aria-label="Home"><Logo sub="Staff portal" /></Link>
        <h1 className="mt-8 font-display text-2xl font-bold">Sign in to the staff area</h1>
        <p className="mt-2 text-sm text-steel-300">Only approved MQuest Google accounts can open the dashboard.</p>

        {notStaff && (
          <div role="alert" className="mt-6 rounded-lg border border-alert/40 bg-alert/10 p-4 text-sm text-red-200">
            {email ? <><b>{email}</b> is not on the staff list.</> : "That account is not on the staff list."} Ask your administrator to add it.
            {email && (
              <form action={out} className="mt-3"><button className="underline underline-offset-4">Sign out and use another account</button></form>
            )}
          </div>
        )}
        {sp.error && sp.error !== "NotStaff" && (
          <p role="alert" className="mt-6 rounded-lg border border-alert/40 bg-alert/10 p-4 text-sm text-red-200">Sign-in failed. Please try again.</p>
        )}

        <div className="mt-8 space-y-4">
          {googleEnabled ? (
            <form action={google}>
              <button className="flex min-h-12 w-full items-center justify-center gap-3 rounded-xl bg-white px-4 font-semibold text-slate-800 transition hover:bg-slate-100">
                <Icon.Google /> Sign in with Google
              </button>
            </form>
          ) : (
            <p className="rounded-lg border border-warn/40 bg-warn/10 p-4 text-sm text-amber-100">
              Google sign-in isn&apos;t configured yet. Set <code>AUTH_GOOGLE_ID</code> and <code>AUTH_GOOGLE_SECRET</code> (see README).
            </p>
          )}
          {devLoginEnabled && (
            <form action={dev} className="space-y-2 rounded-xl border border-dashed border-line p-4">
              <label htmlFor="dev-email" className="label">Developer login (local only)</label>
              <input id="dev-email" name="email" type="email" required className="field" placeholder="praba@mquest.com.sg" />
              <button className="btn-ghost w-full">Sign in</button>
            </form>
          )}
        </div>
        <p className="mt-8 flex items-center gap-2 text-xs text-steel-400"><Icon.Lock size={14} className="text-ok" /> Sessions expire after 8 hours. All staff actions are logged.</p>
      </div>
    </main>
  );
}
