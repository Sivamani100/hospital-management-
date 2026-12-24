import { ShellSkeleton, TabsWorkspaceSkeleton } from "@/components/shared/page-skeleton";

export default function Loading() {
  return (
    <ShellSkeleton variant="admin" title="Security & Audit">
      <TabsWorkspaceSkeleton tabs={3} kpis={3} layout="table" />
    </ShellSkeleton>
  );
}
