import { PageSkeleton } from "@/components/shared/page-skeleton";

export default function GlobalLoading() {
  return (
    <div className="min-h-screen bg-background p-4 sm:p-6 lg:p-8">
      <div className="mx-auto max-w-[1320px]">
        <PageSkeleton />
      </div>
    </div>
  );
}
