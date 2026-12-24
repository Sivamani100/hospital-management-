import { ShellSkeleton, GridCardsSkeleton } from "@/components/shared/page-skeleton";

export default function Loading() {
  return (
    <ShellSkeleton variant="pharmacy" title="Suppliers">
      <GridCardsSkeleton kpis={2} cards={6} cols={3} />
    </ShellSkeleton>
  );
}
