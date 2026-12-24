import { ShellSkeleton, ListTableSkeleton } from "@/components/shared/page-skeleton";

export default function Loading() {
  return (
    <ShellSkeleton variant="op" title="Appointments">
      <ListTableSkeleton kpis={3} rows={6} cols={5} />
    </ShellSkeleton>
  );
}
