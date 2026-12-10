"use server";

import { signIn, signOut } from "@/auth";

export async function customerGoogleSignIn() {
  await signIn("google", { redirectTo: "/service-call?returning=1" });
}

export async function customerSignOut() {
  await signOut({ redirectTo: "/service-call" });
}
