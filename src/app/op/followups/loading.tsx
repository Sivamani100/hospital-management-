import { ShellSkeleton, ListTableSkeleton } from "@/components/shared/page-skeleton";

export default function Loading() {
  return (
    <ShellSkeleton variant="op" title="Follow-Up Call List">
      <ListTableSkeleton kpis={3} rows={6} cols={5} />
    </ShellSkeleton>
  );
}
