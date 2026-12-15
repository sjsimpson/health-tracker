import { betterAuth } from "better-auth";
import { drizzleAdapter } from "better-auth/adapters/drizzle";

import { db } from "@repo/db";
import * as schema from "@repo/db/schema";

import { timeZoneFromCookie } from "./time-zone";

const env = process.env;

export const auth = betterAuth({
  secret: env.FREMO_AUTH_SECRET ?? env.BETTER_AUTH_SECRET,
  baseURL: env.FREMO_AUTH_URL ?? env.BETTER_AUTH_URL,
  database: drizzleAdapter(db, {
    provider: "pg",
    schema,
  }),
  emailAndPassword: {
    enabled: true,
  },
  databaseHooks: {
    user: {
      create: {
        after: async (user, ctx) => {
          const timezone = timeZoneFromCookie(ctx?.headers?.get("cookie"));
          if (!timezone) return;
          await db
            .insert(schema.userProfiles)
            .values({ userId: user.id, displayName: user.name, timezone })
            .onConflictDoNothing();
        },
      },
    },
  },
  trustedOrigins: env.FREMO_AUTH_TRUSTED_ORIGINS?.split(","),
  advanced: env.FREMO_AUTH_COOKIE_DOMAIN
    ? {
        crossSubDomainCookies: {
          enabled: true,
          domain: env.FREMO_AUTH_COOKIE_DOMAIN,
        },
      }
    : undefined,
  socialProviders: {
    google: {
      clientId: (env.FREMO_GOOGLE_CLIENT_ID ?? env.GOOGLE_CLIENT_ID)!,
      clientSecret: (env.FREMO_GOOGLE_CLIENT_SECRET ??
        env.GOOGLE_CLIENT_SECRET)!,
    },
  },
});
