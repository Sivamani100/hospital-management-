import { ShellSkeleton, DoctorConsultSkeleton } from "@/components/shared/page-skeleton";

export default function DoctorConsultLoading() {
  return (
    <ShellSkeleton variant="doctor" title="Consultation & Prescription" showAction>
      <DoctorConsultSkeleton />
    </ShellSkeleton>
  );
}
