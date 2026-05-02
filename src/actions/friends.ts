"use server";

import { revalidatePath } from "next/cache";

import { and, eq, or } from "drizzle-orm";

import { db } from "@/lib/db";
import { friendships } from "@/lib/db/schema";
import { authedAction } from "@/lib/safe-action";
import { searchUsers as searchUsersQuery } from "@/queries/friends";
import {
  removeFriendSchema,
  respondFriendRequestSchema,
  searchUsersSchema,
  sendFriendRequestSchema,
} from "@/types/social";

export const sendFriendRequest = authedAction
  .schema(sendFriendRequestSchema)
  .action(async ({ parsedInput, ctx }) => {
    if (parsedInput.addresseeId === ctx.userId) {
      throw new Error("Cannot send friend request to yourself");
    }

    // Check for existing friendship
    const existing = await db.query.friendships.findFirst({
      where: or(
        and(
          eq(friendships.requesterId, ctx.userId),
          eq(friendships.addresseeId, parsedInput.addresseeId)
        ),
        and(
          eq(friendships.requesterId, parsedInput.addresseeId),
          eq(friendships.addresseeId, ctx.userId)
        )
      ),
    });

    if (existing) {
      throw new Error("Friend request already exists");
    }

    const [request] = await db
      .insert(friendships)
      .values({
        requesterId: ctx.userId,
        addresseeId: parsedInput.addresseeId,
      })
      .returning();

    revalidatePath("/friends");
    return { request };
  });

export const respondFriendRequest = authedAction
  .schema(respondFriendRequestSchema)
  .action(async ({ parsedInput, ctx }) => {
    const request = await db.query.friendships.findFirst({
      where: and(
        eq(friendships.id, parsedInput.friendshipId),
        eq(friendships.addresseeId, ctx.userId),
        eq(friendships.status, "pending")
      ),
    });

    if (!request) {
      throw new Error("Friend request not found");
    }

    const [updated] = await db
      .update(friendships)
      .set({
        status: parsedInput.action,
        updatedAt: new Date(),
      })
      .where(eq(friendships.id, parsedInput.friendshipId))
      .returning();

    revalidatePath("/friends");
    return { friendship: updated };
  });

export const removeFriend = authedAction
  .schema(removeFriendSchema)
  .action(async ({ parsedInput, ctx }) => {
    const friendship = await db.query.friendships.findFirst({
      where: and(
        eq(friendships.id, parsedInput.friendshipId),
        or(
          eq(friendships.requesterId, ctx.userId),
          eq(friendships.addresseeId, ctx.userId)
        )
      ),
    });

    if (!friendship) {
      throw new Error("Friendship not found");
    }

    await db
      .delete(friendships)
      .where(eq(friendships.id, parsedInput.friendshipId));

    revalidatePath("/friends");
    return { success: true };
  });

export const searchUsers = authedAction
  .schema(searchUsersSchema)
  .action(async ({ parsedInput, ctx }) => {
    const users = await searchUsersQuery(parsedInput.query, ctx.userId);
    return { users };
  });
