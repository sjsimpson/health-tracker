"use client";

import { useState } from "react";

import { PencilSimple } from "@phosphor-icons/react";

import { Button } from "@repo/ui/components/button";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@repo/ui/components/dialog";

import { GoalEditForm } from "./goal-edit-form";

type GoalData = {
  id: string;
  type: string;
  targetValue: string | null;
  targetDirection: string | null;
  unit: string | null;
  daysPerWeek: number;
  visibility: "private" | "public";
};

export function GoalEditDialog({ goal }: { goal: GoalData }) {
  const [open, setOpen] = useState(false);

  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogTrigger
        render={
          <Button size="icon-sm" variant="ghost">
            <PencilSimple />
          </Button>
        }
      />
      <DialogContent>
        <DialogHeader>
          <DialogTitle>Edit {goal.type}</DialogTitle>
        </DialogHeader>
        <GoalEditForm goal={goal} onClose={() => setOpen(false)} />
      </DialogContent>
    </Dialog>
  );
}
