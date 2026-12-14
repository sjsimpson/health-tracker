import { betterAuth } from "better-auth";
import { drizzleAdapter } from "better-auth/adapters/drizzle";

import { db } from "@repo/db";
import * as schema from "@repo/db/schema";

import { timeZoneFromCookie } from "./time-zone";

export const auth = betterAuth({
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
  trustedOrigins: process.env.AUTH_TRUSTED_ORIGINS?.split(","),
  advanced: process.env.AUTH_COOKIE_DOMAIN
    ? {
        crossSubDomainCookies: {
          enabled: true,
          domain: process.env.AUTH_COOKIE_DOMAIN,
        },
      }
    : undefined,
  socialProviders: {
    google: {
      clientId: process.env.GOOGLE_CLIENT_ID!,
      clientSecret: process.env.GOOGLE_CLIENT_SECRET!,
    },
  },
});
