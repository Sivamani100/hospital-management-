import { ShellSkeleton, GridCardsSkeleton } from "@/components/shared/page-skeleton";

export default function Loading() {
  return (
    <ShellSkeleton variant="desk" title="Notifications & Operational Alerts">
      <GridCardsSkeleton kpis={4} cards={6} cols={2} />
    </ShellSkeleton>
  );
}
