import { Skeleton } from "@repo/ui/components/skeleton";

export default function ProfileLoading() {
  return (
    <div className="mx-auto max-w-md space-y-6">
      <Skeleton className="h-8 w-24" />
      <Skeleton className="h-64 w-full" />
    </div>
  );
}
