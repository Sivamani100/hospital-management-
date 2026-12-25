import { requireStaff } from "@/lib/auth";
import { loadOutreachWorkspaceData } from "@/lib/queries/outreach";
import { AppShell } from "@/components/app-shell";
import { OutreachClient } from "@/components/outreach/outreach-client";

export const dynamic = "force-dynamic";

export default async function OpOutreachPage() {
  const { staff, settings, notices, navCounts } = await requireStaff(["op_staff"]);
  const { patients, campaigns, integration, dbReady } = await loadOutreachWorkspaceData();

  return (
    <AppShell
      staff={staff}
      navCounts={navCounts}
      notices={notices}
      title="Patient Outreach — WhatsApp & Calls"
    >
      <OutreachClient
        role={staff.role}
        hospitalName={settings.hospital_name}
        hospitalPhone={settings.phone}
        patients={patients}
        initialCampaigns={campaigns}
        initialIntegration={integration}
        dbReady={dbReady}
      />
    </AppShell>
  );
}
