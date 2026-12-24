import { ShellSkeleton, ListTableSkeleton } from "@/components/shared/page-skeleton";

export default function Loading() {
  return (
    <ShellSkeleton variant="admin" title="Recycle Bin">
      <ListTableSkeleton kpis={2} rows={6} cols={5} />
    </ShellSkeleton>
  );
}
