import { cache } from "react";

import { eq } from "drizzle-orm";

import { db } from "@/lib/db";
import { todayInTimeZone } from "@/lib/dates";
import { userProfiles } from "@/lib/db/schema";

export const getProfile = cache(async (userId: string) => {
  return db.query.userProfiles.findFirst({
    where: eq(userProfiles.userId, userId),
  });
});

export async function getUserToday(userId: string) {
  const profile = await getProfile(userId);
  return todayInTimeZone(profile?.timezone);
}
