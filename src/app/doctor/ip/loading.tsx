import { ShellSkeleton, GridCardsSkeleton } from "@/components/shared/page-skeleton";

export default function DoctorIpLoading() {
  return (
    <ShellSkeleton variant="doctor" title="IP Rounds & Discharge">
      <GridCardsSkeleton cards={4} cols={2} />
    </ShellSkeleton>
  );
}
