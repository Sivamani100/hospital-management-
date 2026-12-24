import { ShellSkeleton, AnalyticsSkeleton } from "@/components/shared/page-skeleton";

export default function Loading() {
  return (
    <ShellSkeleton variant="admin" title="GST & Doctor Payouts">
      <AnalyticsSkeleton kpis={4} />
    </ShellSkeleton>
  );
}
