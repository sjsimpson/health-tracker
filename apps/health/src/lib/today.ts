import { eq } from "drizzle-orm";

import { db } from "@repo/db";
import { userProfiles } from "@repo/db/schema";

import { todayInTimeZone } from "@/lib/dates";
import { requireSession } from "@/lib/session";

export async function getSessionToday() {
  const session = await requireSession();
  const profile = await db.query.userProfiles.findFirst({
    where: eq(userProfiles.userId, session.user.id),
  });
  return { session, today: todayInTimeZone(profile?.timezone) };
}
