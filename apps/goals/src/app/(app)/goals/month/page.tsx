import Link from "next/link";

import { addMonths, format, parseISO, subMonths } from "date-fns";

import { Card } from "@repo/ui/components/card";
import { PageHeader } from "@repo/ui/components/page-header";
import { cn } from "@repo/ui/lib/utils";

import {
  monthDays,
  monthFromParam,
  monthGrid,
  perfectDays,
  toMonthGoal,
} from "@/lib/month";
import { requireSession } from "@/lib/session";
import { weekStartOf } from "@/lib/week";
import { getGoalsWithEntries } from "@/queries/goals";
import { getProfile, getUserToday } from "@/queries/profile";
import { BackLink } from "@/components/layout/back-link";
import { MonthLegend, MonthTracker } from "@/components/month/month-tracker";

function shiftMonth(month: string, by: number) {
  const date = parseISO(`${month}-01`);
  return format(by > 0 ? addMonths(date, by) : subMonths(date, -by), "yyyy-MM");
}

function MonthLink({
  month,
  label,
  disabled,
  children,
}: {
  month: string;
  label: string;
  disabled: boolean;
  children: React.ReactNode;
}) {
  const className = cn(
    "relative touch-target border-rule bg-card ease-snap grid size-7 place-items-center rounded-md border-[1.5px] text-sm font-bold transition-transform active:scale-[0.88]",
    disabled && "pointer-events-none opacity-30"
  );
  return disabled ? (
    <span aria-disabled className={className} aria-label={label}>
      {children}
    </span>
  ) : (
    <Link
      href={`/goals/month?m=${month}`}
      aria-label={label}
      className={className}
    >
      {children}
    </Link>
  );
}

export default async function MonthPage({
  searchParams,
}: {
  searchParams: Promise<{ m?: string }>;
}) {
  const session = await requireSession();
  const userId = session.user.id;
  const today = await getUserToday(userId);
  const profile = await getProfile(userId);
  const current = today.slice(0, 7);
  const { m } = await searchParams;
  const month = monthFromParam(m, today);

  const days = monthDays(month);
  const { goals, entries } = await getGoalsWithEntries(
    userId,
    days[0],
    days.at(-1)!
  );
  const monthGoals = goals.map((g) => toMonthGoal(g, profile?.timezone));
  const earliest = monthGoals.map((g) => g.createdOn.slice(0, 7)).sort()[0];
  const grid = monthGrid(monthGoals, entries, month, today);
  const perfect = perfectDays(grid, today);

  return (
    <div className="space-y-4">
      <PageHeader
        back={<BackLink href="/goals" label="Goals" />}
        eyebrow={`${perfect} perfect day${perfect === 1 ? "" : "s"}`}
        title={format(parseISO(`${month}-01`), "MMMM yyyy")}
        actions={
          <span className="flex gap-4">
            <MonthLink
              month={shiftMonth(month, -1)}
              label="Previous month"
              disabled={!earliest || month <= earliest}
            >
              ‹
            </MonthLink>
            <MonthLink
              month={shiftMonth(month, 1)}
              label="Next month"
              disabled={month >= current}
            >
              ›
            </MonthLink>
          </span>
        }
      />
      <Card className="gap-3 px-3 py-3 md:mx-[calc((100%-min(100vw-3rem,1000px))/2)] md:px-5">
        {grid.rows.length === 0 ? (
          <p className="text-muted-foreground py-6 text-center text-sm">
            No goals this month. The page is all yours.
          </p>
        ) : (
          <MonthTracker
            grid={grid}
            today={today}
            weekStartsOn={weekStartOf(profile)}
          />
        )}
        <MonthLegend />
      </Card>
    </div>
  );
}
