"use client";

import { useOptimisticAction } from "next-safe-action/hooks";

import { toast } from "sonner";

import { checkIn } from "@/actions/goals";
import { chipClass } from "@/components/goals/chip-class";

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
    onError: () => toast(`Couldn't save ${name}. Try again in a moment.`),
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
