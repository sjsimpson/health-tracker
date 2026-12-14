import { beforeEach, describe, expect, it, vi } from "vitest";

import { db } from "@repo/db";

import { getFriendsDayProgress, getInviter } from "./friends";

vi.mock("@repo/db", () => ({
  db: {
    query: {
      friendships: { findMany: vi.fn(), findFirst: vi.fn() },
      user: { findFirst: vi.fn() },
      goals: { findMany: vi.fn() },
      userProfiles: { findMany: vi.fn() },
      goalEntries: { findMany: vi.fn() },
    },
  },
}));

const q = vi.mocked(db.query, true);

const alex = { id: "alex", name: "Alex", image: null };
const sam = { id: "sam", name: "Sam", image: null };

beforeEach(() => {
  vi.clearAllMocks();
  vi.useFakeTimers();
  vi.setSystemTime(new Date("2026-12-04T03:00:00Z"));
  q.friendships.findMany.mockResolvedValue([
    {
      id: "f1",
      requesterId: "me",
      addresseeId: "alex",
      requester: {},
      addressee: alex,
    },
    {
      id: "f2",
      requesterId: "sam",
      addresseeId: "me",
      requester: sam,
      addressee: {},
    },
  ] as never);
  q.userProfiles.findMany.mockResolvedValue([
    { userId: "alex", timezone: "America/Chicago" },
    { userId: "sam", timezone: "Asia/Tokyo" },
  ] as never);
});

describe("getFriendsDayProgress", () => {
  it("shows a friend's lapsed streak as 0, judged by their own today", async () => {
    q.goals.findMany.mockResolvedValue([
      {
        id: "a-gym",
        userId: "alex",
        type: "Gym",
        streak: { currentStreak: 4, lastCompletedDate: "2026-12-01" },
      },
      {
        id: "s-read",
        userId: "sam",
        type: "Reading",
        streak: { currentStreak: 9, lastCompletedDate: "2026-12-03" },
      },
    ] as never);
    q.goalEntries.findMany.mockResolvedValue([]);
    const progress = await getFriendsDayProgress("me");
    const streaks = progress.flatMap((f) => f.goals.map((g) => g.streak));
    expect(streaks).toEqual([0, 9]);
  });

  it("uses each friend's own today and counts only completed entries", async () => {
    q.goals.findMany.mockResolvedValue([
      {
        id: "a-gym",
        userId: "alex",
        type: "Gym",
        streak: { currentStreak: 4, lastCompletedDate: "2026-12-03" },
      },
      { id: "a-steps", userId: "alex", type: "Steps", streak: null },
      { id: "s-read", userId: "sam", type: "Reading", streak: null },
    ] as never);
    q.goalEntries.findMany.mockResolvedValue([
      { goalId: "a-gym", userId: "alex", date: "2026-12-03", completed: true },
      {
        goalId: "a-steps",
        userId: "alex",
        date: "2026-12-03",
        completed: false,
      },
      { goalId: "s-read", userId: "sam", date: "2026-12-03", completed: true },
    ] as never);

    const progress = await getFriendsDayProgress("me");

    expect(progress).toEqual([
      {
        friendId: "alex",
        friendName: "Alex",
        friendImage: null,
        goals: [
          { id: "a-gym", type: "Gym", checkedToday: true, streak: 4 },
          { id: "a-steps", type: "Steps", checkedToday: false, streak: 0 },
        ],
      },
      {
        friendId: "sam",
        friendName: "Sam",
        friendImage: null,
        goals: [
          { id: "s-read", type: "Reading", checkedToday: false, streak: 0 },
        ],
      },
    ]);
  });

  it("leaves out friends with no shared goals", async () => {
    q.goals.findMany.mockResolvedValue([
      { id: "a-gym", userId: "alex", type: "Gym", streak: null },
    ] as never);
    q.goalEntries.findMany.mockResolvedValue([]);

    const progress = await getFriendsDayProgress("me");

    expect(progress.map((p) => p.friendId)).toEqual(["alex"]);
  });

  it("skips the goal and entry queries with no friends", async () => {
    q.friendships.findMany.mockResolvedValue([]);

    await expect(getFriendsDayProgress("me")).resolves.toEqual([]);
    expect(q.goals.findMany).not.toHaveBeenCalled();
  });
});

describe("getInviter", () => {
  it("ignores your own link and unknown users", async () => {
    expect(await getInviter("me", "me")).toBeNull();
    q.user.findFirst.mockResolvedValue(undefined);
    expect(await getInviter("me", "ghost")).toBeNull();
  });

  it("says whether you're already friends or have a request between you", async () => {
    q.user.findFirst.mockResolvedValue({ id: "alex", name: "Alex" } as never);
    q.friendships.findFirst.mockResolvedValue(undefined);
    expect((await getInviter("me", "alex"))?.status).toBe("none");
    q.friendships.findFirst.mockResolvedValue({ status: "pending" } as never);
    expect((await getInviter("me", "alex"))?.status).toBe("pending");
    q.friendships.findFirst.mockResolvedValue({ status: "accepted" } as never);
    expect((await getInviter("me", "alex"))?.status).toBe("friends");
  });

  it("shows no invite once a request between you was declined", async () => {
    q.user.findFirst.mockResolvedValue({ id: "alex", name: "Alex" } as never);
    q.friendships.findFirst.mockResolvedValue({ status: "rejected" } as never);
    expect(await getInviter("me", "alex")).toBeNull();
  });
});
