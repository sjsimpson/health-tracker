import Link from "next/link";

import { CheckCircleIcon } from "@phosphor-icons/react/ssr";

import {
  Item,
  ItemActions,
  ItemContent,
  ItemDescription,
  ItemMedia,
  ItemTitle,
} from "@repo/ui/components/item";

import { CheckInButton, NumericCheckIn } from "./check-in-form";
import { StreakBadge } from "./streak-badge";

type GoalWithStatus = {
  id: string;
  type: string;
  targetValue: string | null;
  unit: string | null;
  daysPerWeek: number;
  isCheckedToday: boolean;
  todayEntry: { value: string | null } | null;
  weekCompletedDays: number;
  weekRemainingDays: number;
  streak: { currentStreak: number; longestStreak: number } | null;
};

export function GoalItem({
  goal,
  today,
}: {
  goal: GoalWithStatus;
  today: string;
}) {
  const weekDone = goal.weekRemainingDays === 0;
  const isNumeric = goal.targetValue !== null;

  return (
    <Item variant="outline">
      <ItemMedia>
        <CheckCircleIcon
          size={20}
          weight={goal.isCheckedToday ? "fill" : "regular"}
          className={
            goal.isCheckedToday ? "text-green-500" : "text-muted-foreground/30"
          }
        />
      </ItemMedia>
      <ItemContent>
        <ItemTitle className="text-sm">
          <Link href={`/goals/${goal.id}`}>{goal.type}</Link>
          <StreakBadge streak={goal.streak?.currentStreak ?? 0} />
        </ItemTitle>
        <ItemDescription>
          {isNumeric && goal.todayEntry?.value != null
            ? `${goal.todayEntry.value} / ${goal.targetValue} ${goal.unit} · `
            : ""}
          {weekDone
            ? "Done this week"
            : `${goal.weekCompletedDays}/${goal.daysPerWeek} days`}
        </ItemDescription>
      </ItemContent>
      <ItemActions>
        {isNumeric ? (
          <NumericCheckIn
            goalId={goal.id}
            date={today}
            unit={goal.unit ?? ""}
            targetValue={Number(goal.targetValue)}
            currentValue={
              goal.todayEntry?.value !== null &&
              goal.todayEntry?.value !== undefined
                ? Number(goal.todayEntry.value)
                : undefined
            }
          />
        ) : (
          <CheckInButton
            goalId={goal.id}
            date={today}
            isChecked={goal.isCheckedToday}
          />
        )}
      </ItemActions>
    </Item>
  );
}
