import { requireStaff } from "@/lib/auth";
import { AppShell } from "@/components/app-shell";
import { AdminSettingsClient } from "@/components/admin/admin-settings-client";

export const dynamic = "force-dynamic";

export default async function AdminSettingsPage() {
  const { staff, settings, notices, navCounts } = await requireStaff(["admin"]);

  return (
    <AppShell navCounts={navCounts} staff={staff} notices={notices} title="Hospital Settings">
      <AdminSettingsClient settings={settings} />
    </AppShell>
  );
}
