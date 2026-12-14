import { resetDb } from "@/test/db";
import { eq } from "drizzle-orm";
import { beforeEach, describe, expect, it } from "vitest";

import { auth } from "@repo/auth";
import { db } from "@repo/db";
import { user, userProfiles } from "@repo/db/schema";

async function signUp(email: string, cookie?: string) {
  await auth.api.signUpEmail({
    body: { name: "Robin", email, password: "testtest123" },
    headers: new Headers(cookie ? { cookie } : {}),
  });
  const row = await db.query.user.findFirst({ where: eq(user.email, email) });
  return db.query.userProfiles.findFirst({
    where: eq(userProfiles.userId, row!.id),
  });
}

beforeEach(resetDb);

describe("signup", () => {
  it("creates the profile in the browser's time zone", async () => {
    expect(
      await signUp("robin@test.local", "tz=America%2FDenver")
    ).toMatchObject({ displayName: "Robin", timezone: "America/Denver" });
  });

  it("creates no profile without a valid zone, so /profile asks for one", async () => {
    expect(await signUp("a@test.local")).toBeUndefined();
    expect(await signUp("b@test.local", "tz=Not%2FAZone")).toBeUndefined();
  });
});
