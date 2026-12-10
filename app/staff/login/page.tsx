import type { Metadata } from "next";
import Link from "next/link";
import { redirect } from "next/navigation";
import { AuthError } from "next-auth";
import { signIn, signOut, googleEnabled, currentUser } from "@/auth";
import { Logo } from "@/components/Logo";
import { Icon } from "@/components/icons";

export const metadata: Metadata = { title: "Staff login", robots: { index: false } };

const safeNext = (n?: string) => (n && n.startsWith("/staff") && !n.startsWith("//") ? n : "/staff");

const ERRORS: Record<string, string> = {
  CredentialsSignin: "Wrong email or password. After 5 wrong tries the account is paused for 15 minutes.",
  NotStaff: "That account is not on the MQuest staff list.",
  AccessDenied: "Google could not verify that account.",
};

export default async function StaffLogin({ searchParams }: { searchParams: Promise<{ next?: string; error?: string }> }) {
  const sp = await searchParams;
  const user = await currentUser();
  const next = safeNext(sp.next);
  if (user?.role === "staff") redirect(next);

  async function passwordLogin(formData: FormData) {
    "use server";
    try {
      await signIn("password", {
        email: String(formData.get("email") ?? ""),
        password: String(formData.get("password") ?? ""),
        redirectTo: next,
      });
    } catch (e) {
      if (e instanceof AuthError) redirect(`/staff/login?error=CredentialsSignin&next=${encodeURIComponent(next)}`);
      throw e; // a successful sign-in "throws" its redirect
    }
  }
  async function google() {
    "use server";
    await signIn("google", { redirectTo: next });
  }
  async function out() {
    "use server";
    await signOut({ redirectTo: "/staff/login" });
  }

  const signedInNotStaff = user; // staff were redirected above
  const error = signedInNotStaff ? ERRORS.NotStaff : sp.error ? ERRORS[sp.error] ?? "Sign-in failed. Please try again." : "";

  return (
    <main className="bg-blueprint relative grid min-h-screen place-items-center px-5 py-16 text-white">
      <div className="panel w-full max-w-md p-8 shadow-[0_30px_80px_-30px_rgb(34_211_238/0.35)]">
        <Link href="/" aria-label="Home"><Logo sub="Staff portal" /></Link>
        <h1 className="mt-8 font-display text-2xl font-bold">Staff login</h1>
        <p className="mt-2 text-sm text-steel-300">For MQuest engineers and service desk staff.</p>

        {error && (
          <div role="alert" className="mt-6 rounded-lg border border-alert/40 bg-alert/10 p-4 text-sm text-red-200">
            {signedInNotStaff ? <><b>{user.email}</b> is not on the staff list.</> : error}
            {signedInNotStaff && (
              <form action={out} className="mt-3"><button className="underline underline-offset-4">Sign out and use another account</button></form>
            )}
          </div>
        )}

        <form action={passwordLogin} className="mt-8 space-y-4">
          <div className="flex flex-col gap-1.5">
            <label htmlFor="login-email" className="label">Email</label>
            <input id="login-email" name="email" type="email" required autoComplete="username" maxLength={254} className="field" placeholder="you@gmail.com" />
          </div>
          <div className="flex flex-col gap-1.5">
            <label htmlFor="login-password" className="label">Password</label>
            <input id="login-password" name="password" type="password" required autoComplete="current-password" maxLength={200} className="field" />
          </div>
          <button className="btn-signal w-full">Sign in <Icon.Arrow size={18} /></button>
        </form>

        {googleEnabled && (
          <>
            <div className="my-6 flex items-center gap-3 text-xs text-steel-400" aria-hidden="true">
              <span className="h-px flex-1 bg-line" />or<span className="h-px flex-1 bg-line" />
            </div>
            <form action={google}>
              <button className="flex min-h-12 w-full items-center justify-center gap-3 rounded-xl bg-white px-4 font-semibold text-slate-800 transition hover:bg-slate-100">
                <Icon.Google /> Sign in with Google
              </button>
            </form>
          </>
        )}
        <p className="mt-8 flex items-center gap-2 text-xs text-steel-400"><Icon.Lock size={14} className="text-ok" /> Sessions expire after 8 hours. Sign-ins and staff actions are logged.</p>
      </div>
    </main>
  );
}
