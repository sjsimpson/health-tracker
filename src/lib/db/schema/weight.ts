import { createId } from "@paralleldrive/cuid2";
import {
  date,
  numeric,
  pgTable,
  text,
  timestamp,
  unique,
} from "drizzle-orm/pg-core";

import { user } from "./auth";

export const weightEntries = pgTable(
  "weight_entries",
  {
    id: text("id")
      .primaryKey()
      .$defaultFn(() => createId()),
    userId: text("user_id")
      .notNull()
      .references(() => user.id, { onDelete: "cascade" }),
    weight: numeric("weight", { precision: 5, scale: 1 }).notNull(),
    unit: text("unit").notNull().default("lbs"),
    date: date("date").notNull(),
    createdAt: timestamp("created_at").notNull().defaultNow(),
  },
  (table) => [
    unique("weight_entries_user_date_unique").on(table.userId, table.date),
  ]
);
