import { ShellSkeleton, ListTableSkeleton } from "@/components/shared/page-skeleton";

export default function Loading() {
  return (
    <ShellSkeleton variant="admin" title="Shift Oversight">
      <ListTableSkeleton kpis={3} rows={6} cols={6} />
    </ShellSkeleton>
  );
}
