import { eq } from "drizzle-orm";

import { db } from "@/lib/db";
import { userProfiles } from "@/lib/db/schema";

export async function getProfile(userId: string) {
  return db.query.userProfiles.findFirst({
    where: eq(userProfiles.userId, userId),
  });
}
