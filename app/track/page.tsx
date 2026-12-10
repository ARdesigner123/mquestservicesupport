import type { Metadata } from "next";
import { SiteHeader, SiteFooter } from "@/components/SiteHeader";
import { TrackForm } from "@/components/TrackForm";
import { csrRe } from "@/lib/validation";

export const metadata: Metadata = { title: "Track a request" };

export default async function TrackPage({ searchParams }: { searchParams: Promise<{ csr?: string }> }) {
  const { csr } = await searchParams;
  return (
    <div className="flex min-h-screen flex-col bg-navy-950 text-white">
      <SiteHeader />
      <main className="relative flex-1">
        <div className="bg-blueprint bg-blueprint-fade absolute inset-0" aria-hidden="true" />
        <div className="relative mx-auto max-w-3xl px-5 py-16 sm:px-8 sm:py-24">
          <span className="tag text-pulse">Service status</span>
          <h1 className="mt-3 font-display text-4xl font-bold tracking-tight sm:text-5xl">Track a request</h1>
          <p className="mt-4 text-lg text-steel-300">For your security we ask for both the CSR number and the email address you used.</p>
          <div className="panel mt-10 p-6 sm:p-8">
            <TrackForm initialCsr={csr && csrRe.test(csr) ? csr : ""} />
          </div>
        </div>
      </main>
      <SiteFooter />
    </div>
  );
}
