import { isCompleted as checkCompleted, entryCompleted } from "@/types";
import {
  addDays,
  differenceInCalendarDays,
  endOfWeek,
  format,
  parseISO,
  startOfWeek,
  subDays,
} from "date-fns";
import { and, desc, eq, gte, inArray, lte, or, sql } from "drizzle-orm";

import { db } from "@repo/db";
import { goalEntries, goals, goalStreaks } from "@repo/db/schema";

import { todayInTimeZone } from "@/lib/dates";
import { archiveTime, goalChains, memberOn, toMonthGoal } from "@/lib/month";
import type { WeekStart } from "@/lib/week";

export function getWeekBounds(dateStr: string, weekStartsOn: WeekStart) {
  const date = parseISO(dateStr);
  return {
    start: format(startOfWeek(date, { weekStartsOn }), "yyyy-MM-dd"),
    end: format(endOfWeek(date, { weekStartsOn }), "yyyy-MM-dd"),
  };
}

export async function getUserGoals(userId: string) {
  return db.query.goals.findMany({
    where: and(eq(goals.userId, userId), eq(goals.isActive, true)),
    with: {
      streak: true,
    },
    orderBy: [desc(goals.createdAt)],
  });
}

export async function getGoalById(goalId: string, userId: string) {
  return db.query.goals.findFirst({
    where: and(eq(goals.id, goalId), eq(goals.userId, userId)),
    with: {
      streak: true,
    },
  });
}

export async function getGoalEntries(goalId: string, limit = 30) {
  return db.query.goalEntries.findMany({
    where: eq(goalEntries.goalId, goalId),
    orderBy: [desc(goalEntries.date)],
    limit,
  });
}

export async function getTodayEntries(userId: string, date: string) {
  return db.query.goalEntries.findMany({
    where: and(eq(goalEntries.userId, userId), eq(goalEntries.date, date)),
  });
}

export async function getWeekEntries(
  userId: string,
  date: string,
  weekStartsOn: WeekStart
) {
  const { start, end } = getWeekBounds(date, weekStartsOn);
  return db.query.goalEntries.findMany({
    where: and(
      eq(goalEntries.userId, userId),
      gte(goalEntries.date, start),
      lte(goalEntries.date, end)
    ),
  });
}

export async function getUserGoalsWithTodayStatus(
  userId: string,
  date: string,
  weekStartsOn: WeekStart
) {
  const userGoals = await db.query.goals.findMany({
    where: and(eq(goals.userId, userId), eq(goals.isActive, true)),
    with: {
      streak: true,
    },
    orderBy: [desc(goals.createdAt)],
  });

  const todayEntries = await getTodayEntries(userId, date);
  const todayEntryMap = new Map(todayEntries.map((e) => [e.goalId, e]));

  const weekEntries = await getWeekEntries(userId, date, weekStartsOn);
  const weekCountMap = new Map<string, number>();
  const weekEntryMap = new Map<
    string,
    { date: string; completed: boolean }[]
  >();
  for (const entry of weekEntries) {
    weekCountMap.set(entry.goalId, (weekCountMap.get(entry.goalId) ?? 0) + 1);
    weekEntryMap.set(entry.goalId, [
      ...(weekEntryMap.get(entry.goalId) ?? []),
      { date: entry.date, completed: entry.completed },
    ]);
  }

  return userGoals.map((goal) => {
    const todayEntry = todayEntryMap.get(goal.id);
    const isNumeric = goal.targetValue !== null;
    const isCheckedToday = isNumeric
      ? todayEntry !== undefined &&
        todayEntry.value !== null &&
        checkCompleted(
          Number(todayEntry.value),
          Number(goal.targetValue),
          goal.targetDirection
        )
      : todayEntry !== undefined;

    return {
      ...goal,
      todayEntry: todayEntry ?? null,
      isCheckedToday,
      weekEntries: weekEntryMap.get(goal.id) ?? [],
      weekCompletedDays: weekCountMap.get(goal.id) ?? 0,
      weekRemainingDays: Math.max(
        0,
        goal.daysPerWeek - (weekCountMap.get(goal.id) ?? 0)
      ),
    };
  });
}

export type DayEntry = {
  date: string;
  completed: boolean;
  value: number | null;
  targetValue: number | null;
  weekStart: string;
  weekMetGoal: boolean;
};

export type WeekSummary = {
  weekLabel: string;
  weekStart: string;
  daysCompleted: number;
  daysTarget: number;
  metGoal: boolean;
};

export type MonthSummary = {
  monthLabel: string;
  weeksCompleted: number;
  totalWeeks: number;
  metGoal: boolean;
};

export type GoalChartData = {
  days: DayEntry[];
  weeks: WeekSummary[];
  months: MonthSummary[];
};

export async function getGoalChartData(
  goalId: string,
  today: string,
  daysPerWeek: number,
  weekStartsOn: WeekStart,
  targetValue: number | null = null,
  weeks = 12
): Promise<GoalChartData> {
  const entries = await db.query.goalEntries.findMany({
    where: eq(goalEntries.goalId, goalId),
    orderBy: [desc(goalEntries.date)],
  });

  const entryMap = new Map(entries.map((e) => [e.date, e]));

  const todayDate = parseISO(today);
  const days: DayEntry[] = [];
  const weekMap = new Map<
    string,
    { count: number; start: string; label: string }
  >();

  const firstWeekStart = getWeekBounds(
    format(subDays(todayDate, (weeks - 1) * 7), "yyyy-MM-dd"),
    weekStartsOn
  ).start;
  const totalDays =
    differenceInCalendarDays(todayDate, parseISO(firstWeekStart)) + 1;
  for (let daysAgo = totalDays - 1; daysAgo >= 0; daysAgo--) {
    const dateStr = format(subDays(todayDate, daysAgo), "yyyy-MM-dd");
    const { start } = getWeekBounds(dateStr, weekStartsOn);
    const entry = entryMap.get(dateStr);
    const completed = entry?.completed === true;

    if (!weekMap.has(start)) {
      weekMap.set(start, {
        count: 0,
        start,
        label: format(parseISO(start), "M/d"),
      });
    }
    if (completed) {
      weekMap.get(start)!.count++;
    }

    days.push({
      date: dateStr,
      completed,
      value:
        entry?.value !== null && entry?.value !== undefined
          ? Number(entry.value)
          : null,
      targetValue,
      weekStart: start,
      weekMetGoal: false,
    });
  }

  // Build week summaries + backfill weekMetGoal on days
  const weekSummaries: WeekSummary[] = [];
  for (const [start, data] of weekMap) {
    const metGoal = data.count >= daysPerWeek;
    weekSummaries.push({
      weekLabel: data.label,
      weekStart: start,
      daysCompleted: data.count,
      daysTarget: daysPerWeek,
      metGoal,
    });
    // Backfill days with week result
    for (const day of days) {
      if (day.weekStart === start) day.weekMetGoal = metGoal;
    }
  }

  // Build month summaries
  const monthMap = new Map<string, { completed: number; total: number }>();
  for (const week of weekSummaries) {
    const key = format(parseISO(week.weekStart), "yyyy-MM");
    if (!monthMap.has(key)) monthMap.set(key, { completed: 0, total: 0 });
    const m = monthMap.get(key)!;
    m.total++;
    if (week.metGoal) m.completed++;
  }

  const months: MonthSummary[] = [...monthMap.entries()].map(([key, data]) => {
    const [year, month] = key.split("-");
    return {
      monthLabel: `${month}/${year.slice(2)}`,
      weeksCompleted: data.completed,
      totalWeeks: data.total,
      metGoal: data.completed >= data.total * 0.5,
    };
  });

  return { days, weeks: weekSummaries, months };
}

export async function calculateCurrentStreak(
  goalId: string,
  targetValue: number | null,
  targetDirection: string | null,
  today: string
): Promise<{ currentStreak: number; longestStreak: number }> {
  const entries = await db.query.goalEntries.findMany({
    where: eq(goalEntries.goalId, goalId),
    orderBy: [desc(goalEntries.date)],
  });

  const completedDates = new Set(
    entries
      .filter((e) =>
        entryCompleted(
          e.value === null ? null : Number(e.value),
          targetValue,
          targetDirection
        )
      )
      .map((e) => e.date)
  );

  let currentStreak = 0;
  const todayDate = parseISO(today);
  while (
    completedDates.has(format(subDays(todayDate, currentStreak), "yyyy-MM-dd"))
  ) {
    currentStreak++;
  }

  let longestStreak = 0;
  let streak = 0;
  const sortedDates = [...completedDates].sort();
  for (let i = 0; i < sortedDates.length; i++) {
    if (i === 0) {
      streak = 1;
    } else {
      const diffDays = differenceInCalendarDays(
        parseISO(sortedDates[i]),
        parseISO(sortedDates[i - 1])
      );
      streak = diffDays === 1 ? streak + 1 : 1;
    }
    longestStreak = Math.max(longestStreak, streak);
  }

  return { currentStreak, longestStreak };
}

export type CalendarDayData = {
  date: string;
  totalGoals: number;
  completedGoals: number;
  allCompleted: boolean;
  goals: { type: string; completed: boolean }[];
};

export async function getCalendarData(
  userId: string,
  startDate: string,
  endDate: string,
  timeZone: string | null | undefined
): Promise<Map<string, CalendarDayData>> {
  // Get all goals (active or not) for this user
  const userGoals = await db.query.goals.findMany({
    where: eq(goals.userId, userId),
  });

  // Get all entries in date range
  const entries = await db.query.goalEntries.findMany({
    where: and(
      eq(goalEntries.userId, userId),
      gte(goalEntries.date, startDate),
      lte(goalEntries.date, endDate)
    ),
  });

  // Build entry lookup: date → goalId → entry
  const entryMap = new Map<string, Map<string, { completed: boolean }>>();
  for (const entry of entries) {
    if (!entryMap.has(entry.date)) entryMap.set(entry.date, new Map());
    entryMap.get(entry.date)!.set(entry.goalId, {
      completed: entry.completed,
    });
  }

  // Build calendar data for each day
  const result = new Map<string, CalendarDayData>();
  const goalCreatedDates = new Map(
    userGoals.map((g) => [g.id, todayInTimeZone(timeZone, g.createdAt)])
  );
  const goalArchivedDates = new Map(
    userGoals
      .filter((g) => !g.isActive)
      .map((g) => [g.id, todayInTimeZone(timeZone, archiveTime(g))])
  );

  for (
    let dateStr = startDate;
    dateStr <= endDate;
    dateStr = format(addDays(parseISO(dateStr), 1), "yyyy-MM-dd")
  ) {
    const dayEntries = entryMap.get(dateStr) ?? new Map();

    // Goals that existed on this date
    const applicableGoals = userGoals.filter(
      (g) =>
        goalCreatedDates.get(g.id)! <= dateStr &&
        (goalArchivedDates.get(g.id) ?? dateStr) >= dateStr
    );

    if (applicableGoals.length === 0) continue;

    const goalStatuses = applicableGoals.map((g) => ({
      type: g.type,
      completed: dayEntries.get(g.id)?.completed ?? false,
    }));

    const completedGoals = goalStatuses.filter((g) => g.completed).length;

    result.set(dateStr, {
      date: dateStr,
      totalGoals: applicableGoals.length,
      completedGoals,
      allCompleted: completedGoals === applicableGoals.length,
      goals: goalStatuses,
    });
  }

  return result;
}

export async function getGoalsWithEntries(
  userId: string,
  from: string,
  to: string
) {
  const [allGoals, entries] = await Promise.all([
    db.query.goals.findMany({
      where: eq(goals.userId, userId),
      with: { streak: true },
      orderBy: [desc(goals.createdAt)],
    }),
    db.query.goalEntries.findMany({
      where: and(
        eq(goalEntries.userId, userId),
        gte(goalEntries.date, from),
        lte(goalEntries.date, to)
      ),
    }),
  ]);
  return { goals: allGoals, entries };
}

export async function getGoalHistory(
  userId: string,
  goal: { id: string; type: string },
  timeZone: string | null | undefined
) {
  const sameType = await db.query.goals.findMany({
    where: and(
      eq(goals.userId, userId),
      eq(sql`lower(${goals.type})`, goal.type.toLowerCase())
    ),
  });
  const chain = goalChains(sameType.map((g) => toMonthGoal(g, timeZone))).find(
    (c) => c.members.some((m) => m.id === goal.id)
  )!;
  const entries = await db.query.goalEntries.findMany({
    where: inArray(
      goalEntries.goalId,
      chain.members.map((m) => m.id)
    ),
  });
  const byDate: Record<string, boolean> = {};
  for (const e of entries) {
    if (memberOn(chain.members, e.date).id === e.goalId) {
      byDate[e.date] = e.completed;
    }
  }
  return { monthGoal: chain.goal, byDate };
}

export async function getAllGoalEntries(goalId: string) {
  return db.query.goalEntries.findMany({
    where: eq(goalEntries.goalId, goalId),
    orderBy: [desc(goalEntries.date)],
  });
}
