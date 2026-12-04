import { createId } from "@paralleldrive/cuid2";
import { integer, numeric, pgTable, text, timestamp } from "drizzle-orm/pg-core";

import { visibilityEnum } from "./enums";

import { user } from "./auth";

export const userProfiles = pgTable("user_profiles", {
  id: text("id")
    .primaryKey()
    .$defaultFn(() => createId()),
  userId: text("user_id")
    .notNull()
    .unique()
    .references(() => user.id, { onDelete: "cascade" }),
  displayName: text("display_name").notNull(),
  avatarUrl: text("avatar_url"),
  bio: text("bio"),
  timezone: text("timezone").notNull().default("UTC"),
  weightUnit: text("weight_unit").notNull().default("lbs"),
  weekStartsOn: integer("week_starts_on").notNull().default(0),
  goalWeight: numeric("goal_weight", { precision: 6, scale: 1 }),
  weightVisibility: visibilityEnum("weight_visibility").notNull().default("private"),
  createdAt: timestamp("created_at").notNull().defaultNow(),
  updatedAt: timestamp("updated_at").notNull().defaultNow(),
});
