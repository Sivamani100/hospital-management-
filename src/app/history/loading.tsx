import { ShellSkeleton, ListTableSkeleton } from "@/components/shared/page-skeleton";

export default function Loading() {
  return (
    <ShellSkeleton variant="desk" title="My Activity">
      <ListTableSkeleton rows={7} cols={4} />
    </ShellSkeleton>
  );
}
