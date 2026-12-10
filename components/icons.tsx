import type { SVGProps } from "react";

type P = SVGProps<SVGSVGElement> & { size?: number };
const base = (size = 20, p: P) => ({
  width: size, height: size, viewBox: "0 0 24 24", fill: "none", stroke: "currentColor", strokeWidth: 1.8,
  strokeLinecap: "round" as const, strokeLinejoin: "round" as const, "aria-hidden": true, ...p,
});

export const Icon = {
  Wrench: ({ size, ...p }: P) => (<svg {...base(size, p)}><path d="M14.7 6.3a4 4 0 0 0-5.4 5.4L3 18l3 3 6.3-6.3a4 4 0 0 0 5.4-5.4l-2.6 2.6-2.4-.6-.6-2.4z" /></svg>),
  Plug: ({ size, ...p }: P) => (<svg {...base(size, p)}><path d="M9 2v6M15 2v6M6 8h12v4a6 6 0 0 1-12 0zM12 18v4" /></svg>),
  Gauge: ({ size, ...p }: P) => (<svg {...base(size, p)}><path d="M12 14l4-4M3.3 17a9 9 0 1 1 17.4 0" /><circle cx="12" cy="14" r="1.5" /></svg>),
  Spark: ({ size, ...p }: P) => (<svg {...base(size, p)}><path d="M12 3v4M12 17v4M3 12h4M17 12h4M6 6l2.5 2.5M15.5 15.5L18 18M6 18l2.5-2.5M15.5 8.5L18 6" /></svg>),
  Shield: ({ size, ...p }: P) => (<svg {...base(size, p)}><path d="M12 3l8 3v6c0 4.5-3.4 8.3-8 9-4.6-.7-8-4.5-8-9V6z" /><path d="M9 12l2 2 4-4" /></svg>),
  Lock: ({ size, ...p }: P) => (<svg {...base(size, p)}><rect x="4" y="10" width="16" height="11" rx="2" /><path d="M8 10V7a4 4 0 0 1 8 0v3" /></svg>),
  Flame: ({ size, ...p }: P) => (<svg {...base(size, p)}><path d="M12 22a7 7 0 0 0 7-7c0-4-3-6-4-10-2 2-3 4-3 6-1-1-2-2-2-4-2 2-5 5-5 8a7 7 0 0 0 7 7z" /></svg>),
  Chip: ({ size, ...p }: P) => (<svg {...base(size, p)}><rect x="6" y="6" width="12" height="12" rx="2" /><path d="M9 2v4M15 2v4M9 18v4M15 18v4M2 9h4M2 15h4M18 9h4M18 15h4M10 10h4v4h-4z" /></svg>),
  Signal: ({ size, ...p }: P) => (<svg {...base(size, p)}><path d="M5 12.5a10 10 0 0 1 14 0M8.5 16a5 5 0 0 1 7 0" /><circle cx="12" cy="19.5" r="1" /><path d="M1.5 9a15 15 0 0 1 21 0" /></svg>),
  Gantry: ({ size, ...p }: P) => (<svg {...base(size, p)}><path d="M4 21V5a2 2 0 0 1 2-2h1v18M20 21V5a2 2 0 0 0-2-2h-1v18M7 10h4M17 10h-4M2 21h20" /></svg>),
  Turnstile: ({ size, ...p }: P) => (<svg {...base(size, p)}><rect x="3" y="8" width="6" height="13" rx="1" /><path d="M9 12h6l4-4M9 12l4 5M15 21h6" /></svg>),
  Door: ({ size, ...p }: P) => (<svg {...base(size, p)}><path d="M4 21h16M6 21V3h12v18" /><circle cx="15" cy="12" r="1" /></svg>),
  Bell: ({ size, ...p }: P) => (<svg {...base(size, p)}><path d="M6 8a6 6 0 0 1 12 0c0 7 3 9 3 9H3s3-2 3-9M10.3 21a1.9 1.9 0 0 0 3.4 0" /></svg>),
  Car: ({ size, ...p }: P) => (<svg {...base(size, p)}><path d="M5 17h14M5 17v2M19 17v2M3 13l2-6h14l2 6v4H3z" /><circle cx="7.5" cy="14" r="1" /><circle cx="16.5" cy="14" r="1" /></svg>),
  Flag: ({ size, ...p }: P) => (<svg {...base(size, p)}><path d="M6 21V3l11 4-11 4M3 21h8" /></svg>),
  Search: ({ size, ...p }: P) => (<svg {...base(size, p)}><circle cx="11" cy="11" r="7" /><path d="M20 20l-3.5-3.5" /></svg>),
  Arrow: ({ size, ...p }: P) => (<svg {...base(size, p)}><path d="M5 12h14M13 6l6 6-6 6" /></svg>),
  ArrowLeft: ({ size, ...p }: P) => (<svg {...base(size, p)}><path d="M19 12H5M11 6l-6 6 6 6" /></svg>),
  Check: ({ size, ...p }: P) => (<svg {...base(size, p)}><path d="M5 12l5 5L20 7" /></svg>),
  Phone: ({ size, ...p }: P) => (<svg {...base(size, p)}><path d="M5 4h4l2 5-2.5 1.5a11 11 0 0 0 5 5L15 13l5 2v4a2 2 0 0 1-2 2A16 16 0 0 1 3 6a2 2 0 0 1 2-2" /></svg>),
  Mail: ({ size, ...p }: P) => (<svg {...base(size, p)}><rect x="3" y="5" width="18" height="14" rx="2" /><path d="M3 7l9 6 9-6" /></svg>),
  Pin: ({ size, ...p }: P) => (<svg {...base(size, p)}><path d="M12 21s7-6.2 7-12a7 7 0 0 0-14 0c0 5.8 7 12 7 12z" /><circle cx="12" cy="9" r="2.5" /></svg>),
  Building: ({ size, ...p }: P) => (<svg {...base(size, p)}><path d="M4 21V5l8-3v19M12 8h8v13M2 21h20M8 8v.01M8 12v.01M8 16v.01M16 12v.01M16 16v.01" /></svg>),
  User: ({ size, ...p }: P) => (<svg {...base(size, p)}><circle cx="12" cy="8" r="4" /><path d="M4 21a8 8 0 0 1 16 0" /></svg>),
  Clock: ({ size, ...p }: P) => (<svg {...base(size, p)}><circle cx="12" cy="12" r="9" /><path d="M12 7v5l3 2" /></svg>),
  Upload: ({ size, ...p }: P) => (<svg {...base(size, p)}><path d="M12 16V4M6 10l6-6 6 6M4 20h16" /></svg>),
  Download: ({ size, ...p }: P) => (<svg {...base(size, p)}><path d="M12 4v12M6 10l6 6 6-6M4 20h16" /></svg>),
  History: ({ size, ...p }: P) => (<svg {...base(size, p)}><path d="M3 12a9 9 0 1 0 3-6.7L3 8M3 3v5h5M12 7v5l4 2" /></svg>),
  Alert: ({ size, ...p }: P) => (<svg {...base(size, p)}><path d="M12 3l10 18H2zM12 10v4M12 17.5v.01" /></svg>),
  Copy: ({ size, ...p }: P) => (<svg {...base(size, p)}><rect x="8" y="8" width="13" height="13" rx="2" /><path d="M16 8V5a2 2 0 0 0-2-2H5a2 2 0 0 0-2 2v9a2 2 0 0 0 2 2h3" /></svg>),
  Grid: ({ size, ...p }: P) => (<svg {...base(size, p)}><rect x="3" y="3" width="7" height="7" rx="1" /><rect x="14" y="3" width="7" height="7" rx="1" /><rect x="3" y="14" width="7" height="7" rx="1" /><rect x="14" y="14" width="7" height="7" rx="1" /></svg>),
  List: ({ size, ...p }: P) => (<svg {...base(size, p)}><path d="M8 6h13M8 12h13M8 18h13M3 6h.01M3 12h.01M3 18h.01" /></svg>),
  Logout: ({ size, ...p }: P) => (<svg {...base(size, p)}><path d="M15 4h4a1 1 0 0 1 1 1v14a1 1 0 0 1-1 1h-4M10 17l5-5-5-5M15 12H3" /></svg>),
  Star: ({ size, ...p }: P) => (<svg {...base(size, p)}><path d="M12 3l2.7 5.6 6.1.9-4.4 4.3 1 6.1L12 17l-5.4 2.9 1-6.1-4.4-4.3 6.1-.9z" /></svg>),
  Plus: ({ size, ...p }: P) => (<svg {...base(size, p)}><path d="M12 5v14M5 12h14" /></svg>),
  Google: ({ size = 18 }: { size?: number }) => (
    <svg width={size} height={size} viewBox="0 0 24 24" aria-hidden="true">
      <path fill="#4285F4" d="M22.5 12.3c0-.8-.1-1.5-.2-2.3H12v4.3h5.9a5 5 0 0 1-2.2 3.3v2.7h3.6c2-1.9 3.2-4.7 3.2-8z" />
      <path fill="#34A853" d="M12 23c3 0 5.5-1 7.3-2.7l-3.6-2.7c-1 .7-2.2 1.1-3.7 1.1-2.9 0-5.3-1.9-6.2-4.5H2.1v2.8A11 11 0 0 0 12 23z" />
      <path fill="#FBBC05" d="M5.8 14.2a6.6 6.6 0 0 1 0-4.4V7H2.1a11 11 0 0 0 0 10l3.7-2.8z" />
      <path fill="#EA4335" d="M12 5.4c1.6 0 3.1.6 4.2 1.7l3.2-3.2A11 11 0 0 0 2.1 7l3.7 2.8C6.7 7.3 9.1 5.4 12 5.4z" />
    </svg>
  ),
};

export const SYSTEM_ICON: Record<string, (p: P) => React.ReactElement> = {
  "Library Gantry": Icon.Gantry,
  SafeAccess: Icon.Shield,
  Turnstile: Icon.Turnstile,
  "Door Access": Icon.Door,
  EZCall: Icon.Bell,
  Carpark: Icon.Car,
  Golf: Icon.Flag,
};
