import { requireStaff } from "@/lib/auth";
import { createClient } from "@/lib/supabase/server";
import { AppShell } from "@/components/app-shell";
import { MessagesClient } from "@/components/messages-client";
import type { Notice } from "@/types/hospital";

export const dynamic = "force-dynamic";

export default async function MessagesPage() {
  const { staff, settings, notices, navCounts } = await requireStaff();
  const supabase = await createClient();

  const { data } = await supabase
    .from("notices")
    .select("*")
    .order("priority", { ascending: false })
    .order("created_at", { ascending: false })
    .limit(50);

  const scoped = ((data ?? []) as Notice[]).filter(
    (n) => staff.role === "admin" || (n.is_active && (n.target_role === "all" || n.target_role === staff.role))
  );

  return (
    <AppShell navCounts={navCounts} staff={staff} notices={notices} title="Messages & Shift Bulletins">
      <MessagesClient
        role={staff.role}
        staffId={staff.id}
        hospitalPhone={settings.phone}
        items={scoped}
      />
    </AppShell>
  );
}
