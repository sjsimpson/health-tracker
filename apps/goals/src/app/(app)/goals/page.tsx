import { headers } from "next/headers";
import Link from "next/link";

import { format, parseISO, subDays } from "date-fns";

import { auth } from "@repo/auth";
import { Block } from "@repo/ui/components/block";
import { Button } from "@repo/ui/components/button";
import { Card } from "@repo/ui/components/card";
import { PageHeader } from "@repo/ui/components/page-header";
import { cn } from "@repo/ui/lib/utils";

import { goalColor } from "@/lib/goal-colors";
import {
  HIT_RATE_WINDOW_DAYS,
  hitRate,
  liveStreak,
  targetLabel,
} from "@/lib/goal-stats";
import {
  cellFor,
  dayShares,
  monthGrid,
  perfectDays,
  toMonthGoal,
} from "@/lib/month";
import { getGoalsWithEntries } from "@/queries/goals";
import { getProfile, getUserToday } from "@/queries/profile";

const RECENT_DAYS = 14;

export default async function GoalsPage() {
  const session = await auth.api.getSession({ headers: await headers() });
  const userId = session!.user.id;
  const today = await getUserToday(userId);
  const profile = await getProfile(userId);
  const month = today.slice(0, 7);
  const from = [
    `${month}-01`,
    format(subDays(parseISO(today), HIT_RATE_WINDOW_DAYS - 1), "yyyy-MM-dd"),
  ].sort()[0];
  const { goals, entries } = await getGoalsWithEntries(userId, from, today);

  const monthGoals = goals.map((g) => toMonthGoal(g, profile?.timezone));
  const grid = monthGrid(monthGoals, entries, month, today);
  const shares = dayShares(grid);
  const perfect = perfectDays(grid, today);
  const recentDays = Array.from({ length: RECENT_DAYS }, (_, i) =>
    format(subDays(parseISO(today), RECENT_DAYS - 1 - i), "yyyy-MM-dd")
  );
  const entriesByGoal = new Map<string, Map<string, boolean>>();
  for (const e of entries) {
    if (!entriesByGoal.has(e.goalId)) entriesByGoal.set(e.goalId, new Map());
    entriesByGoal.get(e.goalId)!.set(e.date, e.completed);
  }

  const active = goals.filter((g) => g.isActive);
  const archived = goals.filter((g) => !g.isActive);

  return (
    <div className="space-y-4">
      <PageHeader
        eyebrow={`${active.length} active · ${archived.length} archived`}
        title="Goals"
        actions={
          <Button variant="header" render={<Link href="/goals/new" />}>
            New goal
          </Button>
        }
      />

      {goals.length > 0 && (
        <Link href="/goals/month" className="block">
          <Card className="ease-snap gap-2 px-3 py-2.5 transition-transform active:scale-[0.98]">
            <div className="label-mono text-ink-3 flex justify-between text-[9.5px]">
              <span>Month view</span>
              <span>Open ›</span>
            </div>
            <div className="grid grid-cols-[repeat(16,minmax(0,1fr))] gap-[3px]">
              {grid.days.map((day, i) => {
                const pct =
                  shares[i] === 1
                    ? 100
                    : shares[i] >= 0.6
                      ? 55
                      : shares[i] > 0
                        ? 22
                        : 0;
                return (
                  <Block
                    key={day}
                    today={day === today}
                    state={day > today ? "future" : "empty"}
                    className="aspect-square size-auto rounded-[2.5px]"
                    style={
                      pct
                        ? {
                            background: `color-mix(in oklab, var(--sun) ${pct}%, var(--card))`,
                            borderColor: `color-mix(in oklab, var(--sun) ${Math.max(pct, 30)}%, var(--card))`,
                          }
                        : undefined
                    }
                  />
                );
              })}
            </div>
            <p className="text-ink-3 font-mono text-[10.5px]">
              {format(parseISO(today), "MMMM")} · {perfect} perfect day
              {perfect === 1 ? "" : "s"}
            </p>
          </Card>
        </Link>
      )}

      {goals.length === 0 ? (
        <Card className="text-muted-foreground px-4 py-8 text-center text-sm">
          No goals yet. Create one to get started.
        </Card>
      ) : (
        <Card className="gap-0 px-3 py-1">
          {[...active, ...archived].map((goal) => {
            const color = goalColor(goal.type);
            const monthGoal = toMonthGoal(goal, profile?.timezone);
            const byDate = entriesByGoal.get(goal.id) ?? new Map();
            const rate = hitRate({
              completedDates: [...byDate].filter(([, c]) => c).map(([d]) => d),
              daysPerWeek: goal.daysPerWeek,
              createdOn: monthGoal.createdOn,
              today,
            });
            return (
              <Link
                key={goal.id}
                href={`/goals/${goal.id}`}
                className="border-border ease-snap block rounded-md border-b px-0.5 py-2.5 transition-transform last:border-b-0 active:scale-[0.98]"
              >
                <div className="flex items-center justify-between gap-2">
                  <span
                    className={cn(
                      "flex min-w-0 items-center gap-1.5 text-sm font-semibold",
                      !goal.isActive && "text-ink-3 line-through"
                    )}
                  >
                    <i
                      className={cn(
                        "size-[7px] shrink-0 rounded-full",
                        !goal.isActive && "opacity-50"
                      )}
                      style={{ background: color }}
                    />
                    <span className="truncate">{goal.type}</span>
                  </span>
                  <span className="text-ink-3 font-mono text-[10px] whitespace-nowrap">
                    {goal.isActive ? (
                      <>
                        <b className="text-foreground">
                          {liveStreak(goal.streak, today)}d
                        </b>{" "}
                        streak ·{" "}
                        <b className="text-foreground">
                          {Math.round(rate * 100)}%
                        </b>
                      </>
                    ) : (
                      `archived ${format(parseISO(monthGoal.archivedOn!), "MMM d")}`
                    )}
                  </span>
                </div>
                <p className="text-ink-3 mt-0.5 font-mono text-[10.5px]">
                  {targetLabel(goal)}
                </p>
                {goal.isActive && (
                  <div className="mt-1.5 flex gap-[3px]">
                    {recentDays.map((day) => {
                      const cell = cellFor(
                        monthGoal,
                        day,
                        today,
                        byDate.get(day)
                      );
                      return (
                        <Block
                          key={day}
                          color={color}
                          state={cell.state}
                          today={cell.today}
                          className="size-[15px] rounded-[2.5px] text-[9px]"
                        />
                      );
                    })}
                  </div>
                )}
              </Link>
            );
          })}
        </Card>
      )}
    </div>
  );
}
