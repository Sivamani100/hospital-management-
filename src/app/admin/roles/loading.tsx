import { ShellSkeleton, GridCardsSkeleton } from "@/components/shared/page-skeleton";

export default function Loading() {
  return (
    <ShellSkeleton variant="admin" title="Permissions">
      <GridCardsSkeleton cards={4} cols={2} showFilters={false} />
    </ShellSkeleton>
  );
}
