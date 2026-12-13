import { headers } from "next/headers";
import { notFound } from "next/navigation";

import {
  ArrowDownRight,
  ArrowRight,
  ArrowUpRight,
} from "@phosphor-icons/react/dist/ssr";
import { addDays, format, parseISO, subDays } from "date-fns";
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
import { Block } from "@repo/ui/components/block";
import { Card } from "@repo/ui/components/card";
import { PageHeader } from "@repo/ui/components/page-header";

import { todayInTimeZone } from "@/lib/dates";
import { goalColor } from "@/lib/goal-colors";
import { liveStreak, targetLabel } from "@/lib/goal-stats";
import { weightTrend } from "@/lib/weight-trend";
import { areFriends } from "@/queries/friends";
import { getWeekBounds } from "@/queries/goals";
import { BackLink } from "@/components/layout/back-link";

const trendCopy = {
  up: { icon: ArrowUpRight, label: "Trending up" },
  down: { icon: ArrowDownRight, label: "Trending down" },
  steady: { icon: ArrowRight, label: "Holding steady" },
} as const;

export default async function FriendProfilePage({
  params,
}: {
  params: Promise<{ userId: string }>;
}) {
  const { userId: friendId } = await params;
  const session = await auth.api.getSession({ headers: await headers() });

  if (!(await areFriends(session!.user.id, friendId))) {
    notFound();
  }

  const [friend, profile] = await Promise.all([
    db.query.user.findFirst({ where: eq(user.id, friendId) }),
    db.query.userProfiles.findFirst({
      where: eq(userProfiles.userId, friendId),
    }),
  ]);

  if (!friend) {
    notFound();
  }

  const today = todayInTimeZone(profile?.timezone);
  const { start } = getWeekBounds(today);
  const days = Array.from({ length: 7 }, (_, i) =>
    format(addDays(parseISO(start), i), "yyyy-MM-dd")
  );

  const [friendGoals, weekEntries, weights] = await Promise.all([
    db.query.goals.findMany({
      where: and(
        eq(goals.userId, friendId),
        eq(goals.isActive, true),
        eq(goals.visibility, "public")
      ),
      with: { streak: true },
    }),
    db.query.goalEntries.findMany({
      where: and(
        eq(goalEntries.userId, friendId),
        gte(goalEntries.date, start),
        lte(goalEntries.date, today)
      ),
    }),
    profile?.weightVisibility === "public"
      ? db.query.weightEntries.findMany({
          where: and(
            eq(weightEntries.userId, friendId),
            gte(
              weightEntries.date,
              format(subDays(parseISO(today), 13), "yyyy-MM-dd")
            )
          ),
        })
      : Promise.resolve([]),
  ]);

  const done = new Set(
    weekEntries.filter((e) => e.completed).map((e) => `${e.goalId}:${e.date}`)
  );
  const trend = weightTrend(
    weights.map((w) => ({ date: w.date, weight: Number(w.weight) })),
    today
  );
  const TrendIcon = trend ? trendCopy[trend].icon : null;

  return (
    <div className="space-y-4">
      <PageHeader
        back={<BackLink href="/friends" label="Friends" />}
        eyebrow={`${friendGoals.length} public goal${friendGoals.length === 1 ? "" : "s"}`}
        title={friend.name}
      />

      {trend && TrendIcon && (
        <Card className="flex-row items-center gap-2 px-3 py-2.5">
          <TrendIcon weight="bold" className="text-sat size-5" />
          <p className="text-sm font-semibold">
            Weight: {trendCopy[trend].label.toLowerCase()}
          </p>
          <span className="text-ink-3 ml-auto font-mono text-[10.5px]">
            this week vs last
          </span>
        </Card>
      )}

      <Card className="gap-0 px-3 py-2">
        <p className="label-mono text-ink-3 pt-0.5 pb-1 text-[9.5px]">
          This week
        </p>
        {friendGoals.length === 0 ? (
          <p className="text-muted-foreground py-3 text-sm">
            {friend.name} hasn&apos;t shared any goals yet.
          </p>
        ) : (
          friendGoals.map((goal) => {
            const color = goalColor(goal.type);
            const hits = days.filter((d) => done.has(`${goal.id}:${d}`)).length;
            return (
              <div
                key={goal.id}
                className="border-border border-b py-2.5 last:border-b-0"
              >
                <div className="flex items-center justify-between gap-2">
                  <span className="flex items-center gap-1.5 text-sm font-semibold">
                    <i
                      className="size-[7px] rounded-full"
                      style={{ background: color }}
                    />
                    {goal.type}
                  </span>
                  <span className="text-ink-3 font-mono text-[10px]">
                    <b className="text-foreground">
                      {hits}/{goal.daysPerWeek}
                    </b>{" "}
                    this week ·{" "}
                    <b className="text-foreground">
                      {liveStreak(goal.streak, today)}d
                    </b>{" "}
                    streak
                  </span>
                </div>
                <p className="text-ink-3 mt-0.5 font-mono text-[10.5px]">
                  {targetLabel({ ...goal, targetValue: null })}
                </p>
                <div className="mt-1.5 flex gap-[3px]">
                  {days.map((day) => (
                    <Block
                      key={day}
                      color={color}
                      today={day === today}
                      state={
                        day > today
                          ? "future"
                          : done.has(`${goal.id}:${day}`)
                            ? "on"
                            : "empty"
                      }
                      className="size-[18px]"
                    />
                  ))}
                </div>
              </div>
            );
          })
        )}
      </Card>
    </div>
  );
}
