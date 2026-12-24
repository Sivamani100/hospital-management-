import { ShellSkeleton, DashboardSkeleton } from "@/components/shared/page-skeleton";

export default function Loading() {
  return (
    <ShellSkeleton variant="op" title="OP Reception" showAction>
      <DashboardSkeleton variant="op" />
    </ShellSkeleton>
  );
}
