import { ShellSkeleton, OpNewPatientSkeleton } from "@/components/shared/page-skeleton";

export default function Loading() {
  return (
    <ShellSkeleton variant="op" title="New Patient Registration" showAction>
      <OpNewPatientSkeleton />
    </ShellSkeleton>
  );
}
