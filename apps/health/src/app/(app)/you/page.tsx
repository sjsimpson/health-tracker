import { Card } from "@repo/ui/components/card";
import { PageHeader } from "@repo/ui/components/page-header";

import { getSessionToday } from "@/lib/today";
import { SignOutButton } from "@/components/layout/sign-out-button";

export default async function YouPage() {
  const { session } = await getSessionToday();

  return (
    <div className="space-y-4">
      <PageHeader title="You" actions={<SignOutButton />} />
      <Card className="gap-1 px-4 py-4">
        <p className="text-sm font-semibold">{session.user.name}</p>
        <p className="text-muted-foreground text-sm">{session.user.email}</p>
      </Card>
    </div>
  );
}
