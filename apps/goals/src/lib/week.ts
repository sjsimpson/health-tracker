import { getWeek, parseISO } from "date-fns";

export type WeekStart = 0 | 1;

export function weekStartOf(
  profile: { weekStartsOn: number } | null | undefined
): WeekStart {
  return profile?.weekStartsOn === 0 ? 0 : 1;
}

const mondayFirst = ["M", "T", "W", "T", "F", "S", "S"];

export function weekdayLetters(weekStartsOn: WeekStart) {
  return weekStartsOn === 1 ? mondayFirst : ["S", ...mondayFirst.slice(0, 6)];
}

export function weekNumber(date: string, weekStartsOn: WeekStart) {
  return getWeek(parseISO(date), {
    weekStartsOn,
    firstWeekContainsDate: weekStartsOn === 1 ? 4 : 1,
  });
}
