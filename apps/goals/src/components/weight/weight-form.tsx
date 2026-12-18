"use client";

import { useState } from "react";
import { useAction } from "next-safe-action/hooks";

import { useForm } from "@tanstack/react-form";
import { toast } from "sonner";

import { Button } from "@repo/ui/components/button";
import { Input } from "@repo/ui/components/input";
import { Label } from "@repo/ui/components/label";

import { actionErrorMessage } from "@/lib/action-error";
import { logWeight } from "@/actions/weight";

export function WeightForm({
  date,
  currentWeight,
}: {
  date: string;
  currentWeight?: number;
}) {
  const [saved, setSaved] = useState(false);
  const { execute, isPending } = useAction(logWeight, {
    onSuccess: () => {
      setSaved(true);
      setTimeout(() => setSaved(false), 2000);
    },
    onError: ({ error }) =>
      toast(
        actionErrorMessage(error, {
          invalid: "That weight doesn't look right. Check it and try again.",
          failed: "Couldn't save your weight. Try again in a moment.",
        })
      ),
  });

  const form = useForm({
    defaultValues: {
      weight: currentWeight?.toString() ?? "",
    },
    onSubmit: ({ value }) => {
      if (!value.weight) return;
      execute({ weight: Number(value.weight), date });
    },
  });

  return (
    <form
      onSubmit={(e) => {
        e.preventDefault();
        form.handleSubmit();
      }}
      className="space-y-3"
    >
      <form.Field name="weight">
        {(field) => (
          <div className="space-y-1">
            <Label htmlFor="weight">Weight (lbs)</Label>
            <Input
              id="weight"
              type="number"
              min={0}
              step="0.1"
              placeholder="185.0"
              value={field.state.value}
              onChange={(e) => field.handleChange(e.target.value)}
              required
            />
          </div>
        )}
      </form.Field>

      <form.Subscribe selector={(state) => state.values.weight}>
        {(weight) => (
          <Button
            type="submit"
            className="w-full"
            disabled={isPending || !weight}
          >
            {saved
              ? "Saved!"
              : isPending
                ? "Saving..."
                : currentWeight !== undefined
                  ? "Update weight"
                  : "Log weight"}
          </Button>
        )}
      </form.Subscribe>
    </form>
  );
}
