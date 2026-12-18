"use client";

import { useState } from "react";
import { useAction, useOptimisticAction } from "next-safe-action/hooks";

import { toast } from "sonner";

import { Button } from "@repo/ui/components/button";
import { Checkbox } from "@repo/ui/components/checkbox";
import { Input } from "@repo/ui/components/input";

import { checkIn, undoCheckIn } from "@/actions/goals";

function useOptimisticCheckIn(isChecked: boolean) {
  return useOptimisticAction(checkIn, {
    currentState: { checked: isChecked },
    updateFn: (state) => ({ checked: !state.checked }),
    onError: () => toast("Couldn't save your check-in. Try again in a moment."),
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
      onCheckedChange={(checked) => execute({ goalId, date, checked })}
      aria-label={optimisticState.checked ? "Uncheck goal" : "Check off goal"}
    />
  );
}

export function NumericCheckIn({
  goalId,
  date,
  unit,
  targetValue,
  currentValue,
}: {
  goalId: string;
  date: string;
  unit: string;
  targetValue: number;
  currentValue?: number;
}) {
  const [value, setValue] = useState("");
  const log = useAction(checkIn, {
    onError: () => toast("Couldn't log that. Try again in a moment."),
  });
  const undo = useAction(undoCheckIn, {
    onError: () => toast("Couldn't undo that. Try again in a moment."),
  });

  function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (!value) return;
    log.execute({
      goalId,
      date,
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
          onClick={() => undo.execute({ goalId, date })}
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
        aria-label={`Today's value${unit ? ` in ${unit}` : ""}`}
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
