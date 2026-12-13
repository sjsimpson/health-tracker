import { headers } from "next/headers";
import { notFound } from "next/navigation";

import { endOfWeek, format, parseISO, startOfWeek } from "date-fns";
import { and, eq, gte, lte } from "drizzle-orm";

import { auth } from "@repo/auth";
import { db } from "@repo/db";
import {
  goalEntries,
  goals,
  user,
  userProfiles,
  weightEntries,
} from "@repo/db/schema";
import { Badge } from "@repo/ui/components/badge";
import {
  Card,
  CardContent,
  CardHeader,
  CardTitle,
} from "@repo/ui/components/card";
import { PageHeader } from "@repo/ui/components/page-header";

import { getUserToday } from "@/queries/profile";
import { BackLink } from "@/components/layout/back-link";

export default async function FriendProfilePage({
  params,
}: {
  params: Promise<{ userId: string }>;
}) {
  const { userId: friendId } = await params;
  const session = await auth.api.getSession({ headers: await headers() });

  const [friend, today] = await Promise.all([
    db.query.user.findFirst({ where: eq(user.id, friendId) }),
    getUserToday(session!.user.id),
  ]);

  if (!friend) {
    notFound();
  }

  const now = parseISO(today);
  const start = format(startOfWeek(now, { weekStartsOn: 1 }), "yyyy-MM-dd");
  const end = format(endOfWeek(now, { weekStartsOn: 1 }), "yyyy-MM-dd");

  const friendGoals = await db.query.goals.findMany({
    where: and(
      eq(goals.userId, friendId),
      eq(goals.isActive, true),
      eq(goals.visibility, "public")
    ),
    with: {
      streak: true,
    },
  });

  const todayEntries = await db.query.goalEntries.findMany({
    where: and(eq(goalEntries.userId, friendId), eq(goalEntries.date, today)),
  });
  const todaySet = new Set(todayEntries.map((e) => e.goalId));

  const weekEntries = await db.query.goalEntries.findMany({
    where: and(
      eq(goalEntries.userId, friendId),
      gte(goalEntries.date, start),
      lte(goalEntries.date, end)
    ),
  });
  const weekCountMap = new Map<string, number>();
  for (const entry of weekEntries) {
    weekCountMap.set(entry.goalId, (weekCountMap.get(entry.goalId) ?? 0) + 1);
  }

  const friendProfile = await db.query.userProfiles.findFirst({
    where: eq(userProfiles.userId, friendId),
  });

  const latestWeight =
    friendProfile?.weightVisibility !== "private"
      ? await db.query.weightEntries.findFirst({
          where: eq(weightEntries.userId, friendId),
          orderBy: (w, { desc }) => [desc(w.date)],
        })
      : null;

  return (
    <div className="space-y-6">
      <PageHeader
        back={<BackLink href="/friends" label="Friends" />}
        eyebrow={friend.email}
        title={friend.name}
      />

      {latestWeight && (
        <Card>
          <CardHeader>
            <CardTitle className="text-base">Latest Weight</CardTitle>
          </CardHeader>
          <CardContent>
            <p className="text-2xl font-semibold">
              {latestWeight.weight} {latestWeight.unit}
            </p>
            <p className="text-muted-foreground text-xs">{latestWeight.date}</p>
          </CardContent>
        </Card>
      )}

      <Card>
        <CardHeader>
          <CardTitle className="text-base">This Week&apos;s Goals</CardTitle>
        </CardHeader>
        <CardContent>
          {friendGoals.length === 0 ? (
            <p className="text-muted-foreground text-sm">No visible goals.</p>
          ) : (
            <div className="space-y-3">
              {friendGoals.map((goal) => {
                const isCheckedToday = todaySet.has(goal.id);
                const weekCount = weekCountMap.get(goal.id) ?? 0;
                const weekDone = weekCount >= goal.daysPerWeek;

                return (
                  <div
                    key={goal.id}
                    className="flex items-center gap-3 rounded-md border px-3 py-2"
                  >
                    <div
                      className={`flex h-5 w-5 shrink-0 items-center justify-center rounded-md border ${
                        isCheckedToday
                          ? "border-green-500 bg-green-500 text-white"
                          : "border-border"
                      }`}
                    >
                      {isCheckedToday && (
                        <svg
                          width="12"
                          height="12"
                          viewBox="0 0 14 14"
                          fill="none"
                        >
                          <path
                            d="M11.5 4L5.5 10L2.5 7"
                            stroke="currentColor"
                            strokeWidth="2"
                            strokeLinecap="round"
                            strokeLinejoin="round"
                          />
                        </svg>
                      )}
                    </div>
                    <div className="flex-1">
                      <p className="text-sm font-medium">{goal.type}</p>
                      <p className="text-muted-foreground text-xs">
                        {weekCount} / {goal.daysPerWeek} days this week
                      </p>
                    </div>
                    {weekDone && (
                      <Badge
                        variant="secondary"
                        className="text-xs text-green-600"
                      >
                        Week done
                      </Badge>
                    )}
                    {goal.streak && goal.streak.currentStreak > 0 && (
                      <Badge variant="outline" className="text-xs">
                        {goal.streak.currentStreak}d streak
                      </Badge>
                    )}
                  </div>
                );
              })}
            </div>
          )}
        </CardContent>
      </Card>
    </div>
  );
}
