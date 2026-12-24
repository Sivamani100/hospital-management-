import { ShellSkeleton, GridCardsSkeleton } from "@/components/shared/page-skeleton";

export default function Loading() {
  return (
    <ShellSkeleton variant="pharmacy" title="Expiry & Low Stock">
      <GridCardsSkeleton kpis={4} cards={6} cols={3} />
    </ShellSkeleton>
  );
}
