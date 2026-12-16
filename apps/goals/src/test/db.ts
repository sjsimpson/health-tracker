import { sql } from "drizzle-orm";

import { db } from "@repo/db";
import { user } from "@repo/db/schema";

if (!process.env.FREMO_DATABASE_URL?.includes("qa_test")) {
  throw new Error(
    "DB tests wipe their database: run them with `pnpm test:db`, which uses the QA stack's throwaway qa_test database"
  );
}

export async function resetDb() {
  await db.execute(sql`truncate table "user" cascade`);
}

export async function addUser(id: string, name = id) {
  await db.insert(user).values({
    id,
    name,
    email: `${id}@test.local`,
    emailVerified: true,
    createdAt: new Date(),
    updatedAt: new Date(),
  });
  return id;
}
