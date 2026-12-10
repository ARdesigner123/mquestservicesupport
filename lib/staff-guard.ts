import "server-only";
import { redirect } from "next/navigation";
import { currentUser } from "@/auth";

/** For staff pages: redirect to the login page unless signed-in staff. */
export async function staffPage(path: string) {
  const u = await currentUser();
  if (!u || u.role !== "staff") redirect(`/staff/login?next=${encodeURIComponent(path)}`);
  return u;
}
