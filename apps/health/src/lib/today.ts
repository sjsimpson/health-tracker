import { headers } from "next/headers";

import { eq } from "drizzle-orm";

import { auth } from "@repo/auth";
import { db } from "@repo/db";
import { userProfiles } from "@repo/db/schema";

import { todayInTimeZone } from "@/lib/dates";

export async function getSessionToday() {
  const session = await auth.api.getSession({ headers: await headers() });
  const profile = await db.query.userProfiles.findFirst({
    where: eq(userProfiles.userId, session!.user.id),
  });
  return { session: session!, today: todayInTimeZone(profile?.timezone) };
}
