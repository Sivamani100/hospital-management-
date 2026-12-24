import { ShellSkeleton, OrderDetailSkeleton } from "@/components/shared/page-skeleton";

export default function Loading() {
  return (
    <ShellSkeleton variant="lab" title="Lab Order" showAction showSearch={false}>
      <OrderDetailSkeleton />
    </ShellSkeleton>
  );
}
