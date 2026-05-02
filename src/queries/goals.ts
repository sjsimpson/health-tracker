import { and, desc, eq, gte, lte, or } from "drizzle-orm";

import { isCompleted as checkCompleted } from "@/types";

import { db } from "@/lib/db";
import { goalEntries, goals, goalStreaks } from "@/lib/db/schema";

function getWeekBounds(dateStr: string) {
  const date = new Date(dateStr + "T00:00:00");
  const day = date.getDay();
  const monday = new Date(date);
  monday.setDate(date.getDate() - ((day + 6) % 7));
  const sunday = new Date(monday);
  sunday.setDate(monday.getDate() + 6);
  return {
    start: monday.toISOString().split("T")[0],
    end: sunday.toISOString().split("T")[0],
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

export async function getWeekEntries(userId: string, date: string) {
  const { start, end } = getWeekBounds(date);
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
  date: string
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

  const weekEntries = await getWeekEntries(userId, date);
  const weekCountMap = new Map<string, number>();
  for (const entry of weekEntries) {
    weekCountMap.set(entry.goalId, (weekCountMap.get(entry.goalId) ?? 0) + 1);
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
  daysPerWeek: number,
  targetValue: number | null = null,
  weeks = 12
): Promise<GoalChartData> {
  const entries = await db.query.goalEntries.findMany({
    where: eq(goalEntries.goalId, goalId),
    orderBy: [desc(goalEntries.date)],
  });

  const entryMap = new Map(entries.map((e) => [e.date, e]));

  const today = new Date();
  const days: DayEntry[] = [];
  const weekMap = new Map<
    string,
    { count: number; start: string; label: string }
  >();

  // Build daily data going back N weeks
  const totalDays = weeks * 7;
  for (let daysAgo = totalDays - 1; daysAgo >= 0; daysAgo--) {
    const d = new Date(today);
    d.setDate(today.getDate() - daysAgo);
    const dateStr = d.toISOString().split("T")[0];
    const { start } = getWeekBounds(dateStr);
    const entry = entryMap.get(dateStr);
    const completed = entry !== undefined;

    if (!weekMap.has(start)) {
      const startDate = new Date(start + "T00:00:00");
      weekMap.set(start, {
        count: 0,
        start,
        label: `${startDate.getMonth() + 1}/${startDate.getDate()}`,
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
    const d = new Date(week.weekStart + "T00:00:00");
    const key = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}`;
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
        targetValue !== null
          ? e.value !== null &&
            checkCompleted(Number(e.value), targetValue, targetDirection)
          : true
      )
      .map((e) => e.date)
  );

  let currentStreak = 0;
  let checkDate = new Date(today);

  while (true) {
    const dateStr = checkDate.toISOString().split("T")[0];
    if (completedDates.has(dateStr)) {
      currentStreak++;
      checkDate.setDate(checkDate.getDate() - 1);
    } else {
      break;
    }
  }

  let longestStreak = 0;
  let streak = 0;
  const sortedDates = [...completedDates].sort();
  for (let i = 0; i < sortedDates.length; i++) {
    if (i === 0) {
      streak = 1;
    } else {
      const prev = new Date(sortedDates[i - 1]);
      const curr = new Date(sortedDates[i]);
      const diffDays =
        (curr.getTime() - prev.getTime()) / (1000 * 60 * 60 * 24);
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
  endDate: string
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
  const start = new Date(startDate + "T00:00:00");
  const end = new Date(endDate + "T00:00:00");

  for (let d = new Date(start); d <= end; d.setDate(d.getDate() + 1)) {
    const dateStr = d.toISOString().split("T")[0];
    const dayEntries = entryMap.get(dateStr) ?? new Map();

    // Goals that existed on this date
    const applicableGoals = userGoals.filter((g) => {
      const createdDate = g.createdAt.toISOString().split("T")[0];
      return createdDate <= dateStr;
    });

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
