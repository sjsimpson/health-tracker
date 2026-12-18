"use client";

import { useAction } from "next-safe-action/hooks";

import {
  visibilityOptions,
  weekStartOptions,
  weightUnitOptions,
} from "@/types";
import { useForm } from "@tanstack/react-form";
import { toast } from "sonner";

import { Button } from "@repo/ui/components/button";
import { Input } from "@repo/ui/components/input";
import { Label } from "@repo/ui/components/label";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@repo/ui/components/select";

import { actionErrorMessage } from "@/lib/action-error";
import { updateProfile } from "@/actions/profile";

type ProfileData = {
  displayName: string;
  bio: string | null;
  timezone: string;
  weightUnit: string;
  weekStartsOn: number;
  goalWeight: string | null;
  weightVisibility: "private" | "public";
} | null;

export function ProfileForm({
  profile,
  userName,
}: {
  profile: ProfileData;
  userName: string;
}) {
  const { execute, isPending } = useAction(updateProfile, {
    onError: ({ error }) =>
      toast(
        actionErrorMessage(error, {
          invalid:
            "Something in your profile doesn't look right. Check it and try again.",
          failed: "Couldn't save your profile. Try again in a moment.",
        })
      ),
  });

  const form = useForm({
    defaultValues: {
      displayName: profile?.displayName ?? userName,
      bio: profile?.bio ?? "",
      timezone:
        profile?.timezone ?? Intl.DateTimeFormat().resolvedOptions().timeZone,
      weightUnit: profile?.weightUnit ?? "lbs",
      weekStartsOn: String(profile?.weekStartsOn ?? 1),
      goalWeight: profile?.goalWeight ?? "",
      weightVisibility: profile?.weightVisibility ?? "private",
    },
    onSubmit: ({ value }) => {
      execute({
        displayName: value.displayName,
        bio: value.bio || undefined,
        timezone: value.timezone,
        weightUnit: value.weightUnit as "lbs" | "kg",
        weekStartsOn: Number(value.weekStartsOn),
        goalWeight: value.goalWeight ? Number(value.goalWeight) : null,
        weightVisibility: value.weightVisibility,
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
      <form.Field name="displayName">
        {(field) => (
          <div className="space-y-2">
            <Label htmlFor="displayName">Display Name</Label>
            <Input
              id="displayName"
              value={field.state.value}
              onChange={(e) => field.handleChange(e.target.value)}
              required
            />
          </div>
        )}
      </form.Field>

      <form.Field name="bio">
        {(field) => (
          <div className="space-y-2">
            <Label htmlFor="bio">Bio</Label>
            <Input
              id="bio"
              value={field.state.value}
              onChange={(e) => field.handleChange(e.target.value)}
              placeholder="A short bio..."
              maxLength={500}
            />
          </div>
        )}
      </form.Field>

      <form.Field name="timezone">
        {(field) => (
          <div className="space-y-2">
            <Label htmlFor="timezone">Timezone</Label>
            <Input
              id="timezone"
              value={field.state.value}
              onChange={(e) => field.handleChange(e.target.value)}
            />
          </div>
        )}
      </form.Field>

      <form.Field name="weightUnit">
        {(field) => (
          <div className="space-y-2">
            <Label>Weight Unit</Label>
            <Select
              items={weightUnitOptions}
              value={field.state.value}
              onValueChange={(v) => v && field.handleChange(v)}
            >
              <SelectTrigger aria-label="Weight Unit" className="w-full">
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                {weightUnitOptions.map((o) => (
                  <SelectItem key={o.value} value={o.value} label={o.label}>
                    {o.label}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>
        )}
      </form.Field>

      <form.Field name="goalWeight">
        {(field) => (
          <div className="space-y-2">
            <Label htmlFor="goalWeight">Goal Weight</Label>
            <Input
              id="goalWeight"
              type="number"
              min={1}
              step="any"
              value={field.state.value}
              onChange={(e) => field.handleChange(e.target.value)}
              placeholder="Optional"
            />
          </div>
        )}
      </form.Field>

      <form.Field name="weekStartsOn">
        {(field) => (
          <div className="space-y-2">
            <Label>Week Starts On</Label>
            <Select
              items={weekStartOptions}
              value={field.state.value}
              onValueChange={(v) => v && field.handleChange(v)}
            >
              <SelectTrigger aria-label="Week Starts On" className="w-full">
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                {weekStartOptions.map((o) => (
                  <SelectItem key={o.value} value={o.value} label={o.label}>
                    {o.label}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>
        )}
      </form.Field>

      <form.Field name="weightVisibility">
        {(field) => (
          <div className="space-y-2">
            <Label>Weight for friends</Label>
            <p className="text-muted-foreground text-xs">
              Friends only ever see a trend arrow, never the number.
            </p>
            <Select
              items={visibilityOptions}
              value={field.state.value}
              onValueChange={(v) =>
                v && field.handleChange(v as "private" | "public")
              }
            >
              <SelectTrigger aria-label="Weight for friends" className="w-full">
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

      <Button type="submit" disabled={isPending}>
        {isPending ? "Saving..." : "Save Profile"}
      </Button>
    </form>
  );
}
