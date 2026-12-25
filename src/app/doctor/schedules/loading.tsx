import { ShellSkeleton, TabsWorkspaceSkeleton } from "@/components/shared/page-skeleton";

export default function DoctorSchedulesLoading() {
  return (
    <ShellSkeleton variant="doctor" title="My Schedule & Leave">
      <TabsWorkspaceSkeleton layout="split" tabs={2} />
    </ShellSkeleton>
  );
}
