import { Card } from "@repo/ui/components/card";
import { PageHeader } from "@repo/ui/components/page-header";

import { requireSession } from "@/lib/session";

export default async function LogPage() {
  await requireSession();
  return (
    <div className="space-y-4">
      <PageHeader title="Log" />
      <Card className="text-muted-foreground px-4 py-6 text-sm">
        Coming in a later layer.
      </Card>
    </div>
  );
}
