"use client";

import { useAction } from "next-safe-action/hooks";
import { useRouter } from "next/navigation";

import {
  directionOptions,
  getDefaultDirection,
  getUnitsForGoalType,
  goalTargetPlaceholders,
  isKnownGoalType,
  knownGoalTypes,
  visibilityOptions,
  type TargetDirection,
} from "@/types";
import { useForm } from "@tanstack/react-form";
import { toast } from "sonner";

import { Button } from "@repo/ui/components/button";
import { Card, CardContent } from "@repo/ui/components/card";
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
import { createGoal } from "@/actions/goals";

const OTHER = "__other__";

function resolveGoalType(selectedType: string, customType: string) {
  return selectedType === OTHER ? customType.trim() : selectedType;
}

export function GoalForm() {
  const router = useRouter();
  const { execute, isPending } = useAction(createGoal, {
    onSuccess: () => router.push("/goals"),
    onError: ({ error }) =>
      toast(
        actionErrorMessage(error, {
          invalid:
            "Something in this goal doesn't look right. Check it and try again.",
          failed: "Couldn't create the goal. Try again in a moment.",
        })
      ),
  });

  const form = useForm({
    defaultValues: {
      selectedType: "",
      customType: "",
      hasTarget: false,
      targetValue: "",
      targetDirection: "over" as TargetDirection,
      unit: "",
      daysPerWeek: 7,
      visibility: "private" as "private" | "public",
    },
    onSubmit: ({ value }) => {
      const goalType = resolveGoalType(value.selectedType, value.customType);
      if (!goalType) return;
      execute({
        type: goalType,
        targetValue:
          value.hasTarget && value.targetValue
            ? Number(value.targetValue)
            : undefined,
        targetDirection: value.hasTarget ? value.targetDirection : undefined,
        unit: value.hasTarget && value.unit ? value.unit : undefined,
        daysPerWeek: value.daysPerWeek,
        visibility: value.visibility,
      });
    },
  });

  return (
    <Card>
      <CardContent>
        <form
          onSubmit={(e) => {
            e.preventDefault();
            form.handleSubmit();
          }}
          className="space-y-4"
        >
          <form.Field name="selectedType">
            {(field) => {
              const isOther = field.state.value === OTHER;
              const goalType = resolveGoalType(
                field.state.value,
                form.getFieldValue("customType") ?? ""
              );
              const availableUnits = getUnitsForGoalType(goalType);
              const goalTypeItems = [
                ...knownGoalTypes.map((t) => ({ label: t, value: t })),
                { label: "Other...", value: OTHER },
              ];

              return (
                <>
                  <div className="space-y-2">
                    <Label>Goal</Label>
                    <Select
                      items={goalTypeItems}
                      value={field.state.value}
                      onValueChange={(v) => {
                        if (!v) return;
                        field.handleChange(v);
                        if (v !== OTHER) form.setFieldValue("customType", "");
                        const resolved = v === OTHER ? "" : v;
                        const units = getUnitsForGoalType(resolved);
                        form.setFieldValue(
                          "unit",
                          units.length === 1 ? units[0] : ""
                        );
                        form.setFieldValue(
                          "targetDirection",
                          getDefaultDirection(resolved)
                        );
                      }}
                    >
                      <SelectTrigger aria-label="Goal" className="w-full">
                        <SelectValue placeholder="Select a goal" />
                      </SelectTrigger>
                      <SelectContent>
                        {knownGoalTypes.map((t) => (
                          <SelectItem key={t} value={t}>
                            {t}
                          </SelectItem>
                        ))}
                        <SelectItem value={OTHER} label="Other...">
                          Other...
                        </SelectItem>
                      </SelectContent>
                    </Select>
                  </div>

                  {isOther && (
                    <form.Field name="customType">
                      {(customField) => (
                        <div className="space-y-2">
                          <Label htmlFor="customType">Custom goal name</Label>
                          <Input
                            id="customType"
                            placeholder="e.g. Journaling, Stretching..."
                            value={customField.state.value}
                            onChange={(e) =>
                              customField.handleChange(e.target.value)
                            }
                            required
                            maxLength={100}
                          />
                        </div>
                      )}
                    </form.Field>
                  )}

                  <form.Field name="hasTarget">
                    {(hasTargetField) => (
                      <>
                        <div className="flex items-center gap-2">
                          <Checkbox
                            checked={hasTargetField.state.value}
                            onCheckedChange={(checked) =>
                              hasTargetField.handleChange(!!checked)
                            }
                            id="hasTarget"
                          />
                          <Label
                            htmlFor="hasTarget"
                            className="text-sm font-normal"
                          >
                            Set a numeric target
                          </Label>
                        </div>

                        {hasTargetField.state.value && (
                          <>
                            <form.Field name="targetDirection">
                              {(dirField) => (
                                <div className="space-y-2">
                                  <Label>Direction</Label>
                                  <Select
                                    items={directionOptions}
                                    value={dirField.state.value}
                                    onValueChange={(v) =>
                                      v &&
                                      dirField.handleChange(
                                        v as TargetDirection
                                      )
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
                                {(tvField) => {
                                  const placeholder = isKnownGoalType(goalType)
                                    ? goalTargetPlaceholders[goalType]
                                    : "100";
                                  return (
                                    <div className="flex-1 space-y-2">
                                      <Label htmlFor="targetValue">
                                        Target
                                      </Label>
                                      <Input
                                        id="targetValue"
                                        type="number"
                                        min={1}
                                        step="any"
                                        placeholder={placeholder}
                                        value={tvField.state.value}
                                        onChange={(e) =>
                                          tvField.handleChange(e.target.value)
                                        }
                                        required
                                      />
                                    </div>
                                  );
                                }}
                              </form.Field>

                              <form.Field name="unit">
                                {(unitField) => {
                                  const unitItems = availableUnits.map((u) => ({
                                    label: u,
                                    value: u,
                                  }));
                                  return (
                                    <div className="w-28 space-y-2">
                                      <Label>Unit</Label>
                                      <Select
                                        items={unitItems}
                                        value={unitField.state.value}
                                        onValueChange={(v) =>
                                          v && unitField.handleChange(v)
                                        }
                                        required
                                        disabled={availableUnits.length <= 1}
                                      >
                                        <SelectTrigger
                                          aria-label="Unit"
                                          className="w-full"
                                        >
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
                                  );
                                }}
                              </form.Field>
                            </div>
                          </>
                        )}
                      </>
                    )}
                  </form.Field>
                </>
              );
            }}
          </form.Field>

          <form.Field name="daysPerWeek">
            {(field) => (
              <div className="space-y-3">
                <div className="flex items-center justify-between">
                  <Label>Days per week</Label>
                  <span className="text-sm font-medium">
                    {field.state.value} day
                    {field.state.value !== 1 ? "s" : ""}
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

          <form.Subscribe
            selector={(state) =>
              resolveGoalType(
                state.values.selectedType,
                state.values.customType
              )
            }
          >
            {(goalType) => (
              <Button
                type="submit"
                className="w-full"
                disabled={isPending || !goalType}
              >
                {isPending ? "Creating..." : "Create Goal"}
              </Button>
            )}
          </form.Subscribe>
        </form>
      </CardContent>
    </Card>
  );
}
