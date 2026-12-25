import { Skeleton } from "@/components/ui/skeleton";

export default function Loading() {
  return (
    <div className="min-h-screen bg-background" role="status" aria-busy="true" aria-label="Loading Swetha Hospitals">
      <header className="border-b border-border bg-card">
        <div className="mx-auto flex h-16 max-w-6xl items-center justify-between px-4 sm:px-6">
          <img src="/brand/logo-horizontal.png" alt="Swetha Hospitals" className="h-8 w-auto object-contain" />
          <div className="hidden lg:flex gap-5">
            {Array.from({ length: 5 }).map((_, i) => (
              <Skeleton key={i} className="h-4 w-16 rounded" />
            ))}
          </div>
          <div className="flex gap-2">
            <Skeleton className="h-9 w-9 rounded-full" />
            <Skeleton className="h-9 w-24 rounded-full hidden sm:block" />
            <Skeleton className="h-9 w-32 rounded-full" />
          </div>
        </div>
      </header>

      <main className="mx-auto max-w-6xl px-4 py-6 sm:px-6 space-y-12">
        {/* Hero Banner Skeleton */}
        <Skeleton className="h-[360px] sm:h-[460px] w-full rounded-3xl" />

        {/* Medical Team Section Skeleton */}
        <div className="space-y-6">
          <div className="mx-auto max-w-md space-y-2 text-center">
            <Skeleton className="mx-auto h-7 w-64 rounded" />
            <Skeleton className="mx-auto h-4 w-80 rounded" />
          </div>
          <div className="flex flex-wrap justify-between gap-3">
            <div className="flex gap-2">
              {Array.from({ length: 4 }).map((_, i) => (
                <Skeleton key={i} className="h-9 w-28 rounded-full" />
              ))}
            </div>
            <Skeleton className="h-10 w-72 rounded-full" />
          </div>
          <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
            {Array.from({ length: 3 }).map((_, i) => (
              <div key={i} className="rounded-2xl border border-border bg-card p-5 space-y-3.5">
                <div className="flex justify-between">
                  <div className="space-y-1.5">
                    <Skeleton className="h-5 w-40 rounded" />
                    <Skeleton className="h-3 w-28 rounded" />
                  </div>
                  <Skeleton className="h-6 w-16 rounded-full" />
                </div>
                <Skeleton className="aspect-[4/3] w-full rounded-xl" />
                <Skeleton className="h-4 w-full rounded" />
                <div className="grid grid-cols-2 gap-2.5 pt-1">
                  <Skeleton className="h-9 rounded-full" />
                  <Skeleton className="h-9 rounded-full" />
                </div>
              </div>
            ))}
          </div>
        </div>
      </main>
    </div>
  );
}
