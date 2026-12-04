import { createSafeActionClient } from "next-safe-action";
import { headers } from "next/headers";

import { auth } from "@repo/auth";

export const actionClient = createSafeActionClient();

export const authedAction = actionClient.use(async ({ next }) => {
  const session = await auth.api.getSession({ headers: await headers() });

  if (!session) {
    throw new Error("Unauthorized");
  }

  return next({ ctx: { userId: session.user.id, session } });
});
