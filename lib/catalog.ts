// Answer lists used by the forms. Only the Library Gantry lists come from
// MQuest's own data – the others are placeholders for MQuest to confirm.

export const SYSTEMS = [
  "Library Gantry",
  "SafeAccess",
  "Turnstile",
  "Door Access",
  "EZCall",
  "Carpark",
  "Golf",
] as const;

export const SERVICE_TYPES = [
  { value: "Fault / Repair", sub: "Something is not working", icon: "wrench" },
  { value: "Installation", sub: "New product or system", icon: "plug" },
  { value: "Preventive maintenance", sub: "Scheduled servicing", icon: "gauge" },
  { value: "Feature request", sub: "Change or new function", icon: "spark" },
] as const;

export const EQUIPMENT = ["Not sure", "Gantry", "Controller", "Power Module", "Pad", "Platform", "Sensor", "Panel"] as const;

export const CONTACT_METHODS = ["Phone", "WhatsApp", "Email"] as const;

export const URGENCY = ["Emergency – today", "High – within 24h", "Normal", "Low – when convenient"] as const;

const GANTRY_FAULTS = [
  "Door cannot open",
  "Door cannot close",
  "Door break",
  "Gantry no power",
  "Gantry has buzzing sound",
  "System down",
  "Others",
];
const GENERIC_FAULTS = ["Not powering on", "Not responding", "Physical damage", "Error message", "System down", "Others"];

export function faultsFor(system: string): string[] {
  return system === "Library Gantry" ? GANTRY_FAULTS : GENERIC_FAULTS;
}
export const ALL_FAULTS = Array.from(new Set([...GANTRY_FAULTS, ...GENERIC_FAULTS]));

export const CORRECTIVE_ACTIONS = ["Power On-Off", "Reboot System", "Replace part", "Configure controller", "Firmware update", "Others"];

export const REPORT_OUTCOMES = ["Completed", "Pending spares", "Follow-up needed"] as const;

export const STATUSES = ["New", "Assigned", "In progress", "Pending spares", "Follow-up needed", "Completed", "Cancelled"] as const;
export type Status = (typeof STATUSES)[number];
export const OPEN_STATUSES: Status[] = ["New", "Assigned", "In progress", "Pending spares", "Follow-up needed"];

export const ENGINEERS = ["Praba", "Ah Wai", "Abib", "Teck Seng", "Sheena", "Amin"];

export const EQUIPMENT_TYPES = ["Controller", "Gantry", "Power Module", "Pad", "Platform", "Sensor", "Panel"];

// Suggested parts per fault – MQuest to confirm.
export const STANDARD_KIT: [string, string][] = [
  ["Toolbox & screwdriver set", "Standard kit"],
  ["Multimeter", "Standard kit"],
  ["Laptop with service software", "Standard kit"],
];

export const KIT: Record<string, [string, string][]> = {
  "Door cannot open": [["Spare door motor", "Door cannot open/close"], ["Door position sensor", "Door cannot open/close"]],
  "Door cannot close": [["Spare door motor", "Door cannot open/close"], ["Door position sensor", "Door cannot open/close"]],
  "Door break": [["Replacement flap / door panel", "Door break"], ["Hinge & fastener kit", "Door break"]],
  "Gantry no power": [["Spare power module", "No power"], ["Fuse set", "No power"], ["Power cable", "No power"]],
  "Gantry has buzzing sound": [["Spare power module", "Buzzing sound"], ["Cooling fan", "Buzzing sound"]],
  "System down": [["Spare controller board", "System down"], ["LAN cable & config USB", "System down"]],
  "Not powering on": [["Spare power supply", "Not powering on"]],
  "Not responding": [["Spare controller board", "Not responding"]],
  "Physical damage": [["Replacement housing parts", "Physical damage"]],
  "Error message": [["Config USB & latest firmware", "Error message"]],
};

export function partsFor(faults: string[]): { name: string; reason: string }[] {
  const out: { name: string; reason: string }[] = STANDARD_KIT.map(([name, reason]) => ({ name, reason }));
  for (const f of faults) {
    for (const [name, reason] of KIT[f] ?? []) {
      if (!out.find((p) => p.name === name)) out.push({ name, reason: `For: ${reason}` });
    }
  }
  return out;
}
