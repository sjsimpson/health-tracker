"use client";

import { useRouter } from "next/navigation";
import { useAction } from "next-safe-action/hooks";

import { useForm } from "@tanstack/react-form";

import {
  directionOptions,
  getUnitsForGoalType,
  type TargetDirection,
  visibilityOptions,
} from "@/types";

import { deleteGoal, updateGoal } from "@/actions/goals";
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

type GoalData = {
  id: string;
  type: string;
  targetValue: string | null;
  targetDirection: string | null;
  unit: string | null;
  daysPerWeek: number;
  visibility: "private" | "public";
};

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
  });

  const remove = useAction(deleteGoal, {
    onSuccess: () => router.push("/goals"),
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
      update.execute({
        goalId: goal.id,
        targetValue:
          value.hasTarget && value.targetValue
            ? Number(value.targetValue)
            : null,
        targetDirection: value.hasTarget ? value.targetDirection : null,
        unit: value.hasTarget && value.unit ? value.unit : null,
        daysPerWeek: value.daysPerWeek,
        visibility: value.visibility,
      });
    },
  });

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
                        <SelectTrigger aria-label="Direction" className="w-full">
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
            <Slider aria-label="Days per week"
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
