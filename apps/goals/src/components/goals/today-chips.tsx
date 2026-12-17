import Link from "next/link";

import { formatDateLine } from "@/lib/dates";
import { goalColor } from "@/lib/goal-colors";
import { weekStartOf } from "@/lib/week";
import { getUserGoalsWithTodayStatus } from "@/queries/goals";
import { getProfile, getUserToday } from "@/queries/profile";
import { chipClass } from "@/components/goals/chip-class";
import { DayRollover } from "@/components/goals/day-rollover";
import { ToggleChip } from "@/components/goals/today-chip";

export async function TodayChips({ userId }: { userId: string }) {
  const [today, profile] = await Promise.all([
    getUserToday(userId),
    getProfile(userId),
  ]);
  const weekStartsOn = weekStartOf(profile);
  const goals = await getUserGoalsWithTodayStatus(userId, today, weekStartsOn);
  if (goals.length === 0) return null;

  return (
    <nav
      aria-label="Today's goals"
      className="hidden flex-wrap items-center gap-2 xl:flex"
    >
      <DayRollover timeZone={profile?.timezone ?? "UTC"} />
      <span className="label-mono text-ink-3 mr-2">
        {formatDateLine(today, weekStartsOn)}
      </span>
      {goals.map((goal) => {
        const color = goalColor(goal.type);
        if (goal.targetValue === null) {
          return (
            <ToggleChip
              key={goal.id}
              goalId={goal.id}
              date={today}
              name={goal.type}
              color={color}
              isChecked={goal.isCheckedToday}
            />
          );
        }
        const value = goal.todayEntry?.value;
        return (
          <Link
            key={goal.id}
            href={`/goals/${goal.id}`}
            className={chipClass(goal.isCheckedToday)}
          >
            <i
              className="size-2 rounded-full"
              style={{
                background: goal.isCheckedToday ? "var(--done)" : color,
              }}
            />
            {goal.type}
            <span className="font-mono text-xs opacity-80">
              {value != null ? Number(value).toLocaleString("en-US") : "–"}
            </span>
          </Link>
        );
      })}
    </nav>
  );
}
