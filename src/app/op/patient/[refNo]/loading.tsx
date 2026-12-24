import { ShellSkeleton, PatientProfileSkeleton } from "@/components/shared/page-skeleton";

export default function Loading() {
  return (
    <ShellSkeleton variant="op" title="Patient Profile" showAction>
      <PatientProfileSkeleton />
    </ShellSkeleton>
  );
}
