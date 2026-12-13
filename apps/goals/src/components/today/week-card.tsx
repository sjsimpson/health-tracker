import { addDays, format, getWeek, parseISO } from "date-fns";

import { Block } from "@repo/ui/components/block";
import { Card } from "@repo/ui/components/card";
import { cn } from "@repo/ui/lib/utils";

import { goalColor } from "@/lib/goal-colors";

type WeekGoal = {
  id: string;
  type: string;
  weekEntries: { date: string; completed: boolean }[];
};

export function WeekCard({
  goals,
  weekStart,
  today,
}: {
  goals: WeekGoal[];
  weekStart: string;
  today: string;
}) {
  const weekStartsOn = parseISO(weekStart).getDay() === 0 ? 0 : 1;
  const weekNumber = getWeek(parseISO(today), {
    weekStartsOn,
    firstWeekContainsDate: weekStartsOn === 1 ? 4 : 1,
  });
  const days = Array.from({ length: 7 }, (_, i) =>
    format(addDays(parseISO(weekStart), i), "yyyy-MM-dd")
  );

  return (
    <Card className="gap-1.5 px-3 py-2.5">
      <div className="label-mono text-ink-3 flex justify-between text-[9.5px]">
        <span>This week</span>
        <span>Wk {weekNumber}</span>
      </div>
      <div className="grid grid-cols-[minmax(0,1fr)_repeat(7,22px)] items-center gap-[3px]">
        <span />
        {days.map((day) => {
          const dow = parseISO(day).getDay();
          return (
            <span
              key={day}
              className={cn(
                "text-ink-3 text-center font-mono text-[9px] font-semibold",
                dow === 0 && "text-sun",
                dow === 6 && "text-sat",
                day === today && "text-foreground"
              )}
            >
              {format(parseISO(day), "EEEEE")}
            </span>
          );
        })}
        {goals.map((goal) => {
          const color = goalColor(goal.type);
          const byDate = new Map(
            goal.weekEntries.map((e) => [e.date, e.completed])
          );
          return [
            <span
              key={goal.id}
              className="text-muted-foreground flex min-w-0 items-center gap-1.5 text-[11.5px]"
            >
              <i
                className="size-1.5 shrink-0 rounded-full"
                style={{ background: color }}
              />
              <span className="truncate">{goal.type}</span>
            </span>,
            ...days.map((day) => {
              const entry = byDate.get(day);
              return (
                <Block
                  key={`${goal.id}-${day}`}
                  color={color}
                  className="size-5 justify-self-center"
                  today={day === today}
                  state={
                    day > today
                      ? "future"
                      : entry === true
                        ? "on"
                        : entry === false
                          ? "half"
                          : "empty"
                  }
                />
              );
            }),
          ];
        })}
      </div>
    </Card>
  );
}
