import { ShellSkeleton, GridCardsSkeleton } from "@/components/shared/page-skeleton";

export default function DoctorPatientsLoading() {
  return (
    <ShellSkeleton variant="doctor" title="My Patients">
      <GridCardsSkeleton cards={6} />
    </ShellSkeleton>
  );
}
