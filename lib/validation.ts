import { z } from "zod";
import { CONTACT_METHODS, EQUIPMENT, SERVICE_TYPES, SYSTEMS, URGENCY, STATUSES, ENGINEERS, REPORT_OUTCOMES, CORRECTIVE_ACTIONS, ALL_FAULTS, EQUIPMENT_TYPES } from "./catalog";

const txt = (max: number) => z.string().trim().max(max);
const oneOf = <T extends readonly string[]>(list: T) => z.string().refine((v) => (list as readonly string[]).includes(v), "Invalid choice");

export const phoneRe = /^[+()\d\s-]{6,20}$/;
export const csrRe = /^\d{6}-\d{1,5}$/;

export const serviceCallSchema = z
  .object({
    email: z.string().trim().toLowerCase().pipe(z.email("Please enter a valid email").max(254)),
    customerId: z.coerce.number().int().positive().nullable(),
    orgName: txt(200).min(2, "Please choose or type your organisation"),
    address: txt(300),
    site: txt(200),
    department: txt(120),
    contactPerson: txt(120).min(2, "Please enter a contact person"),
    contactPhone: z.string().trim().regex(phoneRe, "Please enter a valid phone number"),
    contactMethod: oneOf(CONTACT_METHODS),
    serviceType: oneOf(SERVICE_TYPES.map((t) => t.value)),
    system: oneOf(SYSTEMS),
    equipment: oneOf(EQUIPMENT),
    fault: txt(80),
    description: txt(2000),
    problemStarted: txt(40),
    equipmentLocation: txt(200),
    systemDown: z.boolean(),
    installDate: txt(20),
    installDetails: txt(2000),
    featureRequest: txt(2000),
    featureReason: txt(2000),
    urgency: oneOf(URGENCY),
    remarks: txt(2000),
    website: z.string().max(0).optional(), // honeypot: real people never fill this in
    consent: z.literal(true, "Please agree so we can contact you about this request"),
  })
  .superRefine((v, ctx) => {
    const isFault = v.serviceType === "Fault / Repair" || v.serviceType === "Preventive maintenance";
    if (v.serviceType === "Fault / Repair" && !v.fault) ctx.addIssue({ code: "custom", path: ["fault"], message: "Please pick the closest problem" });
    if (v.fault && !(ALL_FAULTS as string[]).includes(v.fault)) ctx.addIssue({ code: "custom", path: ["fault"], message: "Invalid choice" });
    if (!isFault && v.fault) v.fault = "";
    if (v.serviceType === "Installation" && !v.installDate) ctx.addIssue({ code: "custom", path: ["installDate"], message: "Please pick a date" });
    if (v.serviceType === "Feature request" && v.featureRequest.length < 3) ctx.addIssue({ code: "custom", path: ["featureRequest"], message: "Please describe the feature" });
  });
export type ServiceCallInput = z.input<typeof serviceCallSchema>;

export const trackSchema = z.object({
  csr: z.string().trim().regex(csrRe, "CSR numbers look like 202612-7"),
  email: z.string().trim().toLowerCase().pipe(z.email("Please enter the email you used").max(254)),
});

export const updateCallSchema = z.object({
  csr: z.string().regex(csrRe),
  status: oneOf(STATUSES),
  engineer: z.string().refine((v) => v === "" || ENGINEERS.includes(v), "Invalid engineer"),
});

export const reportSchema = z.object({
  csr: z.string().regex(csrRe),
  engineer: z.string().refine((v) => ENGINEERS.includes(v), "Pick the service engineer"),
  dateStart: txt(20),
  timeStart: txt(10),
  dateEnd: txt(20),
  timeEnd: txt(10),
  system: oneOf(SYSTEMS),
  faults: z.array(oneOf(ALL_FAULTS)).max(20),
  actions: z.array(oneOf(CORRECTIVE_ACTIONS)).max(20),
  equipmentType: z.string().refine((v) => v === "" || EQUIPMENT_TYPES.includes(v)),
  model: txt(80),
  serialNo: txt(80),
  installLocation: txt(200),
  parts: z.array(z.object({ name: txt(120).min(1), reason: txt(120), used: z.boolean() })).max(60),
  outcome: oneOf(REPORT_OUTCOMES),
  chargeable: z.boolean(),
  staffRemarks: txt(2000),
  rating: z.number().int().min(1).max(5).nullable(),
  customerRemarks: txt(1000),
  // PNG signature from the canvas, capped at ~300 KB
  signature: z.string().max(400_000).refine((v) => v === "" || /^data:image\/png;base64,[A-Za-z0-9+/=]+$/.test(v), "Invalid signature"),
  isDraft: z.boolean(),
});
export type ReportInput = z.input<typeof reportSchema>;

export function firstError(err: z.ZodError): { message: string; field?: string } {
  const i = err.issues[0];
  return { message: i?.message ?? "Please check the form", field: i?.path?.[0]?.toString() };
}
