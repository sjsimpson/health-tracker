import { format, parseISO, subDays } from "date-fns";

export function perfectDayStreak(
  allCompletedByDate: Map<string, boolean>,
  today: string
): number {
  const todayDate = parseISO(today);
  let daysAgo = allCompletedByDate.get(today) ? 0 : 1;
  let streak = 0;
  while (
    allCompletedByDate.get(format(subDays(todayDate, daysAgo), "yyyy-MM-dd"))
  ) {
    streak++;
    daysAgo++;
  }
  return streak;
}

export function dailyLine({
  done,
  total,
  perfectStreak,
  today,
}: {
  done: number;
  total: number;
  perfectStreak: number;
  today: string;
}): string {
  if (total === 0) return "Nothing here yet. The page is all yours.";
  if (done === total) {
    return perfectStreak >= 3
      ? `${perfectStreak} perfect days in a row. The page is filling up.`
      : `Every box checked. A perfect ${format(parseISO(today), "EEEE")}.`;
  }
  if (done === 0) return "Plenty of day left.";
  const left = total - done;
  return `${done} down, ${left} to go.`;
}
