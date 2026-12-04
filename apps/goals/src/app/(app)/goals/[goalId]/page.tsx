import { headers } from "next/headers";
import { notFound } from "next/navigation";

import { CaretDown } from "@phosphor-icons/react/dist/ssr";

import { auth } from "@repo/auth";
import { Badge } from "@repo/ui/components/badge";
import {
  Card,
  CardContent,
  CardHeader,
  CardTitle,
} from "@repo/ui/components/card";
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

import {
  getGoalById,
  getGoalChartData,
  getGoalEntries,
  getWeekEntries,
} from "@/queries/goals";
import { getProfile, getUserToday } from "@/queries/profile";
import {
  CheckInToggle,
  NumericCheckIn,
} from "@/components/goals/check-in-form";
import { DayRollover } from "@/components/goals/day-rollover";
import { GoalEditDialog } from "@/components/goals/goal-edit-dialog";
import { GoalProgressChart } from "@/components/goals/goal-weekly-chart";
import { StreakBadge } from "@/components/goals/streak-badge";
import { BackLink } from "@/components/layout/back-link";

export default async function GoalDetailPage({
  params,
}: {
  params: Promise<{ goalId: string }>;
}) {
  const { goalId } = await params;
  const session = await auth.api.getSession({ headers: await headers() });
  const [goal, today] = await Promise.all([
    getGoalById(goalId, session!.user.id),
    getUserToday(session!.user.id),
  ]);

  if (!goal) {
    notFound();
  }

  const isNumeric = goal.targetValue !== null;

  const [entries, weekEntries, chartData] = await Promise.all([
    getGoalEntries(goalId, 30),
    getWeekEntries(session!.user.id, today),
    getGoalChartData(
      goalId,
      today,
      goal.daysPerWeek,
      goal.targetValue ? Number(goal.targetValue) : null
    ),
  ]);

  const todayEntry = entries.find((e) => e.date === today);
  const isCheckedToday = isNumeric
    ? todayEntry !== undefined &&
      todayEntry.value !== null &&
      Number(todayEntry.value) >= Number(goal.targetValue)
    : todayEntry !== undefined;
  const weekCount = weekEntries.filter((e) => e.goalId === goalId).length;
  const weekRemaining = Math.max(0, goal.daysPerWeek - weekCount);

  const profile = await getProfile(session!.user.id);

  return (
    <div className="space-y-6">
      <DayRollover timeZone={profile!.timezone} />
      <PageHeader
        back={<BackLink href="/goals" label="Goals" />}
        title={goal.type}
        actions={<GoalEditDialog goal={goal} />}
      />
      <div className="flex items-center gap-2">
        <StreakBadge streak={goal.streak?.currentStreak ?? 0} />
        <Badge variant="outline">{goal.visibility}</Badge>
      </div>

      <Card>
        <CardHeader>
          <CardTitle className="text-base">Today</CardTitle>
        </CardHeader>
        <CardContent>
          <div className="flex items-center gap-3">
            {isNumeric ? (
              <NumericCheckIn
                goalId={goal.id}
                date={today}
                unit={goal.unit ?? ""}
                targetValue={Number(goal.targetValue)}
                currentValue={
                  todayEntry?.value !== null && todayEntry?.value !== undefined
                    ? Number(todayEntry.value)
                    : undefined
                }
              />
            ) : (
              <>
                <CheckInToggle
                  goalId={goal.id}
                  date={today}
                  isChecked={isCheckedToday}
                />
                <div>
                  <p className="text-sm font-medium">
                    {isCheckedToday ? "Checked off!" : "Not yet today"}
                  </p>
                </div>
              </>
            )}
          </div>
          <p className="text-muted-foreground mt-2 text-xs">
            {weekCount} / {goal.daysPerWeek} days this week
            {weekRemaining > 0
              ? ` — ${weekRemaining} more to go`
              : " — week complete!"}
          </p>
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle className="text-base">Weekly Progress</CardTitle>
        </CardHeader>
        <CardContent>
          <GoalProgressChart data={chartData} daysPerWeek={goal.daysPerWeek} />
        </CardContent>
      </Card>

      {goal.streak && (
        <Card>
          <CardHeader>
            <CardTitle className="text-base">Streaks</CardTitle>
          </CardHeader>
          <CardContent className="flex gap-8">
            <div>
              <p className="text-2xl font-semibold">
                {goal.streak.currentStreak}
              </p>
              <p className="text-muted-foreground text-sm">Current</p>
            </div>
            <div>
              <p className="text-2xl font-semibold">
                {goal.streak.longestStreak}
              </p>
              <p className="text-muted-foreground text-sm">Longest</p>
            </div>
          </CardContent>
        </Card>
      )}

      <Collapsible defaultOpen={false}>
        <Card>
          <CardHeader>
            <CollapsibleTrigger className="flex w-full items-center justify-between">
              <CardTitle className="text-base">History</CardTitle>
              <CaretDown
                size={16}
                className="text-muted-foreground transition-transform data-[panel-open]:rotate-180"
              />
            </CollapsibleTrigger>
          </CardHeader>
          <CollapsibleContent>
            <CardContent>
              {entries.length === 0 ? (
                <p className="text-muted-foreground text-sm">No entries yet.</p>
              ) : (
                <Table>
                  <TableHeader>
                    <TableRow>
                      <TableHead>Date</TableHead>
                      <TableHead className="text-right">
                        {isNumeric ? "Value" : "Status"}
                      </TableHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {entries.map((entry) => {
                      const completed = isNumeric
                        ? entry.value !== null &&
                          Number(entry.value) >= Number(goal.targetValue)
                        : true;
                      return (
                        <TableRow key={entry.id}>
                          <TableCell className="text-muted-foreground">
                            {entry.date}
                          </TableCell>
                          <TableCell
                            className={`text-right ${completed ? "font-medium text-green-600" : ""}`}
                          >
                            {isNumeric
                              ? `${entry.value} ${goal.unit ?? ""}`
                              : "Completed"}
                          </TableCell>
                        </TableRow>
                      );
                    })}
                  </TableBody>
                </Table>
              )}
            </CardContent>
          </CollapsibleContent>
        </Card>
      </Collapsible>
    </div>
  );
}
