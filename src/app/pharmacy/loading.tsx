import { ShellSkeleton, PharmacyPosSkeleton } from "@/components/shared/page-skeleton";

export default function Loading() {
  return (
    <ShellSkeleton variant="pharmacy" title="Pharmacy Counter">
      <PharmacyPosSkeleton />
    </ShellSkeleton>
  );
}
