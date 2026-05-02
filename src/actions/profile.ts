"use server";

import { revalidatePath } from "next/cache";

import { eq } from "drizzle-orm";

import { db } from "@/lib/db";
import { userProfiles } from "@/lib/db/schema";
import { authedAction } from "@/lib/safe-action";
import { updateProfileSchema } from "@/types/social";

export const updateProfile = authedAction
  .schema(updateProfileSchema)
  .action(async ({ parsedInput, ctx }) => {
    const existing = await db.query.userProfiles.findFirst({
      where: eq(userProfiles.userId, ctx.userId),
    });

    const { goalWeight, ...rest } = parsedInput;

    if (existing) {
      const [updated] = await db
        .update(userProfiles)
        .set({
          ...rest,
          ...(goalWeight !== undefined && {
            goalWeight: goalWeight != null ? String(goalWeight) : null,
          }),
          updatedAt: new Date(),
        })
        .where(eq(userProfiles.userId, ctx.userId))
        .returning();

      revalidatePath("/profile");
      return { profile: updated };
    }

    const [profile] = await db
      .insert(userProfiles)
      .values({
        userId: ctx.userId,
        displayName: rest.displayName,
        bio: rest.bio,
        timezone: rest.timezone,
        weightUnit: rest.weightUnit,
        weekStartsOn: rest.weekStartsOn,
        goalWeight: goalWeight != null ? String(goalWeight) : null,
        weightVisibility: rest.weightVisibility,
      })
      .returning();

    revalidatePath("/profile");
    return { profile };
  });
