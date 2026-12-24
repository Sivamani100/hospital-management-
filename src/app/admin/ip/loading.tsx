import { ShellSkeleton, TabsWorkspaceSkeleton } from "@/components/shared/page-skeleton";

export default function Loading() {
  return (
    <ShellSkeleton variant="admin" title="IP Wards & Beds">
      <TabsWorkspaceSkeleton tabs={3} kpis={4} layout="table" />
    </ShellSkeleton>
  );
}
