import { ShellSkeleton, GridCardsSkeleton } from "@/components/shared/page-skeleton";

export default function Loading() {
  return (
    <ShellSkeleton variant="lab" title="Test Catalog" showSearch={false}>
      <GridCardsSkeleton kpis={2} cards={9} cols={3} />
    </ShellSkeleton>
  );
}
