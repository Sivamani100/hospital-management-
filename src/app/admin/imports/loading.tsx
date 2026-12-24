import { ShellSkeleton, TabsWorkspaceSkeleton } from "@/components/shared/page-skeleton";

export default function Loading() {
  return (
    <ShellSkeleton variant="admin" title="Import & Export">
      <TabsWorkspaceSkeleton tabs={2} layout="form" />
    </ShellSkeleton>
  );
}
