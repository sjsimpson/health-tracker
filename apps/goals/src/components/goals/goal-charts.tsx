"use client";

import { format, parseISO } from "date-fns";
import {
  Bar,
  BarChart,
  Cell,
  ReferenceLine,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";

import { cn } from "@repo/ui/lib/utils";

import type { GoalChartData } from "@/queries/goals";

const axisTick = {
  fontSize: 10,
  fontFamily: "var(--font-mono)",
  fill: "var(--ink-3)",
};

const compact = new Intl.NumberFormat("en-US", { notation: "compact" });

export function TargetChart({
  days,
  target,
  unit,
  color,
}: {
  days: GoalChartData["days"];
  target: number;
  unit: string | null;
  color: string;
}) {
  const data = days.map((d) => ({
    date: d.date,
    value: d.value,
    met: d.completed,
  }));
  const max = Math.max(target * 1.2, ...data.map((d) => d.value ?? 0));
  if (data.every((d) => d.value === null)) {
    return (
      <p className="text-muted-foreground py-10 text-center text-sm">
        Nothing logged yet. Bars show up here once you log a value.
      </p>
    );
  }

  return (
    <ResponsiveContainer width="100%" height={180}>
      <BarChart
        data={data}
        margin={{ top: 8, right: 16, bottom: 0, left: -12 }}
      >
        <XAxis
          dataKey="date"
          tick={axisTick}
          tickLine={false}
          axisLine={{ stroke: "var(--border)" }}
          interval="preserveStartEnd"
          minTickGap={24}
          tickFormatter={(d: string) => format(parseISO(d), "M/d")}
        />
        <YAxis
          domain={[0, Math.ceil(max)]}
          ticks={[0, target, Math.ceil(max)]}
          tick={axisTick}
          tickLine={false}
          axisLine={false}
          width={48}
          tickFormatter={(v: number) =>
            v === target ? v.toLocaleString("en-US") : compact.format(v)
          }
        />
        <Tooltip
          cursor={{ fill: "var(--muted)" }}
          labelFormatter={(d) => format(parseISO(String(d)), "EEE MMM d")}
          formatter={(v) => [
            v == null
              ? "Nothing logged"
              : `${Number(v).toLocaleString("en-US")} ${unit ?? ""}`,
            "Logged",
          ]}
        />
        <ReferenceLine
          y={target}
          stroke="var(--foreground)"
          strokeDasharray="4 3"
        />
        <Bar dataKey="value" radius={[2, 2, 0, 0]}>
          {data.map((d) => (
            <Cell key={d.date} fill={color} fillOpacity={d.met ? 1 : 0.3} />
          ))}
        </Bar>
      </BarChart>
    </ResponsiveContainer>
  );
}

export function WeeklyHitsChart({
  weeks,
  daysPerWeek,
  color,
  className,
}: {
  weeks: GoalChartData["weeks"];
  daysPerWeek: number;
  color: string;
  className?: string;
}) {
  return (
    <div className={cn("h-[150px]", className)}>
      <ResponsiveContainer width="100%" height="100%">
        <BarChart
          data={weeks}
          margin={{ top: 8, right: 16, bottom: 0, left: -28 }}
        >
          <XAxis
            dataKey="weekLabel"
            tick={axisTick}
            tickLine={false}
            axisLine={{ stroke: "var(--border)" }}
            interval={1}
          />
          <YAxis
            domain={[0, 7]}
            ticks={[0, daysPerWeek, 7]}
            tick={axisTick}
            tickLine={false}
            axisLine={false}
          />
          <Tooltip
            cursor={{ fill: "var(--muted)" }}
            labelFormatter={(l) => `Week of ${l}`}
            formatter={(v) => [`${v} of ${daysPerWeek} days`, "Hit"]}
          />
          {daysPerWeek < 7 && (
            <ReferenceLine
              y={daysPerWeek}
              stroke="var(--foreground)"
              strokeDasharray="4 3"
            />
          )}
          <Bar dataKey="daysCompleted" radius={[2, 2, 0, 0]}>
            {weeks.map((w) => (
              <Cell
                key={w.weekStart}
                fill={color}
                fillOpacity={w.metGoal ? 1 : 0.3}
              />
            ))}
          </Bar>
        </BarChart>
      </ResponsiveContainer>
    </div>
  );
}
