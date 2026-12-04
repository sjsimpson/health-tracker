import { Skeleton } from "@repo/ui/components/skeleton";

export default function SettingsLoading() {
  return (
    <div className="mx-auto max-w-md space-y-6">
      <Skeleton className="h-8 w-28" />
      <Skeleton className="h-32 w-full" />
    </div>
  );
}
