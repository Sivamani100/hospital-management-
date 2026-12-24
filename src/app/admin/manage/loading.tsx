import { ShellSkeleton, TabsWorkspaceSkeleton } from "@/components/shared/page-skeleton";

export default function Loading() {
  return (
    <ShellSkeleton variant="admin" title="Master Catalog">
      <TabsWorkspaceSkeleton tabs={4} layout="split" />
    </ShellSkeleton>
  );
}
