import { Suspense } from "react";
import { headers } from "next/headers";
import Link from "next/link";

import { format, parseISO, subDays } from "date-fns";

import { auth } from "@repo/auth";
import { Button } from "@repo/ui/components/button";
import { Card, CardContent } from "@repo/ui/components/card";
import { PageHeader } from "@repo/ui/components/page-header";
import { Skeleton } from "@repo/ui/components/skeleton";

import { formatDateLine } from "@/lib/dates";
import { dailyLine, perfectDayStreak } from "@/lib/today";
import { getFriendsDayProgress } from "@/queries/friends";
import {
  getCalendarData,
  getUserGoalsWithTodayStatus,
  getWeekBounds,
} from "@/queries/goals";
import { getProfile, getUserToday } from "@/queries/profile";
import { FriendProgressCard } from "@/components/friends/friend-progress-card";
import { DayRollover } from "@/components/goals/day-rollover";
import { TodayCard } from "@/components/today/today-card";
import { WeekCard } from "@/components/today/week-card";

async function TodaySection({
  userId,
  today,
  timeZone,
}: {
  userId: string;
  today: string;
  timeZone: string;
}) {
  const goals = await getUserGoalsWithTodayStatus(userId, today);

  if (goals.length === 0) {
    return (
      <Card>
        <CardContent className="py-8 text-center">
          <p className="text-muted-foreground">No goals set up yet.</p>
          <Button className="mt-4" render={<Link href="/goals/new" />}>
            Create your first goal
          </Button>
        </CardContent>
      </Card>
    );
  }

  const recent = await getCalendarData(
    userId,
    format(subDays(parseISO(today), 120), "yyyy-MM-dd"),
    today,
    timeZone
  );
  const allCompletedByDate = new Map(
    [...recent.values()].map((day) => [day.date, day.allCompleted])
  );
  const perfectStreak = perfectDayStreak(allCompletedByDate, today);
  const done = goals.filter((g) => g.isCheckedToday).length;

  return (
    <>
      <TodayCard
        today={today}
        perfectStreak={perfectStreak}
        goals={goals.map((g) => ({
          id: g.id,
          type: g.type,
          targetValue: g.targetValue,
          targetDirection: g.targetDirection,
          unit: g.unit,
          daysPerWeek: g.daysPerWeek,
          todayValue:
            g.todayEntry?.value != null ? Number(g.todayEntry.value) : null,
          isCheckedToday: g.isCheckedToday,
          weekCompletedDays: g.weekCompletedDays,
        }))}
      />
      <WeekCard
        goals={goals}
        weekStart={getWeekBounds(today).start}
        today={today}
      />
      <p className="text-muted-foreground px-1 text-sm italic">
        <span className="text-sun not-italic">— </span>
        {dailyLine({ done, total: goals.length, perfectStreak, today })}
      </p>
    </>
  );
}

async function FriendsSection({
  userId,
  today,
}: {
  userId: string;
  today: string;
}) {
  const friendsProgress = await getFriendsDayProgress(userId, today);

  if (friendsProgress.length === 0) return null;

  return (
    <div className="space-y-3">
      <h2 className="text-lg font-semibold">Friends</h2>
      <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
        {friendsProgress.map((friend) => (
          <FriendProgressCard key={friend.friendId} friend={friend} />
        ))}
      </div>
    </div>
  );
}

export default async function DashboardPage() {
  const session = await auth.api.getSession({ headers: await headers() });
  const userId = session!.user.id;
  const todayStr = await getUserToday(userId);
  const profile = await getProfile(userId);

  return (
    <div className="space-y-6">
      <DayRollover timeZone={profile!.timezone} />
      <PageHeader eyebrow={formatDateLine(todayStr)} title="Today" />

      <div className="space-y-4">
        <Suspense
          fallback={
            <div className="space-y-3">
              {Array.from({ length: 4 }).map((_, i) => (
                <Skeleton key={i} className="h-14 w-full" />
              ))}
            </div>
          }
        >
          <TodaySection
            userId={userId}
            today={todayStr}
            timeZone={profile!.timezone}
          />
        </Suspense>
      </div>

      <Suspense fallback={null}>
        <FriendsSection userId={userId} today={todayStr} />
      </Suspense>
    </div>
  );
}
