import { addUser, resetDb } from "@/test/db";
import { format, subDays } from "date-fns";
import { beforeEach, describe, expect, it } from "vitest";

import { db } from "@repo/db";
import {
  friendships,
  goalEntries,
  goals,
  userProfiles,
  weightEntries,
} from "@repo/db/schema";

import {
  getFriendProfile,
  getFriendsDayProgress,
  getInviter,
  searchUsers,
} from "./friends";

const today = format(new Date(), "yyyy-MM-dd");
const daysAgo = (n: number) => format(subDays(new Date(), n), "yyyy-MM-dd");

async function addGoal(
  userId: string,
  type: string,
  opts: { visibility?: "public" | "private"; isActive?: boolean } = {}
) {
  const [goal] = await db
    .insert(goals)
    .values({
      userId,
      type,
      visibility: opts.visibility ?? "public",
      isActive: opts.isActive ?? true,
    })
    .returning();
  await db.insert(goalEntries).values({
    goalId: goal.id,
    userId,
    date: today,
    completed: true,
  });
  return goal.id;
}

beforeEach(async () => {
  await resetDb();
  await addUser("me", "Me");
  await addUser("alex", "Alex");
  await addUser("sam", "Sam");
  await addUser("pat", "Pat_Jones");
  await db.insert(userProfiles).values(
    ["me", "alex", "sam", "pat"].map((userId) => ({
      userId,
      displayName: userId,
      timezone: "America/New_York",
      weightVisibility:
        userId === "alex" ? ("public" as const) : ("private" as const),
    }))
  );
  await db.insert(friendships).values([
    { requesterId: "me", addresseeId: "alex", status: "accepted" },
    { requesterId: "sam", addresseeId: "me", status: "pending" },
  ]);
});

describe("getFriendsDayProgress", () => {
  it("shows accepted friends' public, active goals only", async () => {
    const shown = await addGoal("alex", "Gym");
    await addGoal("alex", "Diary", { visibility: "private" });
    await addGoal("alex", "Old", { isActive: false });
    await addGoal("sam", "Reading");

    const progress = await getFriendsDayProgress("me");

    expect(progress.map((f) => f.friendId)).toEqual(["alex"]);
    expect(progress[0].goals.map((g) => g.id)).toEqual([shown]);
    expect(progress[0].goals[0].checkedToday).toBe(true);
  });
});

describe("getFriendProfile", () => {
  it("is null for a pending request, a stranger or yourself", async () => {
    expect(await getFriendProfile("me", "sam")).toBeNull();
    expect(await getFriendProfile("me", "pat")).toBeNull();
    expect(await getFriendProfile("me", "me")).toBeNull();
  });

  it("returns only public, active goals and this week's entries", async () => {
    const shown = await addGoal("alex", "Gym");
    await addGoal("alex", "Diary", { visibility: "private" });
    await addGoal("alex", "Old", { isActive: false });
    await db.insert(goalEntries).values({
      goalId: shown,
      userId: "alex",
      date: daysAgo(8),
      completed: true,
    });

    const profile = await getFriendProfile("me", "alex");

    expect(profile?.friendGoals.map((g) => g.id)).toEqual([shown]);
    expect(profile?.weekEntries.map((e) => e.goalId)).toEqual([shown]);
  });

  it("shows the last two weeks of weight only when the friend made it public", async () => {
    await db.insert(friendships).values({
      requesterId: "pat",
      addresseeId: "me",
      status: "accepted",
    });
    for (const userId of ["alex", "pat"]) {
      await db
        .insert(weightEntries)
        .values({ userId, weight: "170.0", date: today });
    }
    await db
      .insert(weightEntries)
      .values({ userId: "alex", weight: "172.0", date: daysAgo(14) });

    expect((await getFriendProfile("me", "alex"))?.weights).toHaveLength(1);
    const pat = await getFriendProfile("me", "pat");
    expect(pat).not.toBeNull();
    expect(pat?.weights).toEqual([]);
  });
});

describe("searchUsers", () => {
  it("never returns you, and matches email only as a whole address", async () => {
    expect((await searchUsers("Me", "me")).map((u) => u.id)).toEqual([]);
    expect(
      (await searchUsers("alex@test.local", "me")).map((u) => u.id)
    ).toEqual(["alex"]);
    expect(await searchUsers("test.local", "me")).toEqual([]);
  });

  it("matches a name regardless of case", async () => {
    for (const query of ["alex", "ALEX", "aLe"])
      expect((await searchUsers(query, "me")).map((u) => u.id)).toEqual([
        "alex",
      ]);
  });

  it("treats % and _ in a name search as plain characters", async () => {
    expect(await searchUsers("%", "me")).toEqual([]);
    await addUser("patx", "PatXJones");
    expect((await searchUsers("Pat_J", "me")).map((u) => u.id)).toEqual([
      "pat",
    ]);
  });
});

describe("getInviter", () => {
  it("reads the real friendship between you and the inviter", async () => {
    expect((await getInviter("me", "alex"))?.status).toBe("friends");
    expect((await getInviter("me", "sam"))?.status).toBe("pending");
    expect((await getInviter("me", "pat"))?.status).toBe("none");
    expect(await getInviter("me", "nobody")).toBeNull();
  });
});
