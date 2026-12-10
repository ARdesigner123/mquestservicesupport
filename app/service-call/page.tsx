import type { Metadata } from "next";
import { auth, googleEnabled } from "@/auth";
import { SiteHeader } from "@/components/SiteHeader";
import { ServiceCallForm } from "@/components/ServiceCallForm";
import { publicCustomers } from "@/lib/data";

export const metadata: Metadata = { title: "Service call" };

export default async function ServiceCallPage() {
  const [customers, session] = await Promise.all([publicCustomers(), auth()]);
  return (
    <div className="min-h-screen bg-navy-950 text-white">
      <SiteHeader />
      <div className="relative">
        <div className="bg-blueprint bg-blueprint-fade pointer-events-none absolute inset-x-0 top-0 h-[520px]" aria-hidden="true" />
        <ServiceCallForm customers={customers} sessionEmail={session?.user?.email ?? null} googleEnabled={googleEnabled} />
      </div>
    </div>
  );
}
