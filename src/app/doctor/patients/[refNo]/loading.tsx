import {
  PatientProfileSkeleton,
  ShellSkeleton,
} from "@/components/shared/page-skeleton";

export default function DoctorPatientHistoryLoading() {
  return (
    <ShellSkeleton
      variant="doctor"
      title="Patient Clinical History"
      showAction
    >
      <PatientProfileSkeleton />
    </ShellSkeleton>
  );
}
