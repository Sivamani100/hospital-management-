import { requireStaff } from "@/lib/auth";
import { getOperationalAlertsForStaff } from "@/lib/queries/alerts";
import { AppShell } from "@/components/app-shell";
import { NotificationsClient } from "@/components/notifications-client";

export const dynamic = "force-dynamic";

export default async function NotificationsPage() {
  const { staff, notices, navCounts } = await requireStaff();
  const alerts = await getOperationalAlertsForStaff(staff.role, notices);

  return (
    <AppShell navCounts={navCounts} staff={staff} notices={notices} title="Notifications & Operational Alerts">
      <NotificationsClient staffId={staff.id} alerts={alerts} />
    </AppShell>
  );
}
