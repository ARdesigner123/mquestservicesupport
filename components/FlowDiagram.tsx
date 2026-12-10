// Hero illustration: how a service request travels. Pure SVG + CSS animation.
export function FlowDiagram() {
  const nodes = [
    { x: 70, y: 70, label: "YOUR SITE", sub: "Fault reported", color: "#FF6B2C" },
    { x: 330, y: 70, label: "SERVICE DESK", sub: "CSR issued", color: "#22D3EE" },
    { x: 330, y: 250, label: "ENGINEER", sub: "Parts packed · on site", color: "#22D3EE" },
    { x: 70, y: 250, label: "SIGNED OFF", sub: "Report & rating", color: "#34D399" },
  ];
  return (
    <div className="panel relative overflow-hidden p-5 shadow-[0_30px_80px_-30px_rgb(34_211_238/0.35)]">
      <div className="mb-4 flex items-center justify-between">
        <span className="tag text-steel-300">Request flow</span>
        <span className="flex gap-1.5" aria-hidden="true">
          <span className="h-2.5 w-2.5 rounded-full bg-signal/80" />
          <span className="h-2.5 w-2.5 rounded-full bg-warn/80" />
          <span className="h-2.5 w-2.5 rounded-full bg-ok/80" />
        </span>
      </div>
      <svg viewBox="0 0 400 320" className="w-full" role="img" aria-label="A request goes from your site to the MQuest service desk, then to an engineer on site, and ends with a signed report.">
        <defs>
          <pattern id="dots" width="16" height="16" patternUnits="userSpaceOnUse">
            <circle cx="1" cy="1" r="1" fill="#22D3EE" opacity="0.18" />
          </pattern>
          <linearGradient id="beam" x1="0" x2="1">
            <stop offset="0" stopColor="#22D3EE" stopOpacity="0" />
            <stop offset="0.5" stopColor="#22D3EE" stopOpacity="0.5" />
            <stop offset="1" stopColor="#22D3EE" stopOpacity="0" />
          </linearGradient>
        </defs>
        <rect width="400" height="320" fill="url(#dots)" />
        <path id="loop" d="M70 70 H330 V250 H70 Z" fill="none" stroke="#1F3A5F" strokeWidth="2" />
        <path d="M70 70 H330 V250 H70 Z" fill="none" stroke="#22D3EE" strokeWidth="2" strokeDasharray="6 14" className="animate-dash" opacity="0.8" />
        {[0, 1, 2].map((i) => (
          <circle key={i} r="4" fill="#FF9A3D">
            <animateMotion dur="9s" repeatCount="indefinite" begin={`${i * 3}s`}>
              <mpath href="#loop" />
            </animateMotion>
          </circle>
        ))}
        <rect x="0" y="0" width="400" height="2" fill="url(#beam)" className="animate-scan" />
        {nodes.map((n) => (
          <g key={n.label} transform={`translate(${n.x} ${n.y})`}>
            <circle r="22" fill="#0B1A2E" stroke={n.color} strokeWidth="2" />
            <circle r="6" fill={n.color} />
            <circle r="6" fill={n.color} opacity="0.4" className="animate-pulse-dot" style={{ transformOrigin: "center", transformBox: "fill-box" }} />
            <text y="44" textAnchor="middle" fill="#fff" fontSize="12" fontFamily="var(--font-jetbrains)" letterSpacing="1.5">{n.label}</text>
            <text y="60" textAnchor="middle" fill="#8AA0BD" fontSize="11" fontFamily="var(--font-inter)">{n.sub}</text>
          </g>
        ))}
        <g transform="translate(200 160)">
          <rect x="-58" y="-18" width="116" height="36" rx="8" fill="#07111F" stroke="#1F3A5F" />
          <text textAnchor="middle" y="5" fill="#22D3EE" fontSize="12" fontFamily="var(--font-jetbrains)" letterSpacing="1">CSR NO. ISSUED</text>
        </g>
      </svg>
    </div>
  );
}
