import { ShellSkeleton, GridCardsSkeleton } from "@/components/shared/page-skeleton";

export default function Loading() {
  return (
    <ShellSkeleton variant="admin" title="Duplicate Finder">
      <GridCardsSkeleton kpis={2} cards={4} cols={2} />
    </ShellSkeleton>
  );
}
