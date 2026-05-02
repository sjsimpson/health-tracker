"use client";

import { useState } from "react";
import { useAction, useOptimisticAction } from "next-safe-action/hooks";

import { formatISO } from "date-fns";

import { checkIn, undoCheckIn } from "@/actions/goals";
import { Button } from "@/components/ui/button";
import { Checkbox } from "@/components/ui/checkbox";
import { Input } from "@/components/ui/input";

function useOptimisticCheckIn(isChecked: boolean) {
  return useOptimisticAction(checkIn, {
    currentState: { checked: isChecked },
    updateFn: (state) => ({ checked: !state.checked }),
  });
}

export function CheckInToggle({
  goalId,
  date,
  isChecked,
}: {
  goalId: string;
  date: string;
  isChecked: boolean;
}) {
  const { execute, optimisticState } = useOptimisticCheckIn(isChecked);

  return (
    <Checkbox
      checked={optimisticState.checked}
      onCheckedChange={() => execute({ goalId, date })}
      aria-label={optimisticState.checked ? "Uncheck goal" : "Check off goal"}
    />
  );
}

export function CheckInButton({
  goalId,
  isChecked,
}: {
  goalId: string;
  isChecked: boolean;
}) {
  const { execute, optimisticState } = useOptimisticCheckIn(isChecked);

  return (
    <Button
      size="xs"
      variant={optimisticState.checked ? "outline" : "default"}
      onClick={() =>
        execute({
          goalId,
          date: formatISO(new Date(), { representation: "date" }),
        })
      }
    >
      {optimisticState.checked ? "Undo" : "Done"}
    </Button>
  );
}

export function NumericCheckIn({
  goalId,
  unit,
  targetValue,
  currentValue,
}: {
  goalId: string;
  unit: string;
  targetValue: number;
  currentValue?: number;
}) {
  const [value, setValue] = useState("");
  const log = useAction(checkIn);
  const undo = useAction(undoCheckIn);

  function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (!value) return;
    log.execute({
      goalId,
      date: formatISO(new Date(), { representation: "date" }),
      value: Number(value),
    });
  }

  if (currentValue !== undefined) {
    return (
      <div className="flex items-center gap-2">
        <span className="text-sm font-medium">
          {currentValue} / {targetValue} {unit}
        </span>
        <Button
          size="xs"
          variant="outline"
          onClick={() =>
            undo.execute({
              goalId,
              date: formatISO(new Date(), { representation: "date" }),
            })
          }
          disabled={undo.isPending}
        >
          {undo.isPending ? "..." : "Undo"}
        </Button>
      </div>
    );
  }

  return (
    <form onSubmit={handleSubmit} className="flex items-center gap-2">
      <Input
        type="number"
        min={0}
        step="any"
        placeholder={unit}
        value={value}
        onChange={(e) => setValue(e.target.value)}
        className="w-24"
      />
      <span className="text-muted-foreground text-xs">
        / {targetValue} {unit}
      </span>
      <Button type="submit" size="xs" disabled={log.isPending || !value}>
        {log.isPending ? "..." : "Log"}
      </Button>
    </form>
  );
}
