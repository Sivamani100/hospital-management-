import { ShellSkeleton, ListTableSkeleton } from "@/components/shared/page-skeleton";

export default function Loading() {
  return (
    <ShellSkeleton variant="pharmacy" title="Sales History">
      <ListTableSkeleton kpis={3} rows={8} cols={6} />
    </ShellSkeleton>
  );
}
