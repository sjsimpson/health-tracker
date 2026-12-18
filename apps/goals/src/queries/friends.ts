import { addDays, format, parseISO, subDays } from "date-fns";
import { and, eq, gte, ilike, inArray, lte, ne, or, sql } from "drizzle-orm";

import { db } from "@repo/db";
import {
  friendships,
  goalEntries,
  goals,
  user,
  userProfiles,
  weightEntries,
} from "@repo/db/schema";

import { todayInTimeZone } from "@/lib/dates";
import { liveStreak } from "@/lib/goal-stats";
import { weekStartOf } from "@/lib/week";
import { getWeekBounds } from "@/queries/goals";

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
  const term = query.trim();
  const namePattern = `%${term.replace(/[\\%_]/g, "\\$&")}%`;
  return db
    .select({ id: user.id, name: user.name, image: user.image })
    .from(user)
    .where(
      and(
        ne(user.id, currentUserId),
        or(
          ilike(user.name, namePattern),
          eq(sql`lower(${user.email})`, term.toLowerCase())
        )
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

export function friendshipBetween(a: string, b: string) {
  return or(
    and(eq(friendships.requesterId, a), eq(friendships.addresseeId, b)),
    and(eq(friendships.requesterId, b), eq(friendships.addresseeId, a))
  );
}

export async function areFriends(userId: string, otherId: string) {
  const row = await db.query.friendships.findFirst({
    where: and(
      eq(friendships.status, "accepted"),
      friendshipBetween(userId, otherId)
    ),
  });
  return row !== undefined;
}

export type FriendDayProgress = {
  friendId: string;
  friendName: string;
  friendImage: string | null;
  goals: {
    id: string;
    type: string;
    checkedToday: boolean;
    streak: number;
  }[];
};

export async function getFriendsDayProgress(
  userId: string
): Promise<FriendDayProgress[]> {
  const friends = await getFriends(userId);
  if (friends.length === 0) return [];

  const friendIds = friends.map((f) => f.friend.id);
  const [friendGoals, profiles] = await Promise.all([
    db.query.goals.findMany({
      where: and(
        inArray(goals.userId, friendIds),
        eq(goals.isActive, true),
        eq(goals.visibility, "public")
      ),
      with: { streak: true },
    }),
    db.query.userProfiles.findMany({
      where: inArray(userProfiles.userId, friendIds),
    }),
  ]);

  const friendToday = new Map(
    friendIds.map((id) => [
      id,
      todayInTimeZone(profiles.find((p) => p.userId === id)?.timezone),
    ])
  );
  const todayEntries = await db.query.goalEntries.findMany({
    where: and(
      inArray(goalEntries.userId, friendIds),
      inArray(goalEntries.date, [...new Set(friendToday.values())])
    ),
  });
  const doneToday = new Set(
    todayEntries
      .filter((e) => e.completed && e.date === friendToday.get(e.userId))
      .map((e) => e.goalId)
  );

  return friends
    .map((f) => ({
      friendId: f.friend.id,
      friendName: f.friend.name,
      friendImage: f.friend.image,
      goals: friendGoals
        .filter((g) => g.userId === f.friend.id)
        .map((g) => ({
          id: g.id,
          type: g.type,
          checkedToday: doneToday.has(g.id),
          streak: liveStreak(g.streak, friendToday.get(f.friend.id)!),
        })),
    }))
    .filter((f) => f.goals.length > 0);
}

export async function getInviter(userId: string, inviterId: string) {
  if (inviterId === userId) return null;
  const inviter = await db.query.user.findFirst({
    where: eq(user.id, inviterId),
    columns: { id: true, name: true },
  });
  if (!inviter) return null;
  const existing = await db.query.friendships.findFirst({
    where: friendshipBetween(userId, inviterId),
    columns: { status: true },
  });
  if (existing?.status === "rejected") return null;
  return {
    ...inviter,
    status: !existing
      ? ("none" as const)
      : existing.status === "accepted"
        ? ("friends" as const)
        : ("pending" as const),
  };
}

export async function getFriendProfile(viewerId: string, friendId: string) {
  if (!(await areFriends(viewerId, friendId))) return null;

  const [friend, profile] = await Promise.all([
    db.query.user.findFirst({ where: eq(user.id, friendId) }),
    db.query.userProfiles.findFirst({
      where: eq(userProfiles.userId, friendId),
    }),
  ]);

  if (!friend) return null;

  const today = todayInTimeZone(profile?.timezone);
  const { start } = getWeekBounds(today, weekStartOf(profile));
  const days = Array.from({ length: 7 }, (_, i) =>
    format(addDays(parseISO(start), i), "yyyy-MM-dd")
  );

  const [friendGoals, weekEntries, weights] = await Promise.all([
    db.query.goals.findMany({
      where: and(
        eq(goals.userId, friendId),
        eq(goals.isActive, true),
        eq(goals.visibility, "public")
      ),
      with: { streak: true },
    }),
    db.query.goalEntries.findMany({
      where: and(
        eq(goalEntries.userId, friendId),
        gte(goalEntries.date, start),
        lte(goalEntries.date, today)
      ),
    }),
    profile?.weightVisibility === "public"
      ? db.query.weightEntries.findMany({
          where: and(
            eq(weightEntries.userId, friendId),
            gte(
              weightEntries.date,
              format(subDays(parseISO(today), 13), "yyyy-MM-dd")
            )
          ),
        })
      : Promise.resolve([]),
  ]);

  const publicGoalIds = new Set(friendGoals.map((g) => g.id));
  return {
    friend,
    today,
    days,
    friendGoals,
    weekEntries: weekEntries.filter((e) => publicGoalIds.has(e.goalId)),
    weights,
  };
}
