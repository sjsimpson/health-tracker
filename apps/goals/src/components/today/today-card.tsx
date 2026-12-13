"use client";

import {
  useCallback,
  useEffect,
  useOptimistic,
  useRef,
  useState,
  useTransition,
} from "react";
import Link from "next/link";

import { isCompleted } from "@/types";
import { Check } from "@phosphor-icons/react";
import { toast } from "sonner";

import { Card } from "@repo/ui/components/card";
import { Input } from "@repo/ui/components/input";
import { cn } from "@repo/ui/lib/utils";

import { goalColor } from "@/lib/goal-colors";
import { isStreakMilestone } from "@/lib/milestones";
import { checkIn, undoCheckIn } from "@/actions/goals";

import { MilestoneStamp, type Stamp } from "./milestone-stamp";

export type TodayGoal = {
  id: string;
  type: string;
  targetValue: string | null;
  targetDirection: string | null;
  unit: string | null;
  daysPerWeek: number;
  todayValue: number | null;
  isCheckedToday: boolean;
  weekCompletedDays: number;
};

type Status = { done: boolean; value: number | null };

async function settle<T>(call: Promise<T>): Promise<T | undefined> {
  try {
    return await call;
  } catch {
    return undefined;
  }
}

function formatNumber(n: number) {
  return n.toLocaleString("en-US");
}

export function TodayCard({
  goals,
  today,
  perfectStreak,
}: {
  goals: TodayGoal[];
  today: string;
  perfectStreak: number;
}) {
  const [, startTransition] = useTransition();
  const [status, setStatus] = useOptimistic(
    Object.fromEntries(
      goals.map((g) => [g.id, { done: g.isCheckedToday, value: g.todayValue }])
    ) as Record<string, Status>,
    (state, update: { id: string } & Status) => ({
      ...state,
      [update.id]: { done: update.done, value: update.value },
    })
  );
  const [adding, setAdding] = useState<string | null>(null);
  const [stamp, setStamp] = useState<Stamp | null>(null);
  const clearStamp = useCallback(() => setStamp(null), []);

  function celebrate(
    goal: TodayGoal,
    result: Awaited<ReturnType<typeof checkIn>>
  ) {
    const data = result?.data;
    if (!data?.completed || !isStreakMilestone(data.currentStreak)) return;
    setStamp({
      goalId: goal.id,
      days: data.currentStreak,
      goal: goal.type,
      color: goalColor(goal.type),
    });
  }

  function dropStamp(goal: TodayGoal) {
    setStamp((s) => (s?.goalId === goal.id ? null : s));
  }

  const done = goals.filter((g) => status[g.id]?.done).length;
  const total = goals.length;
  const sorted = [...goals].sort(
    (a, b) => Number(a.isCheckedToday) - Number(b.isCheckedToday)
  );

  const latest = useRef(status);
  useEffect(() => {
    latest.current = status;
  }, [status]);

  function announce(message: string, undo: () => void) {
    return toast(message, { action: { label: "Undo", onClick: undo } });
  }

  function failed(goal: TodayGoal, toastId?: string | number) {
    if (toastId !== undefined) toast.dismiss(toastId);
    toast(`Couldn't save ${goal.type}. Try again in a moment.`);
  }

  function setChecked(
    goal: TodayGoal,
    checked: boolean,
    toastId?: string | number
  ) {
    startTransition(async () => {
      setStatus({ id: goal.id, done: checked, value: null });
      const result = await settle(
        checkIn({ goalId: goal.id, date: today, checked })
      );
      if (result?.data) celebrate(goal, result);
      else failed(goal, toastId);
    });
  }

  function toggle(goal: TodayGoal) {
    const next = !status[goal.id].done;
    const toastId = announce(
      !next
        ? `${goal.type} unchecked.`
        : done + 1 === total
          ? "Perfect day. Every box checked."
          : `${goal.type} checked.`,
      () => {
        dropStamp(goal);
        setChecked(goal, !next);
      }
    );
    setChecked(goal, next, toastId);
  }

  function saveValue(
    goal: TodayGoal,
    value: number,
    toastId?: string | number
  ) {
    startTransition(async () => {
      setStatus({
        id: goal.id,
        done: isCompleted(
          value,
          Number(goal.targetValue),
          goal.targetDirection
        ),
        value,
      });
      const result = await settle(
        checkIn({ goalId: goal.id, date: today, value })
      );
      if (result?.data) celebrate(goal, result);
      else failed(goal, toastId);
    });
  }

  function clearValue(goal: TodayGoal, toastId?: string | number) {
    startTransition(async () => {
      setStatus({ id: goal.id, done: false, value: null });
      const result = await settle(
        undoCheckIn({ goalId: goal.id, date: today })
      );
      if (!result?.data) failed(goal, toastId);
    });
  }

  function restoreValue(
    goal: TodayGoal,
    expected: number | null,
    value: number | null
  ) {
    if (latest.current[goal.id]?.value !== expected) return;
    dropStamp(goal);
    if (value === null) clearValue(goal);
    else saveValue(goal, value);
  }

  function logValue(goal: TodayGoal, value: number) {
    setAdding(null);
    const previous = status[goal.id].value;
    const nowDone = isCompleted(
      value,
      Number(goal.targetValue),
      goal.targetDirection
    );
    const toastId = announce(
      !nowDone
        ? `${goal.type} logged.`
        : !status[goal.id].done && done + 1 === total
          ? "Perfect day. Every box checked."
          : `${goal.type} done.`,
      () => restoreValue(goal, value, previous)
    );
    saveValue(goal, value, toastId);
  }

  function clear(goal: TodayGoal) {
    const previous = status[goal.id].value;
    const toastId =
      previous !== null
        ? announce(`${goal.type} cleared.`, () =>
            restoreValue(goal, null, previous)
          )
        : undefined;
    clearValue(goal, toastId);
  }

  const ringOffset = total ? 100.5 * (1 - done / total) : 100.5;

  return (
    <Card className="gap-0 px-3 py-2.5">
      <MilestoneStamp stamp={stamp} onDone={clearStamp} />
      <div className="border-rule flex items-center gap-3 border-b-[1.5px] pb-2.5">
        <b className="title-wide text-[38px] tracking-[-0.03em]">
          {done}
          <small className="text-ink-3 text-base">/{total}</small>
        </b>
        <p className="text-muted-foreground text-xs leading-snug">
          done today
          {perfectStreak > 0 && (
            <>
              <br />
              <strong className="text-sun">{perfectStreak}-day</strong> perfect
              streak
            </>
          )}
        </p>
        <svg
          viewBox="0 0 40 40"
          className="ml-auto size-10"
          role="img"
          aria-label={`${done} of ${total} done today`}
        >
          <circle
            cx="20"
            cy="20"
            r="16"
            fill="none"
            stroke="var(--border)"
            strokeWidth="5"
          />
          <circle
            cx="20"
            cy="20"
            r="16"
            fill="none"
            stroke="var(--sun)"
            strokeWidth="5"
            strokeDasharray="100.5"
            strokeDashoffset={ringOffset}
            transform="rotate(-90 20 20)"
            className="ease-spring transition-[stroke-dashoffset] duration-600 motion-reduce:transition-none"
          />
        </svg>
      </div>
      <ul>
        {sorted.map((goal) => {
          const s = status[goal.id];
          const isNumeric = goal.targetValue !== null;
          const color = goalColor(goal.type);
          const partial = isNumeric && !s.done && s.value !== null;
          const target = Number(goal.targetValue);
          return (
            <li
              key={goal.id}
              style={{ "--c": color } as React.CSSProperties}
              className="border-border border-b last:border-b-0"
            >
              <div className="grid grid-cols-[26px_minmax(0,1fr)_auto] items-center gap-2.5 py-2">
                <button
                  type="button"
                  aria-pressed={s.done}
                  aria-label={
                    isNumeric
                      ? s.value !== null
                        ? `Clear ${goal.type}`
                        : `Add ${goal.type}`
                      : `${s.done ? "Uncheck" : "Check"} ${goal.type}`
                  }
                  onClick={() =>
                    isNumeric
                      ? s.value !== null
                        ? clear(goal)
                        : setAdding(adding === goal.id ? null : goal.id)
                      : toggle(goal)
                  }
                  className={cn(
                    "touch-target border-foreground bg-card relative grid size-6 place-items-center rounded-md border-[1.5px] transition-colors",
                    s.done && "border-(--c) bg-(--c)",
                    partial &&
                      "border-(--c) bg-[color-mix(in_oklab,var(--c)_30%,var(--card))]"
                  )}
                >
                  <Check
                    weight="bold"
                    className={cn(
                      "ease-snap size-3.5 scale-40 text-white opacity-0 transition-[opacity,scale] duration-350 motion-reduce:transition-none",
                      s.done && "scale-100 opacity-100"
                    )}
                  />
                </button>
                <Link
                  href={`/goals/${goal.id}`}
                  className="touch-target relative min-w-0"
                >
                  <span
                    className={cn(
                      "flex items-center gap-1.5 text-sm leading-tight font-semibold",
                      s.done && "text-muted-foreground"
                    )}
                  >
                    <i className="size-[7px] shrink-0 rounded-full bg-(--c)" />
                    <span className="truncate">{goal.type}</span>
                  </span>
                  {!s.done && (
                    <span className="text-ink-3 mt-0.5 block font-mono text-[10.5px]">
                      {isNumeric ? (
                        s.value !== null ? (
                          <>
                            {formatNumber(s.value)} / {formatNumber(target)}{" "}
                            {goal.unit} ·{" "}
                            <em className="text-short font-bold not-italic">
                              {formatNumber(Math.abs(target - s.value))}{" "}
                              {goal.targetDirection === "under"
                                ? "over"
                                : "short"}
                            </em>
                          </>
                        ) : (
                          <>
                            {goal.targetDirection === "under" ? "≤" : "≥"}{" "}
                            {formatNumber(target)} {goal.unit}
                          </>
                        )
                      ) : (
                        `${goal.weekCompletedDays} of ${goal.daysPerWeek} this week`
                      )}
                    </span>
                  )}
                </Link>
                {isNumeric && s.value !== null && s.done ? (
                  <span className="text-muted-foreground font-mono text-[11px]">
                    {formatNumber(s.value)}
                  </span>
                ) : isNumeric && s.value === null ? (
                  <button
                    type="button"
                    onClick={() =>
                      setAdding(adding === goal.id ? null : goal.id)
                    }
                    className="touch-target border-rule bg-card relative rounded-md border-[1.5px] px-2 py-1 text-[11px] font-semibold"
                  >
                    + Add
                  </button>
                ) : (
                  <span />
                )}
              </div>
              {adding === goal.id && (
                <form
                  className="flex items-center gap-2 pb-2.5 pl-9"
                  onSubmit={(e) => {
                    e.preventDefault();
                    const value = Number(
                      new FormData(e.currentTarget).get("value")
                    );
                    if (Number.isFinite(value) && value >= 0) {
                      logValue(goal, value);
                    }
                  }}
                >
                  <Input
                    name="value"
                    type="number"
                    min={0}
                    step="any"
                    required
                    autoFocus
                    placeholder={goal.unit ?? ""}
                    aria-label={`${goal.type} today`}
                    className="w-28"
                  />
                  <span className="text-muted-foreground font-mono text-[11px]">
                    / {formatNumber(target)} {goal.unit}
                  </span>
                  <button
                    type="submit"
                    className="touch-target bg-primary text-primary-foreground relative ml-auto rounded-md px-2.5 py-1 text-xs font-semibold"
                  >
                    Log
                  </button>
                </form>
              )}
            </li>
          );
        })}
      </ul>
    </Card>
  );
}
