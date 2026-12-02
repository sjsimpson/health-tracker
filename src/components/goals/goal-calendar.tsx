"use client";

import { useState } from "react";

import { CaretLeft, CaretRight } from "@phosphor-icons/react";
import {
  addMonths,
  eachDayOfInterval,
  endOfMonth,
  format,
  getDay,
  isAfter,
  parseISO,
  startOfMonth,
  subMonths,
} from "date-fns";

import type { CalendarDayData } from "@/queries/goals";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";

const ALL_WEEKDAYS = ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"];

function getDayColor(
  day: CalendarDayData | undefined,
  date: Date,
  todayDate: Date
) {
  if (!day) return "bg-muted/30";
  if (day.allCompleted) return "bg-green-500 text-white";
  if (day.completedGoals > 0) return "bg-amber-400/60";
  if (isAfter(date, todayDate)) return "bg-muted/30";
  return "bg-muted";
}

export function GoalCalendar({
  data,
  today,
  weekStartsOn = 0,
}: {
  data: Record<string, CalendarDayData>;
  today: string;
  weekStartsOn?: 0 | 1 | 2 | 3 | 4 | 5 | 6;
}) {
  const todayDate = parseISO(today);
  const [currentDate, setCurrentDate] = useState(todayDate);
  const [selectedDay, setSelectedDay] = useState<CalendarDayData | null>(null);

  const monthStart = startOfMonth(currentDate);
  const monthEnd = endOfMonth(currentDate);
  const daysInMonth = eachDayOfInterval({ start: monthStart, end: monthEnd });

  const startOffset = (getDay(monthStart) - weekStartsOn + 7) % 7;
  const weekdays = [
    ...ALL_WEEKDAYS.slice(weekStartsOn),
    ...ALL_WEEKDAYS.slice(0, weekStartsOn),
  ];
  const monthLabel = format(currentDate, "MMMM yyyy");

  return (
    <>
      <div className="space-y-3">
        <div className="flex items-center justify-between">
          <Button
            size="icon-sm"
            variant="ghost"
            onClick={() => setCurrentDate(subMonths(currentDate, 1))}
          >
            <CaretLeft />
          </Button>
          <span className="text-sm font-medium">{monthLabel}</span>
          <Button
            size="icon-sm"
            variant="ghost"
            onClick={() => setCurrentDate(addMonths(currentDate, 1))}
          >
            <CaretRight />
          </Button>
        </div>

        <div className="grid grid-cols-7 gap-1 text-center">
          {weekdays.map((d) => (
            <div
              key={d}
              className="text-muted-foreground text-[10px] font-medium"
            >
              {d}
            </div>
          ))}
          {Array.from({ length: startOffset }).map((_, i) => (
            <div key={`empty-${i}`} />
          ))}
          {daysInMonth.map((date) => {
            const dateStr = format(date, "yyyy-MM-dd");
            const dayData = data[dateStr];
            const color = getDayColor(dayData, date, todayDate);
            const isTodayCell = dateStr === today;

            return (
              <button
                key={dateStr}
                onClick={() => dayData && setSelectedDay(dayData)}
                className={`flex aspect-square items-center justify-center rounded-sm text-[11px] transition-colors ${color} ${
                  isTodayCell ? "ring-ring ring-1" : ""
                } ${
                  dayData
                    ? "hover:ring-ring cursor-pointer hover:ring-1"
                    : "cursor-default"
                }`}
              >
                {format(date, "d")}
              </button>
            );
          })}
        </div>

        <div className="text-muted-foreground flex items-center justify-center gap-4 text-[10px]">
          <div className="flex items-center gap-1">
            <div className="size-2 rounded-sm bg-green-500" /> All goals
          </div>
          <div className="flex items-center gap-1">
            <div className="size-2 rounded-sm bg-amber-400/60" /> Partial
          </div>
          <div className="flex items-center gap-1">
            <div className="bg-muted size-2 rounded-sm" /> None
          </div>
        </div>
      </div>

      <Dialog
        open={selectedDay !== null}
        onOpenChange={(open) => !open && setSelectedDay(null)}
      >
        <DialogContent>
          <DialogHeader>
            <DialogTitle>
              {selectedDay &&
                format(
                  new Date(selectedDay.date + "T00:00:00"),
                  "EEEE, MMMM d, yyyy"
                )}
            </DialogTitle>
          </DialogHeader>
          {selectedDay && (
            <div className="space-y-2">
              <p className="text-muted-foreground text-sm">
                {selectedDay.completedGoals} of {selectedDay.totalGoals} goals
                completed
              </p>
              <div className="space-y-1">
                {selectedDay.goals.map((goal) => (
                  <div
                    key={goal.type}
                    className="flex items-center justify-between rounded-md border px-3 py-1.5 text-sm"
                  >
                    <span>{goal.type}</span>
                    <span
                      className={
                        goal.completed
                          ? "font-medium text-green-600"
                          : "text-muted-foreground"
                      }
                    >
                      {goal.completed ? "Done" : "Missed"}
                    </span>
                  </div>
                ))}
              </div>
            </div>
          )}
        </DialogContent>
      </Dialog>
    </>
  );
}
