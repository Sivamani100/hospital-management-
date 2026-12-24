import { ShellSkeleton, DashboardSkeleton } from "@/components/shared/page-skeleton";

export default function Loading() {
  return (
    <ShellSkeleton variant="lab" title="Laboratory Queue" showSearch={false}>
      <DashboardSkeleton variant="lab" />
    </ShellSkeleton>
  );
}
