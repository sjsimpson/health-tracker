import { notFound } from "next/navigation";

import { CaretDown } from "@phosphor-icons/react/dist/ssr";
import { format, parseISO } from "date-fns";

import { Card } from "@repo/ui/components/card";
import {
  Collapsible,
  CollapsibleContent,
  CollapsibleTrigger,
} from "@repo/ui/components/collapsible";
import { PageHeader } from "@repo/ui/components/page-header";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@repo/ui/components/table";
import { cn } from "@repo/ui/lib/utils";

import { goalColor } from "@/lib/goal-colors";
import { hitRate, liveStreak, targetLabel } from "@/lib/goal-stats";
import { toMonthGoal } from "@/lib/month";
import { requireSession } from "@/lib/session";
import { weekStartOf } from "@/lib/week";
import {
  getAllGoalEntries,
  getGoalById,
  getGoalChartData,
  getGoalHistory,
  getWeekBounds,
} from "@/queries/goals";
import { getProfile, getUserToday } from "@/queries/profile";
import {
  CheckInToggle,
  NumericCheckIn,
} from "@/components/goals/check-in-form";
import { DayRollover } from "@/components/goals/day-rollover";
import { TargetChart, WeeklyHitsChart } from "@/components/goals/goal-charts";
import { GoalEditDialog } from "@/components/goals/goal-edit-dialog";
import { GoalMonthCalendar } from "@/components/goals/goal-month-calendar";
import { BackLink } from "@/components/layout/back-link";

function Tile({
  label,
  children,
}: {
  label: string;
  children: React.ReactNode;
}) {
  return (
    <div className="border-rule bg-card rounded-md border-[1.5px] p-2">
      <p className="label-mono text-ink-3 text-[9.5px]">{label}</p>
      <b className="title-wide mt-1 block text-[22px] normal-case">
        {children}
      </b>
    </div>
  );
}

function SectionCard({
  label,
  className,
  children,
}: {
  label: string;
  className?: string;
  children: React.ReactNode;
}) {
  return (
    <Card className={cn("gap-2 px-3 py-2.5", className)}>
      <p className="label-mono text-ink-3 text-[9.5px]">{label}</p>
      {children}
    </Card>
  );
}

export default async function GoalDetailPage({
  params,
}: {
  params: Promise<{ goalId: string }>;
}) {
  const { goalId } = await params;
  const session = await requireSession();
  const userId = session.user.id;
  const [goal, today, profile] = await Promise.all([
    getGoalById(goalId, userId),
    getUserToday(userId),
    getProfile(userId),
  ]);

  if (!goal) {
    notFound();
  }

  const isNumeric = goal.targetValue !== null;
  const stretchWeekly = !isNumeric;
  const target = Number(goal.targetValue);
  const color = goalColor(goal.type);
  const monthGoal = toMonthGoal(goal, profile?.timezone);
  const weekStartsOn = weekStartOf(profile);

  const [entries, history, chartData] = await Promise.all([
    getAllGoalEntries(goalId),
    getGoalHistory(userId, goal, profile?.timezone),
    getGoalChartData(
      goalId,
      today,
      goal.daysPerWeek,
      weekStartsOn,
      isNumeric ? target : null
    ),
  ]);

  const todayEntry = entries.find((e) => e.date === today);
  const weekStart = getWeekBounds(today, weekStartsOn).start;
  const weekHits = entries.filter(
    (e) => e.completed && e.date >= weekStart && e.date <= today
  ).length;
  const rate = hitRate({
    completedDates: entries.filter((e) => e.completed).map((e) => e.date),
    daysPerWeek: goal.daysPerWeek,
    createdOn: monthGoal.createdOn,
    today,
  });
  const streak = liveStreak(goal.streak, today);

  return (
    <div className="space-y-4">
      <DayRollover timeZone={profile!.timezone} />
      <PageHeader
        back={
          <span className="xl:hidden">
            <BackLink href="/goals" label="Goals" />
          </span>
        }
        eyebrow={`${targetLabel(goal)} · ${goal.visibility}${
          monthGoal.archivedOn
            ? ` · archived ${format(parseISO(monthGoal.archivedOn), "MMM d")}`
            : ""
        }`}
        title={<span style={{ color }}>{goal.type}</span>}
        actions={goal.isActive ? <GoalEditDialog goal={goal} /> : undefined}
      />

      <div className="grid grid-cols-3 gap-2">
        <Tile label="Week">
          {weekHits}/{goal.daysPerWeek}
        </Tile>
        <Tile label="Streak">
          {streak}
          <small className="text-ink-3 font-mono text-[10px] font-medium">
            {" "}
            d
          </small>
        </Tile>
        <Tile label="Hit rate">
          {Math.round(rate * 100)}
          <small className="text-ink-3 font-mono text-[10px] font-medium">
            %
          </small>
        </Tile>
      </div>

      {goal.isActive && (
        <SectionCard label="Today">
          <div className="flex items-center gap-3">
            {isNumeric ? (
              <NumericCheckIn
                goalId={goal.id}
                date={today}
                unit={goal.unit ?? ""}
                targetValue={target}
                currentValue={
                  todayEntry?.value != null
                    ? Number(todayEntry.value)
                    : undefined
                }
              />
            ) : (
              <>
                <CheckInToggle
                  goalId={goal.id}
                  date={today}
                  isChecked={todayEntry?.completed === true}
                />
                <p className="text-sm font-medium">
                  {todayEntry?.completed ? "Checked off" : "Not yet today"}
                </p>
              </>
            )}
          </div>
        </SectionCard>
      )}

      <div
        className={cn(
          "space-y-4 xl:grid xl:grid-cols-2 xl:gap-4 xl:space-y-0",
          stretchWeekly ? "xl:items-stretch" : "xl:items-start"
        )}
      >
        <Card className="gap-2 px-3 py-3">
          <GoalMonthCalendar
            goal={history.monthGoal}
            entries={history.byDate}
            today={today}
            color={color}
            weekStartsOn={weekStartsOn}
          />
        </Card>

        <div
          className={cn("space-y-4", stretchWeekly && "xl:flex xl:flex-col")}
        >
          {isNumeric && (
            <SectionCard
              label={`Last 12 weeks vs ${goal.targetDirection === "under" ? "≤" : "≥"} ${target.toLocaleString("en-US")}${goal.unit ? ` ${goal.unit}` : ""}`}
            >
              <TargetChart
                days={chartData.days}
                target={target}
                unit={goal.unit}
                color={color}
              />
            </SectionCard>
          )}

          <SectionCard
            label="Days hit per week"
            className={stretchWeekly ? "xl:flex-1" : undefined}
          >
            <WeeklyHitsChart
              weeks={chartData.weeks}
              daysPerWeek={goal.daysPerWeek}
              color={color}
              className={
                stretchWeekly
                  ? "xl:h-auto xl:min-h-[150px] xl:flex-1"
                  : undefined
              }
            />
          </SectionCard>
        </div>
      </div>

      <Collapsible defaultOpen={false}>
        <Card className="gap-0 px-3 py-2.5">
          <CollapsibleTrigger className="label-mono text-ink-3 flex w-full items-center justify-between text-[9.5px]">
            History
            <CaretDown
              size={14}
              className="transition-transform data-[panel-open]:rotate-180"
            />
          </CollapsibleTrigger>
          <CollapsibleContent>
            {entries.length === 0 ? (
              <p className="text-muted-foreground pt-2 text-sm">
                Nothing logged yet. The page is all yours.
              </p>
            ) : (
              <Table className="mt-2">
                <TableHeader>
                  <TableRow>
                    <TableHead>Date</TableHead>
                    <TableHead className="text-right">
                      {isNumeric ? "Value" : "Status"}
                    </TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {entries.slice(0, 60).map((entry) => (
                    <TableRow key={entry.id}>
                      <TableCell className="text-muted-foreground font-mono">
                        {entry.date}
                      </TableCell>
                      <TableCell
                        className="text-right font-mono"
                        style={entry.completed ? { color } : undefined}
                      >
                        {isNumeric
                          ? `${Number(entry.value).toLocaleString("en-US")} ${goal.unit ?? ""}`
                          : "Done"}
                      </TableCell>
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
            )}
          </CollapsibleContent>
        </Card>
      </Collapsible>

      <p className="text-muted-foreground px-1 text-sm italic">
        <span className="text-sun not-italic">— </span>
        {streak > 2
          ? `${streak} days in a row. The page is filling up.`
          : "Nothing fancy. Just check the box tomorrow."}
      </p>
    </div>
  );
}
