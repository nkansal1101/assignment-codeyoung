import { Skeleton } from "@/components/ui/skeleton";

export function SlotListSkeleton({ rows = 5 }: { rows?: number }) {
  return (
    <div className="grid gap-2" role="status" aria-label="Loading slots">
      {Array.from({ length: rows }, (_, index) => (
        <Skeleton key={index} className="h-10 rounded-lg" />
      ))}
    </div>
  );
}
