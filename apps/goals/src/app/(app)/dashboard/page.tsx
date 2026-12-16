import { Suspense } from "react";
import Link from "next/link";

import { format, parseISO, subDays } from "date-fns";

import { Card } from "@repo/ui/components/card";
import { PageHeader } from "@repo/ui/components/page-header";
import { Skeleton } from "@repo/ui/components/skeleton";

import { formatDateLine } from "@/lib/dates";
import { monthGrid, perfectDays, toMonthGoal } from "@/lib/month";
import { requireSession } from "@/lib/session";
import { dailyLine, perfectDayStreak } from "@/lib/today";
import { weekStartOf, type WeekStart } from "@/lib/week";
import { getFriendsDayProgress } from "@/queries/friends";
import {
  getCalendarData,
  getGoalsWithEntries,
  getUserGoalsWithTodayStatus,
  getWeekBounds,
} from "@/queries/goals";
import { getProfile, getUserToday } from "@/queries/profile";
import { FriendProgressRow } from "@/components/friends/friend-progress-card";
import { DayRollover } from "@/components/goals/day-rollover";
import { StarterGoals } from "@/components/goals/starter-goals";
import { MonthLegend, MonthTracker } from "@/components/month/month-tracker";
import { TodayCard } from "@/components/today/today-card";
import { WeekCard } from "@/components/today/week-card";

function StatTile({
  label,
  value,
  note,
}: {
  label: string;
  value: React.ReactNode;
  note: string;
}) {
  return (
    <div className="border-rule bg-card rounded-md border-[1.5px] px-4 py-3">
      <p className="label-mono text-ink-3 text-[9.5px]">{label}</p>
      <b className="title-wide mt-2 block text-4xl">{value}</b>
      <p className="text-muted-foreground mt-1.5 text-xs">{note}</p>
    </div>
  );
}

async function MonthPanel({
  userId,
  today,
  timeZone,
  weekStartsOn,
  perfectStreak,
  weekDone,
  weekTarget,
}: {
  userId: string;
  today: string;
  timeZone: string;
  weekStartsOn: WeekStart;
  perfectStreak: number;
  weekDone: number;
  weekTarget: number;
}) {
  const month = today.slice(0, 7);
  const { goals, entries } = await getGoalsWithEntries(
    userId,
    `${month}-01`,
    today
  );
  const grid = monthGrid(
    goals.map((g) => toMonthGoal(g, timeZone)),
    entries,
    month,
    today
  );
  const monthName = format(parseISO(today), "MMMM");

  return (
    <div className="space-y-4">
      <Card className="gap-3 px-4 py-3.5">
        <div className="flex items-baseline justify-between">
          <h2 className="title-wide text-xl">{monthName}</h2>
          <Link
            href="/goals/month"
            className="label-mono text-ink-3 hover:text-foreground text-[9.5px]"
          >
            Month view ›
          </Link>
        </div>
        <MonthTracker
          grid={grid}
          today={today}
          weekStartsOn={weekStartsOn}
          fit
        />
        <MonthLegend />
      </Card>
      <div className="grid grid-cols-3 gap-4">
        <StatTile
          label="Perfect-day streak"
          value={`${perfectStreak}d`}
          note="Every goal, every day"
        />
        <StatTile
          label="This week"
          value={`${weekDone}/${weekTarget}`}
          note="Check-ins toward weekly targets"
        />
        <StatTile
          label={monthName}
          value={perfectDays(grid, today)}
          note="Perfect days so far"
        />
      </div>
    </div>
  );
}

async function TodaySection({
  userId,
  today,
  timeZone,
  weekStartsOn,
  friends,
}: {
  userId: string;
  today: string;
  weekStartsOn: WeekStart;
  timeZone: string;
  friends: React.ReactNode;
}) {
  const goals = await getUserGoalsWithTodayStatus(userId, today, weekStartsOn);

  if (goals.length === 0) {
    return (
      <>
        <StarterGoals userId={userId} />
        {friends}
      </>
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

  const weekDone = goals.reduce(
    (sum, g) => sum + Math.min(g.weekCompletedDays, g.daysPerWeek),
    0
  );
  const weekTarget = goals.reduce((sum, g) => sum + g.daysPerWeek, 0);

  return (
    <div className="xl:grid xl:grid-cols-[minmax(340px,2fr)_minmax(0,3fr)] xl:items-start xl:gap-6">
      <div className="space-y-4">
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
        <div className="xl:hidden">
          <WeekCard
            goals={goals}
            weekStart={getWeekBounds(today, weekStartsOn).start}
            today={today}
          />
        </div>
        <p className="text-muted-foreground px-1 text-sm italic">
          <span className="text-sun not-italic">— </span>
          {dailyLine({ done, total: goals.length, perfectStreak, today })}
        </p>
        {friends}
      </div>
      <div className="hidden xl:block">
        <Suspense fallback={<Skeleton className="h-72 w-full" />}>
          <MonthPanel
            userId={userId}
            today={today}
            timeZone={timeZone}
            weekStartsOn={weekStartsOn}
            perfectStreak={perfectStreak}
            weekDone={weekDone}
            weekTarget={weekTarget}
          />
        </Suspense>
      </div>
    </div>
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
    <div data-wide className="space-y-6">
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
            friends={
              <Suspense fallback={null}>
                <FriendsSection userId={userId} />
              </Suspense>
            }
          />
        </Suspense>
      </div>
    </div>
  );
}
