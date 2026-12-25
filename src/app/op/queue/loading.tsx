import { ShellSkeleton, ListTableSkeleton } from "@/components/shared/page-skeleton";

export default function Loading() {
  return (
    <ShellSkeleton variant="op" title="MR Number Queue">
      <ListTableSkeleton kpis={4} rows={6} cols={5} />
    </ShellSkeleton>
  );
}
