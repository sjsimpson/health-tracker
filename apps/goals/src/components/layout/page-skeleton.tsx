import { Skeleton } from "@repo/ui/components/skeleton";

export function PageSkeleton({ cards = [96, 160] }: { cards?: number[] }) {
  return (
    <div className="space-y-4" aria-busy aria-label="Loading">
      <div className="space-y-2">
        <Skeleton className="h-3 w-32" />
        <Skeleton className="h-8 w-40" />
      </div>
      {cards.map((height, i) => (
        <Skeleton key={i} className="w-full rounded-lg" style={{ height }} />
      ))}
    </div>
  );
}
