import { addUser, resetDb } from "@/test/db";
import { beforeEach, describe, expect, it } from "vitest";

import { db } from "@repo/db";
import { goalEntries, goals } from "@repo/db/schema";

import { getUserGoalsWithTodayStatus } from "./goals";

beforeEach(async () => {
  await resetDb();
  await addUser("me");
  const [gym] = await db
    .insert(goals)
    .values({ userId: "me", type: "Gym" })
    .returning();
  await db.insert(goalEntries).values(
    ["2026-12-06", "2026-12-07"].map((date) => ({
      goalId: gym.id,
      userId: "me",
      date,
      completed: true,
    }))
  );
});

describe("getUserGoalsWithTodayStatus", () => {
  it("counts the week's hits from the day the week starts", async () => {
    const saturday = "2026-12-12";
    const [monday] = await getUserGoalsWithTodayStatus("me", saturday, 1);
    const [sunday] = await getUserGoalsWithTodayStatus("me", saturday, 0);
    expect(monday.weekCompletedDays).toBe(1);
    expect(sunday.weekCompletedDays).toBe(2);
  });
});
