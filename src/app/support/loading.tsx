import { ShellSkeleton, TabsWorkspaceSkeleton } from "@/components/shared/page-skeleton";

export default function Loading() {
  return (
    <ShellSkeleton variant="desk" title="Help & Support">
      <TabsWorkspaceSkeleton tabs={2} layout="form" />
    </ShellSkeleton>
  );
}
