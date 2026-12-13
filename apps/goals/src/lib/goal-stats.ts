import { differenceInCalendarDays, parseISO } from "date-fns";

export function targetLabel(goal: {
  targetValue: string | number | null;
  targetDirection: string | null;
  unit: string | null;
  daysPerWeek: number;
}): string {
  const frequency =
    goal.daysPerWeek >= 7 ? "daily" : `${goal.daysPerWeek}× a week`;
  if (goal.targetValue === null) return frequency;
  const amount = Number(goal.targetValue).toLocaleString("en-US");
  const sign = goal.targetDirection === "under" ? "≤" : "≥";
  return [
    `${sign} ${amount}${goal.unit ? ` ${goal.unit}` : ""}`,
    frequency,
  ].join(" · ");
}

export const HIT_RATE_WINDOW_DAYS = 28;

export function hitRate({
  completedDates,
  daysPerWeek,
  createdOn,
  today,
}: {
  completedDates: string[];
  daysPerWeek: number;
  createdOn: string;
  today: string;
}): number {
  const days = Math.min(
    HIT_RATE_WINDOW_DAYS,
    differenceInCalendarDays(parseISO(today), parseISO(createdOn)) + 1
  );
  if (days <= 0) return 0;
  const expected = (daysPerWeek * days) / 7;
  const hits = completedDates.filter(
    (d) =>
      d <= today &&
      differenceInCalendarDays(parseISO(today), parseISO(d)) < days
  ).length;
  return Math.min(1, hits / expected);
}

export function liveStreak(
  streak: { currentStreak: number; lastCompletedDate: string | null } | null,
  today: string
): number {
  if (!streak?.lastCompletedDate) return 0;
  const gap = differenceInCalendarDays(
    parseISO(today),
    parseISO(streak.lastCompletedDate)
  );
  return gap <= 1 ? streak.currentStreak : 0;
}
