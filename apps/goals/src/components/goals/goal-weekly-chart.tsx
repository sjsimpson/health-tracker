"use client";

import { useState } from "react";

import {
  Bar,
  BarChart,
  CartesianGrid,
  Cell,
  ReferenceLine,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";

import type { GoalChartData } from "@/queries/goals";

type View = "daily" | "weekly" | "monthly";

export function GoalProgressChart({
  data,
  daysPerWeek,
}: {
  data: GoalChartData;
  daysPerWeek: number;
}) {
  const [view, setView] = useState<View>("daily");

  if (data.days.length === 0) {
    return (
      <p className="text-muted-foreground py-8 text-center text-sm">
        No data yet.
      </p>
    );
  }

  return (
    <div className="space-y-3">
      <div className="flex gap-1">
        {(["daily", "weekly", "monthly"] as const).map((v) => (
          <button
            key={v}
            onClick={() => setView(v)}
            className={`rounded-md px-2.5 py-1 text-xs font-medium transition-colors ${
              view === v
                ? "bg-primary text-primary-foreground"
                : "text-muted-foreground hover:bg-muted"
            }`}
          >
            {v.charAt(0).toUpperCase() + v.slice(1)}
          </button>
        ))}
      </div>

      {view === "daily" && (
        <DailyChart days={data.days} daysPerWeek={daysPerWeek} />
      )}
      {view === "weekly" && (
        <WeeklyChart weeks={data.weeks} daysPerWeek={daysPerWeek} />
      )}
      {view === "monthly" && <MonthlyChart months={data.months} />}
    </div>
  );
}

function DailyChart({
  days,
  daysPerWeek,
}: {
  days: GoalChartData["days"];
  daysPerWeek: number;
}) {
  const isNumeric = days.some((d) => d.targetValue !== null);

  const chartData = days.map((d) => {
    if (isNumeric && d.targetValue) {
      const pct =
        d.value !== null ? (d.value / d.targetValue) * 100 : 0;
      return {
        date: d.date,
        value: Math.round(pct),
        rawValue: d.value,
        target: d.targetValue,
        weekMetGoal: d.weekMetGoal,
        completed: d.completed,
        met: d.value !== null && d.value >= d.targetValue,
      };
    }
    return {
      date: d.date,
      value: d.completed ? 1 : 0,
      rawValue: null as number | null,
      target: null as number | null,
      weekMetGoal: d.weekMetGoal,
      completed: d.completed,
      met: d.completed,
    };
  });

  return (
    <ResponsiveContainer width="100%" height={200}>
      <BarChart data={chartData}>
        <CartesianGrid strokeDasharray="3 3" className="stroke-muted" />
        <XAxis
          dataKey="date"
          tick={{ fontSize: 10 }}
          interval={6}
          tickFormatter={(val) => {
            const d = new Date(val + "T00:00:00");
            return `${d.getMonth() + 1}/${d.getDate()}`;
          }}
        />
        {isNumeric ? (
          <YAxis
            domain={[0, 120]}
            tick={{ fontSize: 10 }}
            tickFormatter={(val) => `${val}%`}
          />
        ) : (
          <YAxis domain={[0, 1]} ticks={[0, 1]} tick={{ fontSize: 10 }} />
        )}
        <Tooltip
          labelFormatter={(val) => val}
          formatter={(val, _name, props) => {
            const entry = props.payload;
            if (isNumeric && entry.target) {
              return [
                `${entry.rawValue ?? 0} / ${entry.target} (${val}%)`,
                "Progress",
              ];
            }
            return [Number(val) === 1 ? "Done" : "Missed", "Status"];
          }}
        />
        {isNumeric && (
          <ReferenceLine
            y={100}
            stroke="hsl(var(--primary))"
            strokeDasharray="4 4"
            label={{ value: "Goal", position: "right", fontSize: 10 }}
          />
        )}
        <Bar dataKey="value" radius={[1, 1, 0, 0]}>
          {chartData.map((entry, i) => (
            <Cell
              key={i}
              fill={
                entry.met
                  ? entry.weekMetGoal
                    ? "hsl(142 71% 45%)"
                    : "hsl(142 71% 45% / 0.6)"
                  : entry.completed
                    ? "hsl(var(--primary) / 0.5)"
                    : "hsl(var(--muted))"
              }
            />
          ))}
        </Bar>
      </BarChart>
    </ResponsiveContainer>
  );
}

function WeeklyChart({
  weeks,
  daysPerWeek,
}: {
  weeks: GoalChartData["weeks"];
  daysPerWeek: number;
}) {
  return (
    <ResponsiveContainer width="100%" height={200}>
      <BarChart data={weeks}>
        <CartesianGrid strokeDasharray="3 3" className="stroke-muted" />
        <XAxis dataKey="weekLabel" tick={{ fontSize: 11 }} />
        <YAxis
          domain={[0, 7]}
          ticks={[0, 1, 2, 3, 4, 5, 6, 7]}
          tick={{ fontSize: 11 }}
        />
        <Tooltip
          labelFormatter={(val) => `Week of ${val}`}
          formatter={(val) => [
            `${val} day${val !== 1 ? "s" : ""}`,
            "Completed",
          ]}
        />
        <ReferenceLine
          y={daysPerWeek}
          stroke="hsl(var(--primary))"
          strokeDasharray="4 4"
          label={{ value: "Goal", position: "right", fontSize: 11 }}
        />
        <Bar dataKey="daysCompleted" radius={[2, 2, 0, 0]}>
          {weeks.map((entry, i) => (
            <Cell
              key={i}
              fill={
                entry.metGoal
                  ? "hsl(142 71% 45%)"
                  : "hsl(var(--muted-foreground))"
              }
              opacity={entry.metGoal ? 1 : 0.5}
            />
          ))}
        </Bar>
      </BarChart>
    </ResponsiveContainer>
  );
}

function MonthlyChart({ months }: { months: GoalChartData["months"] }) {
  return (
    <ResponsiveContainer width="100%" height={200}>
      <BarChart data={months}>
        <CartesianGrid strokeDasharray="3 3" className="stroke-muted" />
        <XAxis dataKey="monthLabel" tick={{ fontSize: 11 }} />
        <YAxis tick={{ fontSize: 11 }} />
        <Tooltip
          labelFormatter={(val) => val}
          formatter={(val, name) => [
            `${val} week${val !== 1 ? "s" : ""}`,
            name === "weeksCompleted" ? "Met goal" : "Total",
          ]}
        />
        <Bar
          dataKey="totalWeeks"
          fill="hsl(var(--muted))"
          radius={[2, 2, 0, 0]}
        />
        <Bar dataKey="weeksCompleted" radius={[2, 2, 0, 0]}>
          {months.map((entry, i) => (
            <Cell
              key={i}
              fill={
                entry.metGoal
                  ? "hsl(142 71% 45%)"
                  : "hsl(var(--muted-foreground))"
              }
              opacity={entry.metGoal ? 1 : 0.5}
            />
          ))}
        </Bar>
      </BarChart>
    </ResponsiveContainer>
  );
}
