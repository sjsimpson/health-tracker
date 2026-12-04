import { headers } from "next/headers";
import Link from "next/link";

import { auth } from "@repo/auth";
import { Badge } from "@repo/ui/components/badge";
import { Button } from "@repo/ui/components/button";
import {
  Card,
  CardContent,
  CardHeader,
  CardTitle,
} from "@repo/ui/components/card";
import { PageHeader } from "@repo/ui/components/page-header";

import { getUserGoals } from "@/queries/goals";
import { StreakBadge } from "@/components/goals/streak-badge";

export default async function GoalsPage() {
  const session = await auth.api.getSession({ headers: await headers() });
  const userGoals = await getUserGoals(session!.user.id);

  return (
    <div className="space-y-6">
      <PageHeader
        title="Goals"
        actions={
          <Button variant="header" render={<Link href="/goals/new" />}>
            New goal
          </Button>
        }
      />

      {userGoals.length === 0 ? (
        <Card>
          <CardContent className="text-muted-foreground py-8 text-center">
            No goals yet. Create one to get started.
          </CardContent>
        </Card>
      ) : (
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {userGoals.map((goal) => (
            <Link key={goal.id} href={`/goals/${goal.id}`}>
              <Card className="hover:bg-muted/50 transition-colors">
                <CardHeader className="flex flex-row items-center justify-between pb-2">
                  <CardTitle className="text-base">{goal.type}</CardTitle>
                  <StreakBadge streak={goal.streak?.currentStreak ?? 0} />
                </CardHeader>
                <CardContent>
                  <p className="text-lg font-semibold">
                    {goal.daysPerWeek} day{goal.daysPerWeek !== 1 ? "s" : ""}
                    /week
                  </p>
                  <Badge variant="outline" className="mt-2">
                    {goal.visibility}
                  </Badge>
                </CardContent>
              </Card>
            </Link>
          ))}
        </div>
      )}
    </div>
  );
}
