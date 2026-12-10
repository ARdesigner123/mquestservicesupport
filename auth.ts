import NextAuth, { type NextAuthConfig } from "next-auth";
import Google from "next-auth/providers/google";
import Credentials from "next-auth/providers/credentials";
import { z } from "zod";
import { isStaffEmail } from "@/lib/roles";
import { q } from "@/lib/db";
import { rateLimit, audit } from "@/lib/security";
import { verifyPassword, DUMMY_HASH } from "@/lib/password";

export type Role = "staff" | "customer";

const loginSchema = z.object({
  email: z.string().trim().toLowerCase().pipe(z.email().max(254)),
  password: z.string().min(1).max(200),
});

const providers: NextAuthConfig["providers"] = [];

export const googleEnabled = !!(process.env.AUTH_GOOGLE_ID && process.env.AUTH_GOOGLE_SECRET);
if (googleEnabled) {
  providers.push(
    Google({
      // Always show the account chooser so a shared tablet doesn't silently reuse an account.
      authorization: { params: { prompt: "select_account" } },
    }),
  );
}

// Staff email + password. Accounts live in the staff_users table (add them with `npm run staff:add`).
providers.push(
  Credentials({
    id: "password",
    name: "Staff email & password",
    credentials: { email: { label: "Email", type: "email" }, password: { label: "Password", type: "password" } },
    authorize: async (raw, request) => {
      const parsed = loginSchema.safeParse(raw);
      if (!parsed.success) return null;
      const { email, password } = parsed.data;
      const ip = request?.headers?.get("x-forwarded-for")?.split(",")[0]?.trim() || request?.headers?.get("x-real-ip") || "unknown";

      // Brute-force protection: per account and per network.
      const okEmail = await rateLimit("login-email", email, 5, 15 * 60);
      const okIp = await rateLimit("login-ip", ip, 20, 15 * 60);
      if (!okEmail || !okIp) {
        await audit(email, "login_blocked_rate_limit");
        return null;
      }

      const rows = await q<{ email: string; name: string; password_hash: string; active: boolean }>(
        `SELECT email, name, password_hash, active FROM staff_users WHERE email = $1`,
        [email],
      );
      const user = rows[0];
      const valid = await verifyPassword(password, user?.password_hash ?? DUMMY_HASH);
      if (!user || !user.active || !valid) {
        await audit(email, "login_failed");
        return null;
      }
      await q(`UPDATE staff_users SET last_login_at = now() WHERE email = $1`, [email]);
      await audit(email, "login_password");
      return { id: email, email, name: user.name || email.split("@")[0], role: "staff" as Role };
    },
  }),
);

async function staffInDb(email: string) {
  const rows = await q(`SELECT 1 FROM staff_users WHERE email = $1 AND active`, [email.toLowerCase()]);
  return rows.length > 0;
}

export const { handlers, auth, signIn, signOut } = NextAuth({
  providers,
  session: { strategy: "jwt", maxAge: 8 * 60 * 60 }, // 8-hour sessions
  pages: { signIn: "/staff/login", error: "/staff/login" },
  trustHost: true,
  callbacks: {
    async signIn({ account, profile }) {
      // Only accept Google accounts whose email Google has verified.
      if (account?.provider === "google") return profile?.email_verified === true;
      return true;
    },
    async jwt({ token, user, account }) {
      if (user) {
        // Decide the role once, at sign-in.
        if (account?.provider === "password") token.role = "staff";
        else {
          const email = token.email ?? "";
          token.role = isStaffEmail(email) || (email && (await staffInDb(email))) ? "staff" : "customer";
        }
      }
      if (!token.role) token.role = isStaffEmail(token.email) ? "staff" : "customer";
      return token;
    },
    async session({ session, token }) {
      if (session.user) (session.user as { role?: Role }).role = token.role as Role;
      return session;
    },
  },
});

export async function currentUser(): Promise<{ email: string; name: string; role: Role } | null> {
  const s = await auth();
  const email = s?.user?.email;
  if (!email) return null;
  const role = (s.user as { role?: Role }).role === "staff" ? "staff" : "customer";
  return { email, name: s.user?.name ?? email, role };
}

/** Throws unless the caller is signed-in MQuest staff. Use in every staff action/route. */
export async function requireStaff() {
  const u = await currentUser();
  if (!u || u.role !== "staff") throw new Error("Not authorised");
  return u;
}
