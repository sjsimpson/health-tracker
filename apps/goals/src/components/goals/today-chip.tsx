"use client";

import { useOptimisticAction } from "next-safe-action/hooks";

import { cn } from "@repo/ui/lib/utils";

import { checkIn } from "@/actions/goals";

export function chipClass(done: boolean) {
  return cn(
    "ease-snap inline-flex min-h-9 items-center gap-2 rounded-md px-3 text-[13px] font-semibold transition-transform active:scale-[0.97]",
    done
      ? "border border-[color-mix(in_oklab,var(--done)_35%,var(--card))] bg-[color-mix(in_oklab,var(--done)_12%,var(--card))] text-[color-mix(in_oklab,var(--done)_70%,black)]"
      : "border-rule bg-card hover:bg-muted border-[1.5px]"
  );
}

export function ToggleChip({
  goalId,
  date,
  name,
  color,
  isChecked,
}: {
  goalId: string;
  date: string;
  name: string;
  color: string;
  isChecked: boolean;
}) {
  const { execute, optimisticState } = useOptimisticAction(checkIn, {
    currentState: { checked: isChecked },
    updateFn: (state) => ({ checked: !state.checked }),
  });
  const done = optimisticState.checked;

  return (
    <button
      type="button"
      aria-pressed={done}
      onClick={() => execute({ goalId, date, checked: !done })}
      className={chipClass(done)}
    >
      <i
        className="size-2 rounded-full"
        style={{ background: done ? "var(--done)" : color }}
      />
      {name}
      {done && <span className="font-mono text-xs opacity-80">✓</span>}
    </button>
  );
}
