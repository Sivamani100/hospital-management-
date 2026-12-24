import { ShellSkeleton, GridCardsSkeleton } from "@/components/shared/page-skeleton";

export default function Loading() {
  return (
    <ShellSkeleton variant="admin" title="System Health">
      <GridCardsSkeleton kpis={4} cards={6} cols={3} showFilters={false} />
    </ShellSkeleton>
  );
}
