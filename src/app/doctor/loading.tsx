import { ShellSkeleton, DoctorQueueSkeleton } from "@/components/shared/page-skeleton";

export default function DoctorQueueLoading() {
  return (
    <ShellSkeleton variant="doctor" title="Consultation Queue">
      <DoctorQueueSkeleton />
    </ShellSkeleton>
  );
}
