import { requireStaff } from "@/lib/auth";
import { createClient } from "@/lib/supabase/server";
import { AppShell } from "@/components/app-shell";
import { AnnouncementsClient } from "@/components/admin/announcements-client";
import type { Notice } from "@/types/hospital";

export const dynamic = "force-dynamic";

export default async function AdminAnnouncementsPage() {
  const { staff, notices, navCounts } = await requireStaff(["admin"]);
  const supabase = await createClient();
  const { data } = await supabase.from("notices").select("*").order("created_at", { ascending: false }).limit(100);
  return (
    <AppShell navCounts={navCounts} staff={staff} notices={notices} title="Announcements & Notices">
      <AnnouncementsClient items={(data ?? []) as Notice[]} />
    </AppShell>
  );
}
