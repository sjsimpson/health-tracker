"use client";

import { useTransition } from "react";
import Link from "next/link";

import { toast } from "sonner";

import { Card } from "@repo/ui/components/card";

import { goalColor } from "@/lib/goal-colors";
import { createGoal } from "@/actions/goals";

const starters = [
  { label: "Water · daily", goal: { type: "Water", daysPerWeek: 7 } },
  {
    label: "Steps · ≥ 8,000, 5× a week",
    goal: {
      type: "Steps",
      daysPerWeek: 5,
      targetValue: 8000,
      targetDirection: "over" as const,
      unit: "steps",
    },
  },
  { label: "Gym · 3× a week", goal: { type: "Gym", daysPerWeek: 3 } },
  { label: "Reading · daily", goal: { type: "Reading", daysPerWeek: 7 } },
];

export function StarterGoals({ userId }: { userId: string }) {
  const [pending, startTransition] = useTransition();

  function add(starter: (typeof starters)[number]) {
    startTransition(async () => {
      const { type } = starter.goal;
      const result = await createGoal({
        ...starter.goal,
        visibility: "private",
      });
      if (result?.data) toast(`${type} added. Check it off today.`);
      else toast(`Couldn't add ${type}. Try again in a moment.`);
    });
  }

  async function copyInvite() {
    const link = `${window.location.origin}/friends?add=${userId}`;
    try {
      await navigator.clipboard.writeText(link);
      toast("Invite link copied. Send it to a friend.");
    } catch {
      toast(`Couldn't copy. Your invite link: ${link}`);
    }
  }

  return (
    <Card className="gap-3 px-4 py-4">
      <div className="space-y-1">
        <p className="title-wide text-xl">Start with a goal</p>
        <p className="text-muted-foreground text-sm">
          Pick one to check off today; you can change the details later.
        </p>
      </div>
      <div className="flex flex-col gap-2">
        {starters.map((starter) => (
          <button
            key={starter.goal.type}
            type="button"
            disabled={pending}
            onClick={() => add(starter)}
            className="border-rule bg-card ease-snap flex min-h-11 items-center gap-2 rounded-md border-[1.5px] px-3 text-left text-sm font-semibold transition-transform active:scale-[0.98] disabled:opacity-50"
          >
            <i
              className="size-2 rounded-full"
              style={{ background: goalColor(starter.goal.type) }}
            />
            {starter.label}
            <span className="text-ink-3 ml-auto font-mono text-xs">+ Add</span>
          </button>
        ))}
      </div>
      <div className="text-muted-foreground flex flex-wrap gap-x-4 gap-y-1 text-sm">
        <Link href="/goals/new" className="text-sun font-semibold">
          Something else ›
        </Link>
        <button
          type="button"
          onClick={copyInvite}
          className="touch-target relative font-semibold"
        >
          Copy invite link ›
        </button>
      </div>
    </Card>
  );
}
