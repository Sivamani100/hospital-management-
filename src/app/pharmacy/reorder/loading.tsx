import { ShellSkeleton, ListTableSkeleton } from "@/components/shared/page-skeleton";

export default function Loading() {
  return (
    <ShellSkeleton variant="pharmacy" title="Reorder & PO">
      <ListTableSkeleton kpis={3} rows={7} cols={6} />
    </ShellSkeleton>
  );
}
