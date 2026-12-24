import { ShellSkeleton, DashboardSkeleton } from "@/components/shared/page-skeleton";

export default function Loading() {
  return (
    <ShellSkeleton variant="admin" title="Administration Overview" showAction>
      <DashboardSkeleton variant="admin" />
    </ShellSkeleton>
  );
}
