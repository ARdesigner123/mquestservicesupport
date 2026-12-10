import type { Metadata } from "next";
import { staffPage } from "@/lib/staff-guard";
import { StaffShell } from "@/components/StaffShell";
import { CustomerEditor } from "@/components/staff/CustomerEditor";
import { allCustomers } from "@/lib/data";

export const metadata: Metadata = { title: "Customers", robots: { index: false } };

export default async function CustomersPage() {
  const user = await staffPage("/staff/customers");
  const customers = await allCustomers();
  return (
    <StaffShell user={user} active="/staff/customers">
      <main className="mx-auto max-w-[1400px] px-5 py-8 sm:px-8">
        <span className="tag text-navy-700">Master data</span>
        <h1 className="mt-1 font-display text-3xl font-bold tracking-tight">Customers</h1>
        <p className="mt-1 max-w-2xl text-[15px] text-slate-600">
          Address, site and department here auto-fill the customer form. Contact person and phone are only used by staff – customers see their own saved details.
        </p>
        <CustomerEditor customers={customers.map((c) => ({ ...c }))} />
      </main>
    </StaffShell>
  );
}
