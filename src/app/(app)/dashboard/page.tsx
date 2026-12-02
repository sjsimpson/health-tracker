import { Suspense } from "react";
import { headers } from "next/headers";
import Link from "next/link";

import {
  endOfMonth,
  format,
  parseISO,
  startOfMonth,
  subMonths,
} from "date-fns";

import { auth } from "@/lib/auth";
import { getFriendsDayProgress } from "@/queries/friends";
import { getCalendarData, getUserGoalsWithTodayStatus } from "@/queries/goals";
import { getProfile, getUserToday } from "@/queries/profile";
import { FriendProgressCard } from "@/components/friends/friend-progress-card";
import { DayRollover } from "@/components/goals/day-rollover";
import { GoalCalendar } from "@/components/goals/goal-calendar";
import { GoalItem } from "@/components/goals/goal-item";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { ItemGroup } from "@/components/ui/item";
import { Skeleton } from "@/components/ui/skeleton";

async function GoalsSection({
  userId,
  today,
}: {
  userId: string;
  today: string;
}) {
  const goals = await getUserGoalsWithTodayStatus(userId, today);
  const checkedCount = goals.filter((g) => g.isCheckedToday).length;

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

  return (
    <>
      <p className="text-muted-foreground -mt-4">
        {checkedCount} of {goals.length} goals checked off today
      </p>
      <ItemGroup className="flex-1">
        {goals.map((goal) => (
          <GoalItem key={goal.id} goal={goal} today={today} />
        ))}
      </ItemGroup>
    </>
  );
}

async function CalendarSection({
  userId,
  today,
}: {
  userId: string;
  today: string;
}) {
  const now = parseISO(today);
  const calStartStr = format(startOfMonth(subMonths(now, 2)), "yyyy-MM-dd");
  const calEndStr = format(endOfMonth(now), "yyyy-MM-dd");

  const profile = await getProfile(userId);
  const calendarMap = await getCalendarData(
    userId,
    calStartStr,
    calEndStr,
    profile?.timezone
  );

  const weekStartsOn = (profile?.weekStartsOn ?? 0) as
    | 0
    | 1
    | 2
    | 3
    | 4
    | 5
    | 6;

  const calendarData: Record<
    string,
    {
      date: string;
      totalGoals: number;
      completedGoals: number;
      allCompleted: boolean;
      goals: { type: string; completed: boolean }[];
    }
  > = {};
  for (const [key, value] of calendarMap) {
    calendarData[key] = value;
  }

  return (
    <GoalCalendar
      data={calendarData}
      today={today}
      weekStartsOn={weekStartsOn}
    />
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
      <DayRollover today={todayStr} timeZone={profile!.timezone} />
      <div className="flex items-center justify-between">
        <h1 className="text-2xl font-bold">Dashboard</h1>
        <Button variant="outline" render={<Link href="/weight" />}>
          Log weight
        </Button>
      </div>

      <div className="flex flex-col gap-6 lg:flex-row">
        <div className="flex-1 space-y-4">
          <Suspense
            fallback={
              <div className="space-y-3">
                {Array.from({ length: 4 }).map((_, i) => (
                  <Skeleton key={i} className="h-14 w-full" />
                ))}
              </div>
            }
          >
            <GoalsSection userId={userId} today={todayStr} />
          </Suspense>
        </div>

        <Card className="w-full shrink-0 self-start lg:w-64">
          <CardHeader className="pb-2">
            <CardTitle className="text-sm">Calendar</CardTitle>
          </CardHeader>
          <CardContent>
            <Suspense fallback={<Skeleton className="h-48 w-full" />}>
              <CalendarSection userId={userId} today={todayStr} />
            </Suspense>
          </CardContent>
        </Card>
      </div>

      <Suspense fallback={null}>
        <FriendsSection userId={userId} today={todayStr} />
      </Suspense>
    </div>
  );
}
