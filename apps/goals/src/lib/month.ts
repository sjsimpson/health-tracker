import {
  addDays,
  endOfMonth,
  endOfWeek,
  format,
  parseISO,
  startOfMonth,
  startOfWeek,
} from "date-fns";

import type { BlockState } from "@repo/ui/components/block";

import { todayInTimeZone } from "@/lib/dates";
import type { WeekStart } from "@/lib/week";

export type MonthGoal = {
  id: string;
  type: string;
  createdOn: string;
  archivedOn: string | null;
};

export type MonthEntry = { goalId: string; date: string; completed: boolean };

export type MonthCell = { state: BlockState; today: boolean };

export function monthDays(month: string): string[] {
  const start = startOfMonth(parseISO(`${month}-01`));
  const end = endOfMonth(start);
  const days: string[] = [];
  for (let d = start; d <= end; d = addDays(d, 1)) {
    days.push(format(d, "yyyy-MM-dd"));
  }
  return days;
}

export function goalsInMonth<G extends MonthGoal>(goals: G[], month: string) {
  const days = monthDays(month);
  const first = days[0];
  const last = days.at(-1)!;
  return goals.filter(
    (g) =>
      g.createdOn <= last && (g.archivedOn === null || g.archivedOn >= first)
  );
}

export function goalChains<G extends MonthGoal>(goals: G[]) {
  const chains: G[][] = [];
  const byStart = [...goals].sort((a, b) =>
    a.createdOn.localeCompare(b.createdOn)
  );
  for (const goal of byStart) {
    const chain = chains.find((members) => {
      const last = members.at(-1)!;
      return (
        last.type.toLowerCase() === goal.type.toLowerCase() &&
        last.archivedOn !== null &&
        last.archivedOn <= goal.createdOn
      );
    });
    if (chain) chain.push(goal);
    else chains.push([goal]);
  }
  return chains.map((members) => {
    const latest = members.at(-1)!;
    return {
      goal: {
        id: latest.id,
        type: latest.type,
        createdOn: members[0].createdOn,
        archivedOn: latest.archivedOn,
      },
      members,
    };
  });
}

export function memberOn<G extends MonthGoal>(members: G[], day: string) {
  return members.findLast((m) => m.createdOn <= day) ?? members[0];
}

export function cellFor(
  goal: MonthGoal,
  day: string,
  today: string,
  entry: boolean | undefined
): MonthCell {
  const isToday = day === today;
  if (day < goal.createdOn) return { state: "none", today: false };
  if (goal.archivedOn !== null && day > goal.archivedOn) {
    return { state: "none", today: false };
  }
  if (day > today) return { state: "future", today: false };
  if (entry === true) return { state: "on", today: isToday };
  if (entry === false) return { state: "half", today: isToday };
  if (goal.archivedOn === day) return { state: "end", today: false };
  if (goal.createdOn === day && !isToday)
    return { state: "start", today: false };
  return { state: "empty", today: isToday };
}

export function monthGrid(
  goals: MonthGoal[],
  entries: MonthEntry[],
  month: string,
  today: string
) {
  const days = monthDays(month);
  const byGoal = new Map<string, Map<string, boolean>>();
  for (const e of entries) {
    if (!byGoal.has(e.goalId)) byGoal.set(e.goalId, new Map());
    byGoal.get(e.goalId)!.set(e.date, e.completed);
  }
  const chains = goalChains(goals).map((c) => ({
    ...c.goal,
    members: c.members,
  }));
  const rows = goalsInMonth(chains, month).map(({ members, ...goal }) => ({
    goal,
    cells: days.map((day) =>
      cellFor(goal, day, today, byGoal.get(memberOn(members, day).id)?.get(day))
    ),
  }));
  return { days, rows };
}

export function dayShares(grid: ReturnType<typeof monthGrid>): number[] {
  return grid.days.map((_, i) => {
    const counted = grid.rows
      .map((r) => r.cells[i].state)
      .filter((s) => s === "on" || s === "half" || s === "empty");
    if (counted.length === 0) return 0;
    return counted.filter((s) => s === "on").length / counted.length;
  });
}

export function perfectDays(
  grid: ReturnType<typeof monthGrid>,
  today: string
): number {
  const shares = dayShares(grid);
  return grid.days.filter((day, i) => day < today && shares[i] === 1).length;
}

type ArchiveDates = { archivedAt: Date | null; updatedAt: Date };

export function archiveTime(goal: ArchiveDates) {
  return goal.archivedAt ?? goal.updatedAt;
}

export function toMonthGoal(
  goal: ArchiveDates & {
    isActive: boolean;
    id: string;
    type: string;
    createdAt: Date;
  },
  timeZone: string | null | undefined
): MonthGoal {
  return {
    id: goal.id,
    type: goal.type,
    createdOn: todayInTimeZone(timeZone, goal.createdAt),
    archivedOn: goal.isActive
      ? null
      : todayInTimeZone(timeZone, archiveTime(goal)),
  };
}

export function monthFromParam(
  param: string | undefined,
  today: string
): string {
  const current = today.slice(0, 7);
  const valid =
    param !== undefined && /^(19|20)\d{2}-(0[1-9]|1[0-2])$/.test(param);
  return valid && param <= current ? param : current;
}

export function calendarWeeks(
  month: string,
  weekStartsOn: WeekStart
): string[][] {
  const first = startOfMonth(parseISO(`${month}-01`));
  const last = endOfMonth(first);
  const start = startOfWeek(first, { weekStartsOn });
  const end = endOfWeek(last, { weekStartsOn });
  const weeks: string[][] = [];
  for (let d = start; d <= end; d = addDays(d, 7)) {
    weeks.push(
      Array.from({ length: 7 }, (_, i) => format(addDays(d, i), "yyyy-MM-dd"))
    );
  }
  return weeks;
}
