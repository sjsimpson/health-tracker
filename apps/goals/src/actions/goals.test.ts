import { beforeEach, describe, expect, it, vi } from "vitest";

import { db } from "@repo/db";
import { goalEntries } from "@repo/db/schema";

import { checkIn } from "./goals";

vi.mock("next/headers", () => ({ headers: async () => new Headers() }));
vi.mock("next/cache", () => ({ revalidatePath: vi.fn() }));
vi.mock("@repo/auth", () => ({
  auth: {
    api: { getSession: async () => ({ user: { id: "u1" } }) },
  },
}));
vi.mock("@/queries/goals", () => ({
  calculateCurrentStreak: async () => ({ currentStreak: 0, longestStreak: 0 }),
}));

const inserted: { table: unknown; values: unknown }[] = [];
const deleted: unknown[] = [];
vi.mock("@repo/db", () => ({
  db: {
    query: {
      goals: { findFirst: vi.fn() },
      goalEntries: { findFirst: vi.fn() },
    },
    insert: (table: unknown) => ({
      values: (values: unknown) => {
        inserted.push({ table, values });
        const done = Promise.resolve();
        return Object.assign(done, { onConflictDoUpdate: async () => {} });
      },
    }),
    delete: (table: unknown) => ({
      where: async () => {
        deleted.push(table);
      },
    }),
  },
}));

const gym = {
  id: "g1",
  userId: "u1",
  targetValue: null,
  targetDirection: null,
};

function entryToday(exists: boolean) {
  vi.mocked(db.query.goalEntries.findFirst).mockResolvedValue(
    (exists ? { id: "e1" } : undefined) as never
  );
}

const entryInserts = () => inserted.filter((i) => i.table === goalEntries);
const entryDeletes = () => deleted.filter((t) => t === goalEntries);

beforeEach(() => {
  inserted.length = 0;
  deleted.length = 0;
  vi.mocked(db.query.goals.findFirst).mockResolvedValue(gym as never);
});

describe("checkIn on a check-off goal", () => {
  const input = { goalId: "g1", date: "2026-12-13" };

  it("checked: true leaves an existing entry alone", async () => {
    entryToday(true);
    const result = await checkIn({ ...input, checked: true });
    expect(result?.data).toBeTruthy();
    expect(entryInserts()).toHaveLength(0);
    expect(entryDeletes()).toHaveLength(0);
  });

  it("checked: true adds the entry when there is none", async () => {
    entryToday(false);
    await checkIn({ ...input, checked: true });
    expect(entryInserts()).toHaveLength(1);
  });

  it("checked: false with no entry does nothing", async () => {
    entryToday(false);
    await checkIn({ ...input, checked: false });
    expect(entryInserts()).toHaveLength(0);
    expect(entryDeletes()).toHaveLength(0);
  });

  it("checked: false removes the entry", async () => {
    entryToday(true);
    await checkIn({ ...input, checked: false });
    expect(entryDeletes()).toHaveLength(1);
  });

  it("toggles when checked is left out", async () => {
    entryToday(true);
    await checkIn(input);
    expect(entryDeletes()).toHaveLength(1);

    entryToday(false);
    await checkIn(input);
    expect(entryInserts()).toHaveLength(1);
  });

  it("refuses a goal that isn't the user's", async () => {
    vi.mocked(db.query.goals.findFirst).mockResolvedValue(undefined as never);
    const result = await checkIn({ ...input, checked: true });
    expect(result?.data).toBeUndefined();
    expect(entryInserts()).toHaveLength(0);
  });
});
