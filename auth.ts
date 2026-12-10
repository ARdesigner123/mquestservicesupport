import NextAuth, { type NextAuthConfig } from "next-auth";
import Google from "next-auth/providers/google";
import Credentials from "next-auth/providers/credentials";
import { isStaffEmail } from "@/lib/roles";

const providers: NextAuthConfig["providers"] = [];

if (process.env.AUTH_GOOGLE_ID && process.env.AUTH_GOOGLE_SECRET) {
  providers.push(
    Google({
      // Always show the account chooser so a shared tablet doesn't silently reuse an account.
      authorization: { params: { prompt: "select_account" } },
    }),
  );
}

// Local testing only: lets you sign in as a staff email without Google.
// Can never be switched on in a production build.
const devLogin = process.env.NODE_ENV !== "production" && process.env.DEV_STAFF_LOGIN === "true";
if (devLogin) {
  providers.push(
    Credentials({
      id: "dev",
      name: "Developer login (local only)",
      credentials: { email: { label: "Email", type: "email" } },
      authorize: async (c) => {
        const email = String(c?.email ?? "").toLowerCase();
        return email ? { id: email, email, name: email.split("@")[0] } : null;
      },
    }),
  );
}

export const authConfigured = providers.length > 0;
export const googleEnabled = !!(process.env.AUTH_GOOGLE_ID && process.env.AUTH_GOOGLE_SECRET);
export const devLoginEnabled = devLogin;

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
    async jwt({ token }) {
      token.role = isStaffEmail(token.email) ? "staff" : "customer";
      return token;
    },
    async session({ session, token }) {
      if (session.user) (session.user as { role?: string }).role = token.role as string;
      return session;
    },
  },
});

export type Role = "staff" | "customer";
export async function currentUser(): Promise<{ email: string; name: string; role: Role } | null> {
  const s = await auth();
  const email = s?.user?.email;
  if (!email) return null;
  return { email, name: s.user?.name ?? email, role: isStaffEmail(email) ? "staff" : "customer" };
}

/** Throws unless the caller is signed-in MQuest staff. Use in every staff action/route. */
export async function requireStaff() {
  const u = await currentUser();
  if (!u || u.role !== "staff") throw new Error("Not authorised");
  return u;
}
