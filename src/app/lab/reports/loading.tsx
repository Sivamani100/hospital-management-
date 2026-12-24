import { ShellSkeleton, ListTableSkeleton } from "@/components/shared/page-skeleton";

export default function Loading() {
  return (
    <ShellSkeleton variant="lab" title="Uploaded Reports Register" showSearch={false}>
      <ListTableSkeleton rows={8} cols={5} />
    </ShellSkeleton>
  );
}
