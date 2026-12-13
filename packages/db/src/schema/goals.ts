import { createId } from "@paralleldrive/cuid2";
import {
  boolean,
  date,
  index,
  integer,
  numeric,
  pgTable,
  text,
  timestamp,
  unique,
} from "drizzle-orm/pg-core";

import { user } from "./auth";
import { visibilityEnum } from "./enums";

export const goals = pgTable(
  "goals",
  {
    id: text("id")
      .primaryKey()
      .$defaultFn(() => createId()),
    userId: text("user_id")
      .notNull()
      .references(() => user.id, { onDelete: "cascade" }),
    type: text("type").notNull(),
    targetValue: numeric("target_value"),
    targetDirection: text("target_direction"),
    unit: text("unit"),
    daysPerWeek: integer("days_per_week").notNull().default(7),
    isActive: boolean("is_active").notNull().default(true),
    archivedAt: timestamp("archived_at"),
    visibility: visibilityEnum("visibility").notNull().default("private"),
    createdAt: timestamp("created_at").notNull().defaultNow(),
    updatedAt: timestamp("updated_at").notNull().defaultNow(),
  },
  (table) => [index("goals_user_active_idx").on(table.userId, table.isActive)]
);

export const goalEntries = pgTable(
  "goal_entries",
  {
    id: text("id")
      .primaryKey()
      .$defaultFn(() => createId()),
    goalId: text("goal_id")
      .notNull()
      .references(() => goals.id, { onDelete: "cascade" }),
    userId: text("user_id")
      .notNull()
      .references(() => user.id, { onDelete: "cascade" }),
    value: numeric("value"),
    completed: boolean("completed").notNull().default(false),
    date: date("date").notNull(),
    createdAt: timestamp("created_at").notNull().defaultNow(),
  },
  (table) => [
    unique("goal_entries_goal_date_unique").on(table.goalId, table.date),
    index("goal_entries_user_date_idx").on(table.userId, table.date),
  ]
);

export const goalStreaks = pgTable("goal_streaks", {
  id: text("id")
    .primaryKey()
    .$defaultFn(() => createId()),
  goalId: text("goal_id")
    .notNull()
    .unique()
    .references(() => goals.id, { onDelete: "cascade" }),
  currentStreak: integer("current_streak").notNull().default(0),
  longestStreak: integer("longest_streak").notNull().default(0),
  lastCompletedDate: date("last_completed_date"),
  updatedAt: timestamp("updated_at").notNull().defaultNow(),
});
