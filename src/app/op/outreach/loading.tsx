import { ShellSkeleton, TabsWorkspaceSkeleton } from "@/components/shared/page-skeleton";

export default function Loading() {
  return (
    <ShellSkeleton variant="op" title="Patient Outreach — WhatsApp & Calls">
      <TabsWorkspaceSkeleton tabs={2} kpis={4} layout="split" />
    </ShellSkeleton>
  );
}
