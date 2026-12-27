import { cn } from "@/utils/cn";

export function Skeleton({ className }) {
  return (
    <div
      aria-hidden="true"
      className={cn("animate-pulse rounded-xl bg-primary-lightest/50", className)}
    />
  );
}

export function StatCardSkeleton() {
  return (
    <div className="rounded-3xl border border-border-light bg-white p-5 shadow-card">
      <div className="flex items-center justify-between">
        <Skeleton className="h-3 w-20" />
        <Skeleton className="h-10 w-10 rounded-xl" />
      </div>
      <Skeleton className="mt-4 h-8 w-24" />
      <Skeleton className="mt-2 h-3 w-32" />
    </div>
  );
}

export function AccountCardSkeleton() {
  return (
    <div className="overflow-hidden rounded-3xl border border-border-light bg-white shadow-card">
      <Skeleton className="h-24 rounded-none" />
      <div className="px-6 pb-6">
        <Skeleton className="-mt-12 h-24 w-24 rounded-2xl border-4 border-white" />
        <Skeleton className="mt-4 h-5 w-40" />
        <Skeleton className="mt-2 h-4 w-56 max-w-full" />
        <div className="mt-6 flex gap-3">
          <Skeleton className="h-11 flex-1" />
          <Skeleton className="h-11 w-11" />
        </div>
      </div>
    </div>
  );
}

export function CampaignCardSkeleton() {
  return (
    <div className="overflow-hidden rounded-3xl border border-border-light bg-white shadow-card">
      <Skeleton className="aspect-video rounded-none" />
      <div className="space-y-3 p-5">
        <Skeleton className="h-4 w-3/4" />
        <Skeleton className="h-3 w-1/2" />
        <Skeleton className="h-16 w-full" />
        <Skeleton className="h-10 w-full" />
      </div>
    </div>
  );
}

export default Skeleton;
