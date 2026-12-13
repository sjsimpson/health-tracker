"use client";

import { useState } from "react";

import { addMonths, format, parseISO } from "date-fns";

import { Block } from "@repo/ui/components/block";
import { cn } from "@repo/ui/lib/utils";

import { calendarWeeks, cellFor, type MonthGoal } from "@/lib/month";
import { weekdayLetters, type WeekStart } from "@/lib/week";

export function GoalMonthCalendar({
  goal,
  entries,
  today,
  color,
  weekStartsOn,
}: {
  goal: MonthGoal;
  entries: Record<string, boolean>;
  today: string;
  color: string;
  weekStartsOn: WeekStart;
}) {
  const current = today.slice(0, 7);
  const first = goal.createdOn.slice(0, 7);
  const [month, setMonth] = useState(goal.archivedOn?.slice(0, 7) ?? current);

  function shift(by: number) {
    setMonth(format(addMonths(parseISO(`${month}-01`), by), "yyyy-MM"));
  }

  return (
    <div className="flex flex-col gap-2">
      <div className="flex items-center justify-center gap-2">
        <button
          type="button"
          aria-label="Previous month"
          disabled={month <= first}
          onClick={() => shift(-1)}
          className="touch-target border-rule bg-card ease-snap relative grid size-7 place-items-center rounded-md border-[1.5px] text-sm font-bold transition-transform active:scale-[0.88] disabled:opacity-30"
        >
          ‹
        </button>
        <span
          className="title-wide min-w-24 text-center text-[22px]"
          aria-live="polite"
        >
          {format(parseISO(`${month}-01`), "MMM")}
        </span>
        <button
          type="button"
          aria-label="Next month"
          disabled={month >= current}
          onClick={() => shift(1)}
          className="touch-target border-rule bg-card ease-snap relative grid size-7 place-items-center rounded-md border-[1.5px] text-sm font-bold transition-transform active:scale-[0.88] disabled:opacity-30"
        >
          ›
        </button>
      </div>
      <div className="grid grid-cols-7 gap-[3px]">
        {weekdayLetters(weekStartsOn).map((d, i) => (
          <span
            key={i}
            className={cn(
              "text-ink-3 text-center font-mono text-[9px] font-semibold",
              (i + weekStartsOn) % 7 === 6 && "text-sat",
              (i + weekStartsOn) % 7 === 0 && "text-sun"
            )}
          >
            {d}
          </span>
        ))}
        {calendarWeeks(month, weekStartsOn)
          .flat()
          .map((day) => {
            const inMonth = day.startsWith(month);
            const cell = cellFor(goal, day, today, entries[day]);
            const marker = cell.state === "start" || cell.state === "end";
            return (
              <Block
                key={day}
                color={color}
                state={cell.state}
                today={cell.today}
                className={cn(
                  "text-ink-3 aspect-square size-auto place-items-start justify-items-end px-[3px] py-[2px] font-mono text-[8.5px]",
                  !inMonth && "opacity-35",
                  cell.state === "on" && "text-white/85"
                )}
              >
                {marker ? null : format(parseISO(day), "d")}
              </Block>
            );
          })}
      </div>
    </div>
  );
}
