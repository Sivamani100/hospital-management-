import { ShellSkeleton, TabsWorkspaceSkeleton } from "@/components/shared/page-skeleton";

export default function Loading() {
  return (
    <ShellSkeleton variant="admin" title="Staff & Access">
      <TabsWorkspaceSkeleton tabs={2} kpis={3} layout="table" />
    </ShellSkeleton>
  );
}
