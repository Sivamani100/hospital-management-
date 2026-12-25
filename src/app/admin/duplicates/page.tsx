import { requireStaff } from "@/lib/auth";
import { createClient } from "@/lib/supabase/server";
import { AppShell } from "@/components/app-shell";
import {
  AdminDuplicatesClient,
  type DuplicateGroup,
} from "@/components/admin/admin-duplicates-client";
import type { Patient } from "@/types/hospital";

export const dynamic = "force-dynamic";

export default async function AdminDuplicatesPage() {
  const { staff, notices, navCounts } = await requireStaff(["admin"]);
  const supabase = await createClient();

  const { data } = await supabase
    .from("patients")
    .select("*")
    .order("created_at", { ascending: false })
    .limit(1000);

  const patients = (data ?? []) as Patient[];
  const byPhone = new Map<string, Patient[]>();
  const byNameAge = new Map<string, Patient[]>();

  for (const p of patients) {
    const digits = p.phone.replace(/\D/g, "").slice(-10);
    if (digits.length >= 8) {
      const list = byPhone.get(digits) ?? [];
      list.push(p);
      byPhone.set(digits, list);
    }
    const nameKey = `${p.name.trim().toLowerCase().replace(/\s+/g, " ")}::${p.age}`;
    if (p.name.trim().length > 1) {
      const list = byNameAge.get(nameKey) ?? [];
      list.push(p);
      byNameAge.set(nameKey, list);
    }
  }

  const groups: DuplicateGroup[] = [];
  for (const [phone, list] of byPhone.entries()) {
    if (list.length > 1) {
      groups.push({
        key: `phone-${phone}`,
        reason: "Same Phone Number",
        label: phone,
        patients: list,
      });
    }
  }
  for (const [nameKey, list] of byNameAge.entries()) {
    if (list.length > 1) {
      const [name, age] = nameKey.split("::");
      groups.push({
        key: `name-${nameKey}`,
        reason: "Same Name & Age",
        label: `${name} (Age ${age})`,
        patients: list,
      });
    }
  }

  return (
    <AppShell navCounts={navCounts} staff={staff} notices={notices} title="Duplicate Patient Finder">
      <AdminDuplicatesClient totalScanned={patients.length} groups={groups} />
    </AppShell>
  );
}
