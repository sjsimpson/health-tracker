"use client";

import { useState } from "react";
import { useAction } from "next-safe-action/hooks";
import { useRouter } from "next/navigation";

import {
  directionOptions,
  getUnitsForGoalType,
  visibilityOptions,
  type TargetDirection,
} from "@/types";
import { useForm } from "@tanstack/react-form";
import { toast } from "sonner";

import { Button } from "@repo/ui/components/button";
import { Checkbox } from "@repo/ui/components/checkbox";
import { Input } from "@repo/ui/components/input";
import { Label } from "@repo/ui/components/label";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@repo/ui/components/select";
import { Slider } from "@repo/ui/components/slider";

import { actionErrorMessage } from "@/lib/action-error";
import { deleteGoal, replaceGoal, updateGoal } from "@/actions/goals";

type GoalData = {
  id: string;
  type: string;
  targetValue: string | null;
  targetDirection: string | null;
  unit: string | null;
  daysPerWeek: number;
  visibility: "private" | "public";
};

type GoalChanges = {
  goalId: string;
  targetValue: number | null;
  targetDirection: TargetDirection | null;
  unit: string | null;
  daysPerWeek: number;
  visibility: "private" | "public";
};

export function needsHistoryChoice(goal: GoalData, changes: GoalChanges) {
  const target = goal.targetValue === null ? null : Number(goal.targetValue);
  return (
    target !== changes.targetValue ||
    (changes.targetValue !== null &&
      goal.targetDirection !== changes.targetDirection) ||
    goal.daysPerWeek !== changes.daysPerWeek
  );
}

export function GoalEditForm({
  goal,
  onClose,
}: {
  goal: GoalData;
  onClose: () => void;
}) {
  const router = useRouter();
  const availableUnits = getUnitsForGoalType(goal.type);
  const unitItems = availableUnits.map((u) => ({ label: u, value: u }));

  const update = useAction(updateGoal, {
    onSuccess: () => {
      onClose();
      router.refresh();
    },
    onError: ({ error }) =>
      toast(
        actionErrorMessage(error, {
          invalid:
            "Something in this goal doesn't look right. Check it and try again.",
          failed: "Couldn't save your changes. Try again in a moment.",
        })
      ),
  });

  const replace = useAction(replaceGoal, {
    onSuccess: ({ data }) => {
      onClose();
      if (data) router.push(`/goals/${data.goal.id}`);
    },
    onError: () => {
      toast("Couldn't start a new goal. It may have changed in another tab.");
      onClose();
      router.refresh();
    },
  });
  const [pending, setPending] = useState<GoalChanges | null>(null);

  const remove = useAction(deleteGoal, {
    onSuccess: () => router.push("/goals"),
    onError: () => toast("Couldn't delete the goal. Try again in a moment."),
  });

  const form = useForm({
    defaultValues: {
      hasTarget: goal.targetValue !== null,
      targetValue: goal.targetValue ?? "",
      targetDirection: (goal.targetDirection as TargetDirection) ?? "over",
      unit: goal.unit ?? "",
      daysPerWeek: goal.daysPerWeek,
      visibility: goal.visibility,
    },
    onSubmit: ({ value }) => {
      const changes: GoalChanges = {
        goalId: goal.id,
        targetValue:
          value.hasTarget && value.targetValue
            ? Number(value.targetValue)
            : null,
        targetDirection: value.hasTarget ? value.targetDirection : null,
        unit: value.hasTarget && value.unit ? value.unit : null,
        daysPerWeek: value.daysPerWeek,
        visibility: value.visibility,
      };
      if (needsHistoryChoice(goal, changes)) setPending(changes);
      else update.execute(changes);
    },
  });

  if (pending) {
    const busy = update.isPending || replace.isPending;
    return (
      <div className="space-y-3">
        <p className="text-sm">
          This changes how the goal is measured. What should happen to the days
          you&apos;ve already logged?
        </p>
        <Button
          className="h-auto w-full flex-col items-start gap-0.5 py-2 text-left"
          disabled={busy}
          onClick={() => update.execute(pending)}
        >
          <span>Update this goal</span>
          <span className="text-xs font-normal opacity-80">
            Measure every past day by the new settings.
          </span>
        </Button>
        <Button
          variant="outline"
          className="h-auto w-full flex-col items-start gap-0.5 py-2 text-left"
          disabled={busy}
          onClick={() => replace.execute(pending)}
        >
          <span>Start a new goal</span>
          <span className="text-xs font-normal opacity-80">
            Past days stay as logged. The new settings start today.
          </span>
        </Button>
        <Button
          variant="ghost"
          className="w-full"
          disabled={busy}
          onClick={() => setPending(null)}
        >
          Back
        </Button>
      </div>
    );
  }

  return (
    <form
      onSubmit={(e) => {
        e.preventDefault();
        form.handleSubmit();
      }}
      className="space-y-4"
    >
      <form.Field name="hasTarget">
        {(field) => (
          <>
            <div className="flex items-center gap-2">
              <Checkbox
                checked={field.state.value}
                onCheckedChange={(checked) => field.handleChange(!!checked)}
                id="editHasTarget"
              />
              <Label htmlFor="editHasTarget" className="text-sm font-normal">
                Numeric target
              </Label>
            </div>

            {field.state.value && (
              <>
                <form.Field name="targetDirection">
                  {(dirField) => (
                    <div className="space-y-2">
                      <Label>Direction</Label>
                      <Select
                        items={directionOptions}
                        value={dirField.state.value}
                        onValueChange={(v) =>
                          v && dirField.handleChange(v as TargetDirection)
                        }
                      >
                        <SelectTrigger
                          aria-label="Direction"
                          className="w-full"
                        >
                          <SelectValue />
                        </SelectTrigger>
                        <SelectContent>
                          {directionOptions.map((o) => (
                            <SelectItem
                              key={o.value}
                              value={o.value}
                              label={o.label}
                            >
                              {o.label}
                            </SelectItem>
                          ))}
                        </SelectContent>
                      </Select>
                    </div>
                  )}
                </form.Field>

                <div className="flex gap-2">
                  <form.Field name="targetValue">
                    {(tvField) => (
                      <div className="flex-1 space-y-2">
                        <Label htmlFor="editTarget">Target</Label>
                        <Input
                          id="editTarget"
                          type="number"
                          min={1}
                          step="any"
                          value={tvField.state.value}
                          onChange={(e) => tvField.handleChange(e.target.value)}
                          required
                        />
                      </div>
                    )}
                  </form.Field>

                  <form.Field name="unit">
                    {(unitField) => (
                      <div className="w-28 space-y-2">
                        <Label>Unit</Label>
                        <Select
                          items={unitItems}
                          value={unitField.state.value}
                          onValueChange={(v) => v && unitField.handleChange(v)}
                          required
                          disabled={availableUnits.length <= 1}
                        >
                          <SelectTrigger aria-label="Unit" className="w-full">
                            <SelectValue placeholder="Select" />
                          </SelectTrigger>
                          <SelectContent>
                            {availableUnits.map((u) => (
                              <SelectItem key={u} value={u}>
                                {u}
                              </SelectItem>
                            ))}
                          </SelectContent>
                        </Select>
                      </div>
                    )}
                  </form.Field>
                </div>
              </>
            )}
          </>
        )}
      </form.Field>

      <form.Field name="daysPerWeek">
        {(field) => (
          <div className="space-y-3">
            <div className="flex items-center justify-between">
              <Label>Days per week</Label>
              <span className="text-sm font-medium">
                {field.state.value} day{field.state.value !== 1 ? "s" : ""}
              </span>
            </div>
            <Slider
              aria-label="Days per week"
              min={1}
              max={7}
              step={1}
              value={[field.state.value]}
              onValueChange={(val) =>
                field.handleChange(Array.isArray(val) ? val[0] : val)
              }
            />
          </div>
        )}
      </form.Field>

      <form.Field name="visibility">
        {(field) => (
          <div className="space-y-2">
            <Label>Visibility</Label>
            <Select
              items={visibilityOptions}
              value={field.state.value}
              onValueChange={(v) =>
                v && field.handleChange(v as "private" | "public")
              }
            >
              <SelectTrigger aria-label="Visibility" className="w-full">
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                {visibilityOptions.map((o) => (
                  <SelectItem key={o.value} value={o.value} label={o.label}>
                    {o.label}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>
        )}
      </form.Field>

      <div className="flex gap-2">
        <Button type="submit" className="flex-1" disabled={update.isPending}>
          {update.isPending ? "Saving..." : "Save"}
        </Button>
        <Button type="button" variant="outline" onClick={onClose}>
          Cancel
        </Button>
      </div>

      <Button
        type="button"
        variant="destructive"
        className="w-full"
        onClick={() => remove.execute({ goalId: goal.id })}
        disabled={remove.isPending}
      >
        {remove.isPending ? "Deleting..." : "Delete goal"}
      </Button>
    </form>
  );
}
