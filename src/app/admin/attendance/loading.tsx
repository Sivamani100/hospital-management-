import { ShellSkeleton, TabsWorkspaceSkeleton } from "@/components/shared/page-skeleton";

export default function Loading() {
  return (
    <ShellSkeleton variant="admin" title="Staff & Attendance">
      <TabsWorkspaceSkeleton tabs={4} kpis={4} layout="table" />
    </ShellSkeleton>
  );
}
