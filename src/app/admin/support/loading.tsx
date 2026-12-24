import { ShellSkeleton, ListTableSkeleton } from "@/components/shared/page-skeleton";

export default function Loading() {
  return (
    <ShellSkeleton variant="admin" title="Support Desk">
      <ListTableSkeleton kpis={3} rows={5} cols={5} />
    </ShellSkeleton>
  );
}
