export function LogoMark({ size = 40 }: { size?: number }) {
  return (
    <svg width={size} height={size} viewBox="0 0 48 48" aria-hidden="true">
      <defs>
        <linearGradient id="mq-g" x1="0" y1="0" x2="1" y2="1">
          <stop offset="0" stopColor="#FF6B2C" />
          <stop offset="1" stopColor="#FF9A3D" />
        </linearGradient>
      </defs>
      <path d="M24 2l19 11v22L24 46 5 35V13z" fill="#0B1A2E" stroke="url(#mq-g)" strokeWidth="2.5" />
      <path d="M14 32V17l10 9 10-9v15" fill="none" stroke="#fff" strokeWidth="3.2" strokeLinecap="round" strokeLinejoin="round" />
      <circle cx="24" cy="26" r="2.6" fill="#22D3EE" />
    </svg>
  );
}

export function Logo({ sub = "Service Support", tone = "dark" }: { sub?: string; tone?: "dark" | "light" }) {
  return (
    <span className="flex items-center gap-3">
      <LogoMark />
      <span className="leading-tight">
        <span className={`block font-display text-[19px] font-bold tracking-tight ${tone === "dark" ? "text-white" : "text-navy-900"}`}>
          MQuest
        </span>
        <span className={`tag block !text-[10px] ${tone === "dark" ? "text-pulse" : "text-navy-700"}`}>{sub}</span>
      </span>
    </span>
  );
}
