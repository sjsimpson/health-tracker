import Link from "next/link";

import { format, parseISO, subDays } from "date-fns";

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
import { cellFor, toMonthGoal } from "@/lib/month";
import { getGoalsWithEntries } from "@/queries/goals";
import { getProfile, getUserToday } from "@/queries/profile";
import { GoalListLink } from "@/components/goals/goal-list-link";

const RECENT_DAYS = 14;

export async function GoalList({ userId }: { userId: string }) {
  const [today, profile] = await Promise.all([
    getUserToday(userId),
    getProfile(userId),
  ]);
  const { goals, entries } = await getGoalsWithEntries(
    userId,
    format(subDays(parseISO(today), HIT_RATE_WINDOW_DAYS - 1), "yyyy-MM-dd"),
    today
  );
  if (goals.length === 0) return null;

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
        as="h2"
        className="hidden xl:flex"
        eyebrow={`${active.length} active · ${archived.length} archived`}
        title="Goals"
        actions={
          <Button variant="header" render={<Link href="/goals/new" />}>
            New goal
          </Button>
        }
      />
      <Card data-goal-list className="gap-0 px-3 py-1">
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
            <GoalListLink
              key={goal.id}
              href={`/goals/${goal.id}`}
              className="border-border ease-snap aria-[current=page]:bg-muted block rounded-md border-b px-0.5 py-2.5 transition-transform last:border-b-0 active:scale-[0.98] aria-[current=page]:-mx-1.5 aria-[current=page]:px-2 aria-[current=page]:shadow-[inset_3px_0_0_var(--rule)]"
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
            </GoalListLink>
          );
        })}
      </Card>
    </div>
  );
}
