"use server";

import { revalidatePath } from "next/cache";

import { and, eq } from "drizzle-orm";

import { db } from "@repo/db";
import { weightEntries } from "@repo/db/schema";
import { authedAction } from "@/lib/safe-action";
import { deleteWeightSchema, logWeightSchema } from "@/types/weight";

export const logWeight = authedAction
  .schema(logWeightSchema)
  .action(async ({ parsedInput, ctx }) => {
    const [entry] = await db
      .insert(weightEntries)
      .values({
        userId: ctx.userId,
        weight: String(parsedInput.weight),
        date: parsedInput.date,
      })
      .onConflictDoUpdate({
        target: [weightEntries.userId, weightEntries.date],
        set: {
          weight: String(parsedInput.weight),
        },
      })
      .returning();

    revalidatePath("/weight");
    revalidatePath("/dashboard");

    return { entry };
  });

export const deleteWeight = authedAction
  .schema(deleteWeightSchema)
  .action(async ({ parsedInput, ctx }) => {
    const existing = await db.query.weightEntries.findFirst({
      where: and(
        eq(weightEntries.id, parsedInput.entryId),
        eq(weightEntries.userId, ctx.userId)
      ),
    });

    if (!existing) {
      throw new Error("Entry not found");
    }

    await db
      .delete(weightEntries)
      .where(eq(weightEntries.id, parsedInput.entryId));

    revalidatePath("/weight");
    revalidatePath("/dashboard");

    return { success: true };
  });
