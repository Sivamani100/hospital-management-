import { requireStaff } from "@/lib/auth";
import { AppShell } from "@/components/app-shell";
import { AccountClient } from "@/components/account/account-client";

export const dynamic = "force-dynamic";

export default async function AccountPage() {
  const { staff, notices } = await requireStaff();
  return (
    <AppShell staff={staff} notices={notices} title="My Account & Security">
      <AccountClient staff={staff} />
    </AppShell>
  );
}
