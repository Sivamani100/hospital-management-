import { ShellSkeleton, GridCardsSkeleton } from "@/components/shared/page-skeleton";

export default function Loading() {
  return (
    <ShellSkeleton variant="desk" title="Saved Items">
      <GridCardsSkeleton cards={6} cols={3} />
    </ShellSkeleton>
  );
}
