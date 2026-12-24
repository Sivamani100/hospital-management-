import { ShellSkeleton, ListTableSkeleton } from "@/components/shared/page-skeleton";

export default function Loading() {
  return (
    <ShellSkeleton variant="pharmacy" title="Stock & GRN">
      <ListTableSkeleton kpis={4} rows={8} cols={6} />
    </ShellSkeleton>
  );
}
