"use server";

import { revalidatePath } from "next/cache";

import {
  isCompleted as checkCompleted,
  checkInSchema,
  createGoalSchema,
  deleteGoalSchema,
  entryCompleted,
  replaceGoalSchema,
  undoCheckInSchema,
  updateGoalSchema,
} from "@/types";
import { and, desc, eq } from "drizzle-orm";

import { db } from "@repo/db";
import { goalEntries, goals, goalStreaks } from "@repo/db/schema";

import { authedAction } from "@/lib/safe-action";
import { calculateCurrentStreak } from "@/queries/goals";
import { getUserToday } from "@/queries/profile";

type Target = { targetValue: string | null; targetDirection: string | null };

const targetNumber = (goal: Target) =>
  goal.targetValue === null ? null : Number(goal.targetValue);

async function recheckEntries(goalId: string, goal: Target) {
  const entries = await db.query.goalEntries.findMany({
    where: eq(goalEntries.goalId, goalId),
  });
  for (const entry of entries) {
    const completed = entryCompleted(
      entry.value === null ? null : Number(entry.value),
      targetNumber(goal),
      goal.targetDirection
    );
    if (completed !== entry.completed) {
      await db
        .update(goalEntries)
        .set({ completed })
        .where(eq(goalEntries.id, entry.id));
    }
  }
}

async function refreshStreak(goalId: string, goal: Target, today: string) {
  const { currentStreak, longestStreak } = await calculateCurrentStreak(
    goalId,
    targetNumber(goal),
    goal.targetDirection,
    today
  );
  const last = await db.query.goalEntries.findFirst({
    where: and(eq(goalEntries.goalId, goalId), eq(goalEntries.completed, true)),
    orderBy: [desc(goalEntries.date)],
  });
  const values = {
    currentStreak,
    longestStreak,
    lastCompletedDate: last?.date ?? null,
  };
  await db
    .insert(goalStreaks)
    .values({ goalId, ...values })
    .onConflictDoUpdate({
      target: [goalStreaks.goalId],
      set: { ...values, updatedAt: new Date() },
    });
}

export const createGoal = authedAction
  .schema(createGoalSchema)
  .action(async ({ parsedInput, ctx }) => {
    const [goal] = await db
      .insert(goals)
      .values({
        userId: ctx.userId,
        type: parsedInput.type,
        targetValue: parsedInput.targetValue
          ? String(parsedInput.targetValue)
          : null,
        targetDirection: parsedInput.targetDirection || null,
        unit: parsedInput.unit || null,
        daysPerWeek: parsedInput.daysPerWeek,
        visibility: parsedInput.visibility,
      })
      .returning();

    await db.insert(goalStreaks).values({
      goalId: goal.id,
    });

    revalidatePath("/goals");
    revalidatePath("/dashboard");

    return { goal };
  });

export const updateGoal = authedAction
  .schema(updateGoalSchema)
  .action(async ({ parsedInput, ctx }) => {
    const { goalId, ...updates } = parsedInput;

    const existing = await db.query.goals.findFirst({
      where: and(eq(goals.id, goalId), eq(goals.userId, ctx.userId)),
    });

    if (!existing) {
      throw new Error("Goal not found");
    }

    const setValues: Record<string, unknown> = { updatedAt: new Date() };
    if (updates.targetValue !== undefined) {
      setValues.targetValue =
        updates.targetValue !== null ? String(updates.targetValue) : null;
    }
    if (updates.targetDirection !== undefined) {
      setValues.targetDirection = updates.targetDirection;
    }
    if (updates.unit !== undefined) {
      setValues.unit = updates.unit;
    }
    if (updates.daysPerWeek !== undefined) {
      setValues.daysPerWeek = updates.daysPerWeek;
    }
    if (updates.visibility !== undefined) {
      setValues.visibility = updates.visibility;
    }
    if (updates.isActive !== undefined) {
      setValues.isActive = updates.isActive;
      if (updates.isActive !== existing.isActive) {
        setValues.archivedAt = updates.isActive ? null : new Date();
      }
    }

    const [updated] = await db
      .update(goals)
      .set(setValues)
      .where(eq(goals.id, goalId))
      .returning();

    if (
      updated.targetValue !== existing.targetValue ||
      updated.targetDirection !== existing.targetDirection
    ) {
      await recheckEntries(goalId, updated);
      await refreshStreak(goalId, updated, await getUserToday(ctx.userId));
    }

    revalidatePath("/goals");
    revalidatePath("/dashboard");

    return { goal: updated };
  });

export const replaceGoal = authedAction
  .schema(replaceGoalSchema)
  .action(async ({ parsedInput, ctx }) => {
    const { goalId, ...next } = parsedInput;
    const existing = await db.query.goals.findFirst({
      where: and(
        eq(goals.id, goalId),
        eq(goals.userId, ctx.userId),
        eq(goals.isActive, true)
      ),
    });
    if (!existing) {
      throw new Error("Goal not found");
    }
    const today = await getUserToday(ctx.userId);

    const replacement = await db.transaction(async (tx) => {
      const now = new Date();
      const archived = await tx
        .update(goals)
        .set({ isActive: false, archivedAt: now, updatedAt: now })
        .where(and(eq(goals.id, goalId), eq(goals.isActive, true)))
        .returning({ id: goals.id });
      if (archived.length === 0) {
        throw new Error("Goal not found");
      }
      const [created] = await tx
        .insert(goals)
        .values({
          userId: ctx.userId,
          type: existing.type,
          targetValue:
            next.targetValue === undefined
              ? existing.targetValue
              : next.targetValue === null
                ? null
                : String(next.targetValue),
          targetDirection:
            next.targetDirection === undefined
              ? existing.targetDirection
              : next.targetDirection,
          unit: next.unit === undefined ? existing.unit : next.unit,
          daysPerWeek: next.daysPerWeek ?? existing.daysPerWeek,
          visibility: next.visibility ?? existing.visibility,
          createdAt: now,
          updatedAt: now,
        })
        .returning();
      await tx
        .update(goalEntries)
        .set({ goalId: created.id })
        .where(
          and(eq(goalEntries.goalId, goalId), eq(goalEntries.date, today))
        );
      return created;
    });

    await recheckEntries(replacement.id, replacement);
    await refreshStreak(replacement.id, replacement, today);
    await refreshStreak(goalId, existing, today);

    revalidatePath("/goals");
    revalidatePath("/dashboard");

    return { goal: replacement };
  });

export const deleteGoal = authedAction
  .schema(deleteGoalSchema)
  .action(async ({ parsedInput, ctx }) => {
    const existing = await db.query.goals.findFirst({
      where: and(
        eq(goals.id, parsedInput.goalId),
        eq(goals.userId, ctx.userId)
      ),
    });

    if (!existing) {
      throw new Error("Goal not found");
    }

    await db.delete(goals).where(eq(goals.id, parsedInput.goalId));

    revalidatePath("/goals");
    revalidatePath("/dashboard");

    return { success: true };
  });

export const checkIn = authedAction
  .schema(checkInSchema)
  .action(async ({ parsedInput, ctx }) => {
    const goal = await db.query.goals.findFirst({
      where: and(
        eq(goals.id, parsedInput.goalId),
        eq(goals.userId, ctx.userId)
      ),
    });

    if (!goal) {
      throw new Error("Goal not found");
    }

    const isNumeric = goal.targetValue !== null;

    const existing = await db.query.goalEntries.findFirst({
      where: and(
        eq(goalEntries.goalId, parsedInput.goalId),
        eq(goalEntries.date, parsedInput.date)
      ),
    });
    const wantChecked = parsedInput.checked ?? !existing;

    if (isNumeric) {
      // Numeric mode: upsert with value
      const numericCompleted =
        parsedInput.value !== undefined &&
        checkCompleted(
          parsedInput.value,
          Number(goal.targetValue),
          goal.targetDirection
        );
      await db
        .insert(goalEntries)
        .values({
          goalId: parsedInput.goalId,
          userId: ctx.userId,
          value:
            parsedInput.value !== undefined ? String(parsedInput.value) : null,
          completed: numericCompleted,
          date: parsedInput.date,
        })
        .onConflictDoUpdate({
          target: [goalEntries.goalId, goalEntries.date],
          set: {
            value:
              parsedInput.value !== undefined
                ? String(parsedInput.value)
                : null,
            completed: numericCompleted,
          },
        });
    } else if (wantChecked && !existing) {
      await db.insert(goalEntries).values({
        goalId: parsedInput.goalId,
        userId: ctx.userId,
        completed: true,
        date: parsedInput.date,
      });
    } else if (!wantChecked && existing) {
      await db.delete(goalEntries).where(eq(goalEntries.id, existing.id));
    }

    // Update streak cache
    const { currentStreak, longestStreak } = await calculateCurrentStreak(
      goal.id,
      goal.targetValue ? Number(goal.targetValue) : null,
      goal.targetDirection,
      parsedInput.date
    );

    const goalCompleted = isNumeric
      ? parsedInput.value !== undefined &&
        checkCompleted(
          parsedInput.value,
          Number(goal.targetValue),
          goal.targetDirection
        )
      : wantChecked;

    await db
      .insert(goalStreaks)
      .values({
        goalId: goal.id,
        currentStreak,
        longestStreak,
        lastCompletedDate: goalCompleted ? parsedInput.date : undefined,
      })
      .onConflictDoUpdate({
        target: [goalStreaks.goalId],
        set: {
          currentStreak,
          longestStreak,
          lastCompletedDate: goalCompleted ? parsedInput.date : undefined,
          updatedAt: new Date(),
        },
      });

    revalidatePath("/goals");
    revalidatePath("/dashboard");

    return {
      checked: isNumeric ? true : wantChecked,
      completed: goalCompleted,
      currentStreak,
    };
  });

export const undoCheckIn = authedAction
  .schema(undoCheckInSchema)
  .action(async ({ parsedInput, ctx }) => {
    const goal = await db.query.goals.findFirst({
      where: and(
        eq(goals.id, parsedInput.goalId),
        eq(goals.userId, ctx.userId)
      ),
    });

    if (!goal) {
      throw new Error("Goal not found");
    }

    const existing = await db.query.goalEntries.findFirst({
      where: and(
        eq(goalEntries.goalId, parsedInput.goalId),
        eq(goalEntries.date, parsedInput.date)
      ),
    });

    if (existing) {
      await db.delete(goalEntries).where(eq(goalEntries.id, existing.id));
    }

    // Update streak cache
    const { currentStreak, longestStreak } = await calculateCurrentStreak(
      goal.id,
      goal.targetValue ? Number(goal.targetValue) : null,
      goal.targetDirection,
      parsedInput.date
    );

    await db
      .insert(goalStreaks)
      .values({
        goalId: goal.id,
        currentStreak,
        longestStreak,
      })
      .onConflictDoUpdate({
        target: [goalStreaks.goalId],
        set: {
          currentStreak,
          longestStreak,
          updatedAt: new Date(),
        },
      });

    revalidatePath("/goals");
    revalidatePath("/dashboard");

    return { undone: true };
  });
