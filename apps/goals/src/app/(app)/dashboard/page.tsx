import { Suspense } from "react";

import { format, parseISO, subDays } from "date-fns";

import { Card } from "@repo/ui/components/card";
import { PageHeader } from "@repo/ui/components/page-header";
import { Skeleton } from "@repo/ui/components/skeleton";

import { formatDateLine } from "@/lib/dates";
import { requireSession } from "@/lib/session";
import { dailyLine, perfectDayStreak } from "@/lib/today";
import { weekStartOf, type WeekStart } from "@/lib/week";
import { getFriendsDayProgress } from "@/queries/friends";
import {
  getCalendarData,
  getUserGoalsWithTodayStatus,
  getWeekBounds,
} from "@/queries/goals";
import { getProfile, getUserToday } from "@/queries/profile";
import { FriendProgressRow } from "@/components/friends/friend-progress-card";
import { DayRollover } from "@/components/goals/day-rollover";
import { StarterGoals } from "@/components/goals/starter-goals";
import { TodayCard } from "@/components/today/today-card";
import { WeekCard } from "@/components/today/week-card";

async function TodaySection({
  userId,
  today,
  timeZone,
  weekStartsOn,
}: {
  userId: string;
  today: string;
  weekStartsOn: WeekStart;
  timeZone: string;
}) {
  const goals = await getUserGoalsWithTodayStatus(userId, today, weekStartsOn);

  if (goals.length === 0) {
    return <StarterGoals userId={userId} />;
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
        weekStart={getWeekBounds(today, weekStartsOn).start}
        today={today}
      />
      <p className="text-muted-foreground px-1 text-sm italic">
        <span className="text-sun not-italic">— </span>
        {dailyLine({ done, total: goals.length, perfectStreak, today })}
      </p>
    </>
  );
}

async function FriendsSection({ userId }: { userId: string }) {
  const friendsProgress = await getFriendsDayProgress(userId);

  if (friendsProgress.length === 0) return null;

  return (
    <Card className="gap-0 px-3 py-2">
      <p className="label-mono text-ink-3 pt-0.5 text-[9.5px]">Friends today</p>
      {friendsProgress.map((friend) => (
        <FriendProgressRow key={friend.friendId} friend={friend} />
      ))}
    </Card>
  );
}

export default async function DashboardPage() {
  const session = await requireSession();
  const userId = session.user.id;
  const todayStr = await getUserToday(userId);
  const profile = await getProfile(userId);

  return (
    <div className="space-y-6">
      <DayRollover timeZone={profile!.timezone} />
      <PageHeader
        eyebrow={formatDateLine(todayStr, weekStartOf(profile))}
        title="Today"
      />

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
            weekStartsOn={weekStartOf(profile)}
          />
        </Suspense>
      </div>

      <Suspense fallback={null}>
        <FriendsSection userId={userId} />
      </Suspense>
    </div>
  );
}
