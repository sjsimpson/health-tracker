import { createSafeActionClient } from "next-safe-action";

import { requireSession } from "@/lib/session";

export const actionClient = createSafeActionClient();

export const authedAction = actionClient.use(async ({ next }) => {
  const session = await requireSession();
  return next({ ctx: { userId: session.user.id, session } });
});
