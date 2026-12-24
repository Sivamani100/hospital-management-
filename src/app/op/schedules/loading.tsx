import { ShellSkeleton, GridCardsSkeleton } from "@/components/shared/page-skeleton";

export default function Loading() {
  return (
    <ShellSkeleton variant="op" title="Doctor Schedules">
      <GridCardsSkeleton kpis={3} cards={4} cols={2} />
    </ShellSkeleton>
  );
}
