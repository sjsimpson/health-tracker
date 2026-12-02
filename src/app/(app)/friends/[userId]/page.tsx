import { headers } from "next/headers";
import { notFound } from "next/navigation";

import { and, eq, gte, lte } from "drizzle-orm";
import {
  endOfWeek,
  format,
  parseISO,
  startOfWeek,
} from "date-fns";

import { auth } from "@/lib/auth";
import { getUserToday } from "@/queries/profile";
import { db } from "@/lib/db";
import {
  goalEntries,
  goals,
  user,
  userProfiles,
  weightEntries,
} from "@/lib/db/schema";
import { Badge } from "@/components/ui/badge";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";

export default async function FriendProfilePage({
  params,
}: {
  params: Promise<{ userId: string }>;
}) {
  const { userId: friendId } = await params;
  const session = await auth.api.getSession({ headers: await headers() });

  const friend = await db.query.user.findFirst({
    where: eq(user.id, friendId),
  });

  if (!friend) {
    notFound();
  }

  const today = await getUserToday(session!.user.id);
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

  const latestWeight = friendProfile?.weightVisibility !== "private"
    ? await db.query.weightEntries.findFirst({
        where: eq(weightEntries.userId, friendId),
        orderBy: (w, { desc }) => [desc(w.date)],
      })
    : null;

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold">{friend.name}</h1>
        <p className="text-muted-foreground">{friend.email}</p>
      </div>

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
                      <p className="text-sm font-medium">
                        {goal.type}
                      </p>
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
