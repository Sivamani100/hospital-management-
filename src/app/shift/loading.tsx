import { ShellSkeleton, TabsWorkspaceSkeleton } from "@/components/shared/page-skeleton";

export default function Loading() {
  return (
    <ShellSkeleton variant="desk" title="Counter Shift">
      <TabsWorkspaceSkeleton tabs={2} kpis={3} layout="form" />
    </ShellSkeleton>
  );
}
