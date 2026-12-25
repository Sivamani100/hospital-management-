export type PermissionKey =
  | "patients.view"
  | "patients.create"
  | "patients.edit"
  | "patients.archive"
  | "patients.merge"
  | "visits.create"
  | "prescriptions.view"
  | "prescriptions.write"
  | "vitals.record"
  | "allergies.manage"
  | "appointments.manage"
  | "lab.orders.create"
  | "lab.orders.send"
  | "lab.orders.process"
  | "lab.reports.upload"
  | "lab.reports.view"
  | "lab.reports.archive"
  | "pharmacy.dispense"
  | "pharmacy.inventory.view"
  | "pharmacy.grn.receive"
  | "pharmacy.stock.adjust"
  | "bills.view"
  | "bills.collect"
  | "bills.refund"
  | "bills.void"
  | "ip.manage"
  | "shifts.operate"
  | "analytics.view"
  | "expenses.manage"
  | "catalog.manage"
  | "users.manage"
  | "roles.manage"
  | "approvals.decide"
  | "tickets.manage"
  | "announcements.manage"
  | "audit.view"
  | "security.view"
  | "settings.manage"
  | "recycle_bin.manage"
  | "imports.manage";

export type AppRole = "admin" | "op_staff" | "lab_tech" | "pharmacist" | "doctor";

export const ROLE_PERMISSIONS: Record<AppRole, PermissionKey[]> = {
  admin: [
    "patients.view", "patients.create", "patients.edit", "patients.archive", "patients.merge",
    "visits.create", "prescriptions.view", "prescriptions.write", "vitals.record", "allergies.manage", "appointments.manage",
    "lab.orders.create", "lab.orders.send", "lab.orders.process", "lab.reports.upload",
    "lab.reports.view", "lab.reports.archive",
    "pharmacy.dispense", "pharmacy.inventory.view", "pharmacy.grn.receive", "pharmacy.stock.adjust",
    "bills.view", "bills.collect", "bills.refund", "bills.void",
    "ip.manage", "shifts.operate", "analytics.view", "expenses.manage",
    "catalog.manage", "users.manage", "roles.manage", "approvals.decide",
    "tickets.manage", "announcements.manage", "audit.view", "security.view",
    "settings.manage", "recycle_bin.manage", "imports.manage",
  ],
  op_staff: [
    "patients.view", "patients.create", "patients.edit",
    "visits.create", "prescriptions.view", "vitals.record", "allergies.manage", "appointments.manage",
    "lab.orders.create", "lab.orders.send", "lab.reports.view",
    "bills.view", "bills.collect", "ip.manage", "shifts.operate",
  ],
  lab_tech: [
    "patients.view", "lab.orders.process", "lab.reports.upload", "lab.reports.view",
    "bills.view", "shifts.operate",
  ],
  pharmacist: [
    "patients.view", "allergies.manage", "prescriptions.view",
    "pharmacy.dispense", "pharmacy.inventory.view", "pharmacy.grn.receive", "pharmacy.stock.adjust",
    "bills.view", "bills.collect", "shifts.operate",
  ],
  doctor: [
    "patients.view", "prescriptions.view", "prescriptions.write",
    "vitals.record", "allergies.manage",
    "lab.orders.create", "lab.reports.view",
    "pharmacy.inventory.view", "ip.manage",
  ],
};

export const PERMISSION_MODULES = [
  { key: "Patients & OP", permissions: ["patients.view", "patients.create", "patients.edit", "patients.archive", "patients.merge", "visits.create", "vitals.record", "allergies.manage", "appointments.manage"] },
  { key: "Laboratory", permissions: ["lab.orders.create", "lab.orders.send", "lab.orders.process", "lab.reports.upload", "lab.reports.view", "lab.reports.archive"] },
  { key: "Pharmacy", permissions: ["pharmacy.dispense", "pharmacy.inventory.view", "pharmacy.grn.receive", "pharmacy.stock.adjust"] },
  { key: "Billing & IP", permissions: ["bills.view", "bills.collect", "bills.refund", "bills.void", "ip.manage", "shifts.operate"] },
  { key: "Admin & Governance", permissions: ["analytics.view", "expenses.manage", "catalog.manage", "users.manage", "roles.manage", "approvals.decide", "tickets.manage", "announcements.manage", "audit.view", "security.view", "settings.manage", "recycle_bin.manage", "imports.manage"] },
] as const;

export function hasPermission(role: AppRole, perm: PermissionKey): boolean {
  return ROLE_PERMISSIONS[role]?.includes(perm) ?? false;
}
