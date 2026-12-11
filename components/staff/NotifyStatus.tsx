"use client";

import { useState, useTransition } from "react";
import { resendNotification } from "@/app/actions/staff";
import { Icon } from "@/components/icons";

type Item = { channel: "email" | "whatsapp"; label: string; status: string; sentAt: string | null };

function describe(status: string, sentAt: string | null) {
  if (status === "sent") return { tone: "bg-emerald-100 text-emerald-800", text: `Sent${sentAt ? " · " + new Date(sentAt).toLocaleString("en-SG", { dateStyle: "medium", timeStyle: "short", timeZone: "Asia/Singapore" }) : ""}` };
  if (status === "skipped") return { tone: "bg-slate-100 text-slate-700", text: "Not set up" };
  if (status.startsWith("failed")) return { tone: "bg-red-100 text-red-800", text: "Failed" };
  return { tone: "bg-slate-100 text-slate-700", text: "Not sent" };
}

export function NotifyStatus({ csr, items }: { csr: string; items: Item[] }) {
  const [msg, setMsg] = useState("");
  const [pending, start] = useTransition();
  return (
    <section className="scard p-6">
      <h2 className="font-display text-lg font-semibold">Notifications</h2>
      <ul className="mt-4 space-y-3">
        {items.map((it) => {
          const d = describe(it.status, it.sentAt);
          return (
            <li key={it.channel} className="flex flex-wrap items-center justify-between gap-2">
              <div className="min-w-0">
                <div className="flex items-center gap-2 text-sm font-medium">
                  {it.channel === "email" ? <Icon.Mail size={16} className="text-slate-500" /> : <Icon.Bell size={16} className="text-slate-500" />}
                  {it.label}
                </div>
                <span className={`mt-1 inline-block rounded-full px-2 py-0.5 text-xs font-semibold ${d.tone}`}>{d.text}</span>
                {it.status.startsWith("failed") && <p className="mt-1 break-words text-xs text-red-700">{it.status.replace(/^failed:\s*/, "")}</p>}
              </div>
              <button type="button" disabled={pending}
                onClick={() => start(async () => { setMsg(""); const r = await resendNotification(csr, it.channel); setMsg(r.ok ? `${it.label}: sent.` : `${it.label}: ${r.error}`); })}
                className="min-h-10 rounded-lg border border-slate-300 px-3 text-sm font-semibold text-navy-900 hover:border-navy-700 disabled:opacity-50">
                {it.status === "sent" ? "Send again" : "Send"}
              </button>
            </li>
          );
        })}
      </ul>
      {msg && <p role="status" className="mt-3 break-words text-sm text-slate-600">{msg}</p>}
    </section>
  );
}
