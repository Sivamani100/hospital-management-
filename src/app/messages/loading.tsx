import { ShellSkeleton, GridCardsSkeleton } from "@/components/shared/page-skeleton";

export default function Loading() {
  return (
    <ShellSkeleton variant="desk" title="Messages & Bulletins">
      <GridCardsSkeleton kpis={2} cards={5} cols={2} />
    </ShellSkeleton>
  );
}
