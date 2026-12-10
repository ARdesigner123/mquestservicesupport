const MAP: Record<string, string> = {
  New: "bg-sky-100 text-sky-800 ring-sky-200",
  Assigned: "bg-indigo-100 text-indigo-800 ring-indigo-200",
  "In progress": "bg-violet-100 text-violet-800 ring-violet-200",
  "Pending spares": "bg-amber-100 text-amber-900 ring-amber-200",
  "Follow-up needed": "bg-orange-100 text-orange-900 ring-orange-200",
  Completed: "bg-emerald-100 text-emerald-800 ring-emerald-200",
  Cancelled: "bg-slate-100 text-slate-700 ring-slate-200",
};
export function StatusBadge({ status }: { status: string }) {
  return (
    <span className={`inline-flex items-center gap-1.5 whitespace-nowrap rounded-full px-2.5 py-1 text-xs font-semibold ring-1 ring-inset ${MAP[status] ?? MAP.Cancelled}`}>
      <span className="h-1.5 w-1.5 rounded-full bg-current" aria-hidden="true" />
      {status}
    </span>
  );
}
