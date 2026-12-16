import { format, parseISO } from "date-fns";

import { Block } from "@repo/ui/components/block";
import { cn } from "@repo/ui/lib/utils";

import { goalColor } from "@/lib/goal-colors";
import type { monthGrid } from "@/lib/month";
import type { WeekStart } from "@/lib/week";

type Grid = ReturnType<typeof monthGrid>;

function dowClass(day: string) {
  const dow = parseISO(day).getDay();
  return cn(dow === 0 && "text-sun", dow === 6 && "text-sat");
}

export function MonthTracker({
  grid,
  today,
  weekStartsOn,
  fit = false,
}: {
  grid: Grid;
  today: string;
  weekStartsOn: WeekStart;
  fit?: boolean;
}) {
  return (
    <>
      <div
        className="grid justify-center gap-[3px] md:hidden"
        style={{
          gridTemplateColumns: `38px repeat(${grid.rows.length}, 24px)`,
        }}
      >
        <span />
        {grid.rows.map(({ goal }) => (
          <span
            key={goal.id}
            title={goal.type}
            className="text-muted-foreground flex flex-col items-center gap-0.5 font-mono text-[8.5px] font-semibold uppercase"
          >
            <i
              className="size-[7px] rounded-full"
              style={{ background: goalColor(goal.type) }}
            />
            {goal.type.slice(0, 3)}
          </span>
        ))}
        {grid.days.map((day, i) => {
          const weekBreak = i > 0 && parseISO(day).getDay() === weekStartsOn;
          return [
            weekBreak && (
              <span
                key={`gap-${day}`}
                className="border-border col-span-full mt-[3px] h-1 border-t border-dashed"
              />
            ),
            <span
              key={`h-${day}`}
              className="text-ink-3 flex items-center justify-end gap-1 pr-1 font-mono text-[9px] font-semibold"
            >
              <span className={dowClass(day)}>
                {format(parseISO(day), "EEEEE")}
              </span>
              <span
                className={cn(day === today && "text-foreground font-bold")}
              >
                {format(parseISO(day), "d")}
              </span>
            </span>,
            ...grid.rows.map(({ goal, cells }) => (
              <Block
                key={`${goal.id}-${day}`}
                color={goalColor(goal.type)}
                state={cells[i].state}
                today={cells[i].today}
                className="size-6"
              />
            )),
          ];
        })}
      </div>

      <div className="hidden overflow-x-auto md:block">
        <div
          className={cn("grid items-center gap-[3px]", fit && "min-w-[520px]")}
          style={{
            gridTemplateColumns: `96px repeat(${grid.days.length}, ${fit ? "minmax(0, 24px)" : "24px"})`,
          }}
        >
          <span />
          {grid.days.map((day) => (
            <span
              key={day}
              className={cn(
                "text-ink-3 text-center font-mono text-[9.5px] font-semibold",
                dowClass(day),
                day === today &&
                  "text-foreground decoration-sun underline decoration-2"
              )}
            >
              {format(parseISO(day), "d")}
            </span>
          ))}
          {grid.rows.map(({ goal, cells }) => [
            <span
              key={goal.id}
              className={cn(
                "text-muted-foreground flex min-w-0 items-center gap-1.5 text-[11.5px]",
                goal.archivedOn && "text-ink-3 line-through"
              )}
            >
              <i
                className="size-1.5 shrink-0 rounded-full"
                style={{ background: goalColor(goal.type) }}
              />
              <span className="truncate">{goal.type}</span>
            </span>,
            ...cells.map((cell, i) => (
              <Block
                key={`${goal.id}-${grid.days[i]}`}
                color={goalColor(goal.type)}
                state={cell.state}
                today={cell.today}
                className="aspect-square size-auto w-full"
              />
            )),
          ])}
        </div>
      </div>
    </>
  );
}

export function MonthLegend() {
  return (
    <p className="text-ink-3 flex flex-wrap gap-x-2.5 gap-y-1 font-mono text-[9.5px]">
      <span>■ done</span>
      <span>▨ partial</span>
      <span>□ missed</span>
      <span>▸ started</span>
      <span>× archived</span>
    </p>
  );
}
