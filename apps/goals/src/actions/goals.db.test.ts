import { addUser, resetDb } from "@/test/db";
import { eq } from "drizzle-orm";
import { beforeEach, describe, expect, it, vi } from "vitest";

import { db } from "@repo/db";
import { goals } from "@repo/db/schema";

import { updateGoal } from "./goals";

vi.mock("next/headers", () => ({ headers: async () => new Headers() }));
vi.mock("next/cache", () => ({ revalidatePath: vi.fn() }));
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
  await resetDb();
  await addUser("me");
});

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
