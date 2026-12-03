import { and, eq, like, ne, or } from "drizzle-orm";

import { db } from "@repo/db";
import { friendships, goalEntries, goals, user } from "@repo/db/schema";

export async function getFriends(userId: string) {
  const rows = await db.query.friendships.findMany({
    where: and(
      or(
        eq(friendships.requesterId, userId),
        eq(friendships.addresseeId, userId)
      ),
      eq(friendships.status, "accepted")
    ),
    with: {
      requester: true,
      addressee: true,
    },
  });

  return rows.map((row) => ({
    friendshipId: row.id,
    friend: row.requesterId === userId ? row.addressee : row.requester,
  }));
}

export async function getPendingRequests(userId: string) {
  return db.query.friendships.findMany({
    where: and(
      eq(friendships.addresseeId, userId),
      eq(friendships.status, "pending")
    ),
    with: {
      requester: true,
    },
    orderBy: (f, { desc }) => [desc(f.createdAt)],
  });
}

export async function getSentRequests(userId: string) {
  return db.query.friendships.findMany({
    where: and(
      eq(friendships.requesterId, userId),
      eq(friendships.status, "pending")
    ),
    with: {
      addressee: true,
    },
    orderBy: (f, { desc }) => [desc(f.createdAt)],
  });
}

export async function searchUsers(query: string, currentUserId: string) {
  return db
    .select()
    .from(user)
    .where(
      and(
        ne(user.id, currentUserId),
        or(like(user.name, `%${query}%`), like(user.email, `%${query}%`))
      )
    )
    .limit(20);
}

export async function getFriendIds(userId: string): Promise<string[]> {
  const rows = await db.query.friendships.findMany({
    where: and(
      or(
        eq(friendships.requesterId, userId),
        eq(friendships.addresseeId, userId)
      ),
      eq(friendships.status, "accepted")
    ),
  });

  return rows.map((row) =>
    row.requesterId === userId ? row.addresseeId : row.requesterId
  );
}

export type FriendDayProgress = {
  friendId: string;
  friendName: string;
  friendImage: string | null;
  goals: {
    type: string;
    daysPerWeek: number;
    checkedToday: boolean;
  }[];
};

export async function getFriendsDayProgress(
  userId: string,
  date: string
): Promise<FriendDayProgress[]> {
  const friends = await getFriends(userId);
  if (friends.length === 0) return [];

  const friendIds = friends.map((f) => f.friend.id);

  // Get all active visible goals for friends
  const friendGoals = await db.query.goals.findMany({
    where: and(
      eq(goals.isActive, true),
      eq(goals.visibility, "public")
    ),
  });

  // Filter to only friends' goals
  const relevantGoals = friendGoals.filter((g) => friendIds.includes(g.userId));

  // Get today's entries for those friends
  const todayEntries = await db.query.goalEntries.findMany({
    where: and(eq(goalEntries.date, date)),
  });
  const todaySet = new Set(
    todayEntries
      .filter((e) => friendIds.includes(e.userId))
      .map((e) => `${e.goalId}`)
  );

  // Group by friend
  const friendMap = new Map<string, FriendDayProgress>();
  for (const f of friends) {
    friendMap.set(f.friend.id, {
      friendId: f.friend.id,
      friendName: f.friend.name,
      friendImage: f.friend.image,
      goals: [],
    });
  }

  for (const goal of relevantGoals) {
    const entry = friendMap.get(goal.userId);
    if (entry) {
      entry.goals.push({
        type: goal.type,
        daysPerWeek: goal.daysPerWeek,
        checkedToday: todaySet.has(goal.id),
      });
    }
  }

  // Only return friends that have visible goals
  return [...friendMap.values()].filter((f) => f.goals.length > 0);
}
