import { ShellSkeleton, ListTableSkeleton } from "@/components/shared/page-skeleton";

export default function Loading() {
  return (
    <ShellSkeleton variant="desk" title="Global Search">
      <ListTableSkeleton rows={6} cols={5} />
    </ShellSkeleton>
  );
}
