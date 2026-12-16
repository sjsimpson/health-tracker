"use server";

import { revalidatePath } from "next/cache";

import {
  isCompleted as checkCompleted,
  checkInSchema,
  createGoalSchema,
  deleteGoalSchema,
  undoCheckInSchema,
  updateGoalSchema,
} from "@/types";
import { and, eq } from "drizzle-orm";

import { db } from "@repo/db";
import { goalEntries, goals, goalStreaks } from "@repo/db/schema";

import { authedAction } from "@/lib/safe-action";
import { calculateCurrentStreak } from "@/queries/goals";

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

    revalidatePath("/goals");
    revalidatePath("/dashboard");

    return { goal: updated };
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
