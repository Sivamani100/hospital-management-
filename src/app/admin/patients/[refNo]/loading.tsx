import { ShellSkeleton, PatientProfileSkeleton } from "@/components/shared/page-skeleton";

export default function Loading() {
  return (
    <ShellSkeleton variant="admin" title="Audit Chart" showBack showAction>
      <PatientProfileSkeleton />
    </ShellSkeleton>
  );
}
