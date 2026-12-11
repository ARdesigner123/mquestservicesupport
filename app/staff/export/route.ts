import { NextResponse } from "next/server";
import { currentUser } from "@/auth";
import { exportRows, allCustomers, listTemplates } from "@/lib/data";
import { buildXlsx } from "@/lib/xlsx";
import { audit } from "@/lib/security";

export const dynamic = "force-dynamic";

// Download every service call + engineer report as an Excel workbook.
export async function GET() {
  const user = await currentUser();
  if (!user || user.role !== "staff") return new NextResponse("Not authorised", { status: 401 });

  const [rows, customers, templates] = await Promise.all([exportRows(), allCustomers(), listTemplates()]);
  const sg = (d: Date | null) => (d ? d.toLocaleString("en-SG", { timeZone: "Asia/Singapore", hour12: false }) : "");

  const calls = {
    name: "Service Calls",
    header: ["CSR No", "Reported", "Status", "Engineer", "Organisation", "Address", "Site", "Department", "Contact Person", "Contact Number",
      "Email", "Preferred Contact", "Service Type", "System", "Equipment", "Problem", "Description", "Problem Started", "Equipment Location",
      "System Down", "Install Date", "Install Details", "Feature Request", "Feature Reason", "Urgency", "Remarks", "Last Updated", "CSR Email", "WhatsApp Alert"],
    widths: [12, 20, 16, 12, 36, 40, 26, 20, 20, 16, 30, 12, 20, 16, 14, 22, 40, 18, 24, 10, 14, 30, 30, 30, 18, 30, 20, 14, 14],
    rows: rows.map((r) => [r.csr_no, sg(r.created_at), r.status, r.assigned_engineer, r.org_name, r.address, r.site, r.department, r.contact_person,
      r.contact_phone, r.email, r.contact_method, r.service_type, r.system, r.equipment, r.fault, r.description, r.problem_started.replace("T", " "),
      r.equipment_location, r.system_down ? "Yes" : "No", r.install_date, r.install_details, r.feature_request, r.feature_reason, r.urgency,
      r.remarks, sg(r.updated_at), (r.email_status || "").split(":")[0], (r.whatsapp_status || "").split(":")[0]]),
  };
  const reports = {
    name: "Post-Service Reports",
    header: ["CSR No", "Organisation", "Engineer", "Date Start", "Time Start", "Date End", "Time End", "System", "Faults", "Corrective Actions",
      "Equipment Type", "Model", "Serial No", "Location of Installation", "Parts Used", "Outcome", "Chargeable", "Staff Remarks", "Rating",
      "Customer Remarks", "Report State", "Submitted By"],
    widths: [12, 36, 12, 12, 10, 12, 10, 16, 30, 30, 14, 12, 14, 24, 40, 16, 10, 36, 8, 30, 10, 26],
    rows: rows.filter((r) => r.engineer !== null && r.engineer !== undefined).map((r) => [r.csr_no, r.org_name, r.engineer, r.date_start, r.time_start,
      r.date_end, r.time_end, r.r_system, (r.faults ?? []).join(", "), (r.actions ?? []).join(", "), r.equipment_type, r.model, r.serial_no,
      r.r_install_location, (r.parts ?? []).filter((p) => p.used).map((p) => p.name).join(", "), r.outcome, r.chargeable ? "Yes" : "No",
      r.staff_remarks, r.rating ?? "", r.customer_remarks, r.is_draft ? "Draft" : "Submitted", r.submitted_by]),
  };
  const cust = {
    name: "Customers",
    header: ["Organisation", "Address", "Unit No", "Postal Code", "Site", "Department", "Contact Person", "Phone", "Contract", "Response (h)"],
    widths: [40, 40, 16, 10, 28, 20, 20, 14, 20, 12],
    rows: customers.map((c) => [c.name, c.address, c.unit_no, c.postal_code, c.site, c.department, c.contact_person, c.contact_phone, c.contract_type, c.response_hours]),
  };

  const tmpl = {
    name: "Customer Templates",
    header: ["Customer Email", "Organisation", "Address", "Site", "Department", "Contact Person", "Contact Number", "Preferred Contact",
      "Last System", "Last Equipment", "Last Equipment Location", "Requests Submitted", "Open Requests", "Latest CSR No", "First Submitted", "Last Updated"],
    widths: [30, 36, 40, 26, 20, 20, 16, 12, 16, 14, 24, 10, 10, 12, 20, 20],
    rows: templates.map((t) => [t.email, t.org_name, t.address, t.site, t.department, t.contact_person, t.contact_phone, t.contact_method,
      t.last_system, t.last_equipment, t.last_location, t.submissions, t.open_calls, t.last_csr ?? "", sg(t.created_at), sg(t.updated_at)]),
  };

  const file = buildXlsx([calls, reports, tmpl, cust]);
  await audit(user.email, "export_xlsx", "", `${rows.length} calls`);
  const stamp = new Date().toLocaleDateString("en-CA", { timeZone: "Asia/Singapore" });
  return new NextResponse(Buffer.from(file), {
    headers: {
      "Content-Type": "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",
      "Content-Disposition": `attachment; filename="mquest-service-calls-${stamp}.xlsx"`,
      "Cache-Control": "no-store",
    },
  });
}
