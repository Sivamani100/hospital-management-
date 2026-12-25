import { requireStaff } from "@/lib/auth";
import { AppShell } from "@/components/app-shell";
import { SavedClient } from "@/components/saved-client";

export const dynamic = "force-dynamic";

export default async function SavedPage() {
  const { staff, notices, navCounts } = await requireStaff();
  return (
    <AppShell navCounts={navCounts} staff={staff} notices={notices} title="Saved & Pinned Items">
      <SavedClient />
    </AppShell>
  );
}
