import { and, desc, eq } from "drizzle-orm";

import { db } from "@repo/db";
import { weightEntries } from "@repo/db/schema";

export async function getWeightEntries(userId: string, limit = 90) {
  return db.query.weightEntries.findMany({
    where: eq(weightEntries.userId, userId),
    orderBy: [desc(weightEntries.date)],
    limit,
  });
}

export async function getLatestWeight(userId: string) {
  return db.query.weightEntries.findFirst({
    where: eq(weightEntries.userId, userId),
    orderBy: [desc(weightEntries.date)],
  });
}

export async function getTodayWeight(userId: string, date: string) {
  return db.query.weightEntries.findFirst({
    where: and(eq(weightEntries.userId, userId), eq(weightEntries.date, date)),
  });
}
