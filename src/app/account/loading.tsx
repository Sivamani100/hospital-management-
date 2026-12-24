import { ShellSkeleton, TabsWorkspaceSkeleton } from "@/components/shared/page-skeleton";

export default function Loading() {
  return (
    <ShellSkeleton variant="desk" title="My Account">
      <TabsWorkspaceSkeleton tabs={4} kpis={3} layout="form" />
    </ShellSkeleton>
  );
}
