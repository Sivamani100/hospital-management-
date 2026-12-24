import { ShellSkeleton, AnalyticsSkeleton } from "@/components/shared/page-skeleton";

export default function Loading() {
  return (
    <ShellSkeleton variant="admin" title="Analytics, Expenses & P&L">
      <AnalyticsSkeleton kpis={5} />
    </ShellSkeleton>
  );
}
