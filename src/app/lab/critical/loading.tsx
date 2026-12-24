import { ShellSkeleton, GridCardsSkeleton } from "@/components/shared/page-skeleton";

export default function Loading() {
  return (
    <ShellSkeleton variant="lab" title="Critical & TAT" showSearch={false}>
      <GridCardsSkeleton kpis={3} cards={4} cols={2} />
    </ShellSkeleton>
  );
}
