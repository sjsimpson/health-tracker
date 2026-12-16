import Link from "next/link";

import { format, parseISO } from "date-fns";

import { Block } from "@repo/ui/components/block";
import { Button } from "@repo/ui/components/button";
import { Card } from "@repo/ui/components/card";
import { PageHeader } from "@repo/ui/components/page-header";

import { dayShares, monthGrid, perfectDays, toMonthGoal } from "@/lib/month";
import { requireSession } from "@/lib/session";
import { weekStartOf } from "@/lib/week";
import { getGoalsWithEntries } from "@/queries/goals";
import { getProfile, getUserToday } from "@/queries/profile";
import { StarterGoals } from "@/components/goals/starter-goals";
import { MonthLegend, MonthTracker } from "@/components/month/month-tracker";

export default async function GoalsPage() {
  const session = await requireSession();
  const userId = session.user.id;
  const today = await getUserToday(userId);
  const profile = await getProfile(userId);
  const month = today.slice(0, 7);
  const { goals, entries } = await getGoalsWithEntries(
    userId,
    `${month}-01`,
    today
  );

  const monthGoals = goals.map((g) => toMonthGoal(g, profile?.timezone));
  const grid = monthGrid(monthGoals, entries, month, today);
  const shares = dayShares(grid);
  const perfect = perfectDays(grid, today);

  const active = goals.filter((g) => g.isActive);
  const archived = goals.filter((g) => !g.isActive);

  return (
    <div className="space-y-4">
      <PageHeader
        className={goals.length > 0 ? "xl:hidden" : undefined}
        eyebrow={`${active.length} active · ${archived.length} archived`}
        title="Goals"
        actions={
          <Button variant="header" render={<Link href="/goals/new" />}>
            New goal
          </Button>
        }
      />

      {goals.length > 0 && (
        <Link href="/goals/month" className="block xl:hidden">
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

      {goals.length > 0 && (
        <div className="hidden space-y-4 xl:block">
          <PageHeader
            eyebrow={`${perfect} perfect day${perfect === 1 ? "" : "s"}`}
            title={format(parseISO(today), "MMMM")}
            actions={
              <Button variant="header" render={<Link href="/goals/month" />}>
                Month view
              </Button>
            }
          />
          <Card className="gap-3 px-4 py-3.5">
            <MonthTracker
              grid={grid}
              today={today}
              weekStartsOn={weekStartOf(profile)}
              fit
            />
            <MonthLegend />
          </Card>
        </div>
      )}

      {goals.length === 0 && <StarterGoals userId={userId} />}
    </div>
  );
}
