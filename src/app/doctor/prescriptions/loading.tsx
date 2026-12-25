import { ShellSkeleton, ListTableSkeleton } from "@/components/shared/page-skeleton";

export default function DoctorPrescriptionsLoading() {
  return (
    <ShellSkeleton variant="doctor" title="Prescriptions (Rx)">
      <ListTableSkeleton rows={6} cols={5} />
    </ShellSkeleton>
  );
}
