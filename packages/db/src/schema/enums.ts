import { pgEnum } from "drizzle-orm/pg-core";


export const visibilityEnum = pgEnum("visibility", [
  "private",
  "public",
]);

export const friendshipStatusEnum = pgEnum("friendship_status", [
  "pending",
  "accepted",
  "rejected",
  "blocked",
]);
