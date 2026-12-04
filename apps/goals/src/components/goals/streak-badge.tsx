import { Badge } from "@repo/ui/components/badge";

export function StreakBadge({ streak }: { streak: number }) {
  if (streak === 0) return null;

  return (
    <Badge variant="secondary" className="text-xs">
      {streak} day{streak !== 1 ? "s" : ""}
    </Badge>
  );
}
