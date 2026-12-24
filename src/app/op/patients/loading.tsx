import { ShellSkeleton, ListTableSkeleton } from "@/components/shared/page-skeleton";

export default function Loading() {
  return (
    <ShellSkeleton variant="op" title="Old Patients Register">
      <ListTableSkeleton rows={8} cols={5} />
    </ShellSkeleton>
  );
}
