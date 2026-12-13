import { format, getISOWeek, parseISO } from "date-fns";

import { Card } from "@repo/ui/components/card";
import { PageHeader } from "@repo/ui/components/page-header";

import { getSessionToday } from "@/lib/today";

export default async function TodayPage() {
  const { today } = await getSessionToday();
  const day = parseISO(today);

  return (
    <div className="space-y-4">
      <PageHeader
        eyebrow={`${format(day, "EEE dd MMM")} · WK ${getISOWeek(day)}`.toUpperCase()}
        title="Today"
      />
      <Card className="px-4 py-6">
        <p className="text-muted-foreground text-sm">
          Nothing logged yet. The page is all yours.
        </p>
      </Card>
    </div>
  );
}
