import { cache } from "react";
import { redirect } from "next/navigation";

import { eq } from "drizzle-orm";

import { db } from "@repo/db";
import { userProfiles } from "@repo/db/schema";

import { todayInTimeZone } from "@/lib/dates";

export const getProfile = cache(async (userId: string) => {
  return db.query.userProfiles.findFirst({
    where: eq(userProfiles.userId, userId),
  });
});

export async function getUserToday(userId: string) {
  const profile = await getProfile(userId);
  if (!profile) redirect("/profile");
  return todayInTimeZone(profile.timezone);
}
