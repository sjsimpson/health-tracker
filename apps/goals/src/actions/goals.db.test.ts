import { addUser, resetDb } from "@/test/db";
import { eq } from "drizzle-orm";
import { beforeEach, describe, expect, it, vi } from "vitest";

import { db } from "@repo/db";
import { goalEntries, goals, goalStreaks, userProfiles } from "@repo/db/schema";

import { getGoalHistory } from "@/queries/goals";

import { replaceGoal, updateGoal } from "./goals";

vi.mock("next/headers", () => ({ headers: async () => new Headers() }));
vi.mock("next/cache", () => ({ revalidatePath: vi.fn() }));
vi.mock("next/navigation", () => ({ redirect: vi.fn() }));
vi.mock("@repo/auth", () => ({
  auth: { api: { getSession: async () => ({ user: { id: "me" } }) } },
}));

async function goal() {
  const [row] = await db
    .insert(goals)
    .values({ userId: "me", type: "Gym" })
    .returning();
  return row.id;
}

const read = async (id: string) =>
  (await db.query.goals.findFirst({ where: eq(goals.id, id) }))!;

beforeEach(async () => {
  vi.useFakeTimers({ toFake: ["Date"] });
  vi.setSystemTime(new Date("2026-12-10T18:00:00Z"));
  await resetDb();
  await addUser("me");
  await db
    .insert(userProfiles)
    .values({ userId: "me", displayName: "me", timezone: "UTC" });
});

async function stepsGoal(createdAt = new Date("2026-12-01T12:00:00Z")) {
  const [row] = await db
    .insert(goals)
    .values({
      userId: "me",
      type: "Steps",
      targetValue: "8000",
      targetDirection: "over",
      unit: "steps",
      createdAt,
    })
    .returning();
  return row.id;
}

async function log(goalId: string, date: string, value: number) {
  await db.insert(goalEntries).values({
    goalId,
    userId: "me",
    date,
    value: String(value),
    completed: value >= 8000,
  });
}

const entries = async (goalId: string) =>
  Object.fromEntries(
    (
      await db.query.goalEntries.findMany({
        where: eq(goalEntries.goalId, goalId),
      })
    ).map((e) => [e.date, e.completed])
  );

const streak = async (goalId: string) =>
  db.query.goalStreaks.findFirst({ where: eq(goalStreaks.goalId, goalId) });

describe("updateGoal archive", () => {
  it("stamps archived_at on archive and clears it on restore", async () => {
    const id = await goal();

    await updateGoal({ goalId: id, isActive: false });
    const archived = await read(id);
    expect(archived.archivedAt).toBeInstanceOf(Date);

    await updateGoal({ goalId: id, visibility: "public" });
    expect((await read(id)).archivedAt).toEqual(archived.archivedAt);

    await updateGoal({ goalId: id, isActive: true });
    expect((await read(id)).archivedAt).toBeNull();
  });

  it("doesn't move the date when an archived goal is archived again", async () => {
    const id = await goal();
    await updateGoal({ goalId: id, isActive: false });
    const first = (await read(id)).archivedAt;
    await updateGoal({ goalId: id, isActive: false });
    expect((await read(id)).archivedAt).toEqual(first);
  });
});

describe("updateGoal with a new target", () => {
  it("re-checks every past day and recomputes the streak", async () => {
    const id = await stepsGoal();
    await log(id, "2026-12-08", 9000);
    await log(id, "2026-12-09", 9500);
    await log(id, "2026-12-10", 12000);

    await updateGoal({ goalId: id, targetValue: 9200 });

    expect(await entries(id)).toEqual({
      "2026-12-08": false,
      "2026-12-09": true,
      "2026-12-10": true,
    });
    expect(await streak(id)).toMatchObject({
      currentStreak: 2,
      longestStreak: 2,
      lastCompletedDate: "2026-12-10",
    });
  });

  it("re-checks when only the direction flips", async () => {
    const id = await stepsGoal();
    await log(id, "2026-12-09", 9000);
    await log(id, "2026-12-10", 7000);
    await updateGoal({ goalId: id, targetDirection: "under" });
    expect(await entries(id)).toEqual({
      "2026-12-09": false,
      "2026-12-10": true,
    });
  });

  it("counts every logged day once the target is cleared", async () => {
    const id = await stepsGoal();
    await log(id, "2026-12-09", 9000);
    await log(id, "2026-12-10", 7000);
    await updateGoal({ goalId: id, targetValue: null, targetDirection: null });
    expect(await entries(id)).toEqual({
      "2026-12-09": true,
      "2026-12-10": true,
    });
    expect((await streak(id))?.currentStreak).toBe(2);
  });

  it("leaves logs alone when only visibility changes", async () => {
    const id = await stepsGoal();
    await log(id, "2026-12-09", 9000);
    await db
      .update(goalEntries)
      .set({ completed: false })
      .where(eq(goalEntries.goalId, id));
    await updateGoal({ goalId: id, visibility: "public" });
    expect(await entries(id)).toEqual({ "2026-12-09": false });
  });
});

describe("replaceGoal", () => {
  it("archives the old goal today and starts the new one with today's log", async () => {
    const id = await stepsGoal();
    await log(id, "2026-12-09", 9000);
    await log(id, "2026-12-10", 9000);

    const result = await replaceGoal({
      goalId: id,
      targetValue: 10000,
      daysPerWeek: 7,
    });
    const nextId = result!.data!.goal.id;

    const old = await read(id);
    expect(old.isActive).toBe(false);
    expect(old.archivedAt).toEqual(new Date("2026-12-10T18:00:00Z"));
    expect(await entries(id)).toEqual({ "2026-12-09": true });

    const next = await read(nextId);
    expect(next).toMatchObject({
      type: "Steps",
      targetValue: "10000",
      targetDirection: "over",
      unit: "steps",
      isActive: true,
    });
    expect(await entries(nextId)).toEqual({ "2026-12-10": false });
    expect((await streak(nextId))?.currentStreak).toBe(0);
    expect(await streak(id)).toMatchObject({
      currentStreak: 0,
      longestStreak: 1,
      lastCompletedDate: "2026-12-09",
    });
  });

  it("shows the old and new goal as one history, each day judged by its own goal", async () => {
    const id = await stepsGoal();
    await log(id, "2026-12-09", 9000);
    const result = await replaceGoal({ goalId: id, targetValue: 10000 });
    const nextId = result!.data!.goal.id;
    await log(nextId, "2026-12-10", 10500);

    for (const goalId of [id, nextId]) {
      const history = await getGoalHistory(
        "me",
        { id: goalId, type: "Steps" },
        "UTC"
      );
      expect(history.monthGoal).toMatchObject({
        id: nextId,
        createdOn: "2026-12-01",
        archivedOn: null,
      });
      expect(history.byDate).toEqual({
        "2026-12-09": true,
        "2026-12-10": true,
      });
    }
  });

  it("takes a shared day from the goal that started that day", async () => {
    const id = await stepsGoal();
    await updateGoal({ goalId: id, isActive: false });
    const [next] = await db
      .insert(goals)
      .values({
        userId: "me",
        type: "Steps",
        targetValue: "10000",
        createdAt: new Date(),
      })
      .returning();
    await db.insert(goalEntries).values({
      goalId: next.id,
      userId: "me",
      date: "2026-12-10",
      value: "9000",
      completed: false,
    });
    await log(id, "2026-12-10", 9000);
    const history = await getGoalHistory("me", { id, type: "Steps" }, "UTC");
    expect(history.byDate).toEqual({ "2026-12-10": false });
  });

  it("refuses an archived goal", async () => {
    const id = await stepsGoal();
    await updateGoal({ goalId: id, isActive: false });
    const result = await replaceGoal({ goalId: id, targetValue: 10000 });
    expect(result?.serverError).toBeTruthy();
    expect(await db.query.goals.findMany()).toHaveLength(1);
  });
});
