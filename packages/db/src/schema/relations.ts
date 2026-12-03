import { relations } from "drizzle-orm";

import { user } from "./auth";
import { friendships } from "./friends";
import { goalEntries, goals, goalStreaks } from "./goals";
import { userProfiles } from "./profiles";
import { weightEntries } from "./weight";

export const userRelations = relations(user, ({ one, many }) => ({
  profile: one(userProfiles, {
    fields: [user.id],
    references: [userProfiles.userId],
  }),
  goals: many(goals),
  goalEntries: many(goalEntries),
  weightEntries: many(weightEntries),
  sentFriendRequests: many(friendships, { relationName: "requester" }),
  receivedFriendRequests: many(friendships, { relationName: "addressee" }),
}));

export const userProfileRelations = relations(userProfiles, ({ one }) => ({
  user: one(user, {
    fields: [userProfiles.userId],
    references: [user.id],
  }),
}));

export const goalsRelations = relations(goals, ({ one, many }) => ({
  user: one(user, {
    fields: [goals.userId],
    references: [user.id],
  }),
  entries: many(goalEntries),
  streak: one(goalStreaks, {
    fields: [goals.id],
    references: [goalStreaks.goalId],
  }),
}));

export const goalEntriesRelations = relations(goalEntries, ({ one }) => ({
  goal: one(goals, {
    fields: [goalEntries.goalId],
    references: [goals.id],
  }),
  user: one(user, {
    fields: [goalEntries.userId],
    references: [user.id],
  }),
}));

export const goalStreaksRelations = relations(goalStreaks, ({ one }) => ({
  goal: one(goals, {
    fields: [goalStreaks.goalId],
    references: [goals.id],
  }),
}));

export const weightEntriesRelations = relations(weightEntries, ({ one }) => ({
  user: one(user, {
    fields: [weightEntries.userId],
    references: [user.id],
  }),
}));

export const friendshipsRelations = relations(friendships, ({ one }) => ({
  requester: one(user, {
    fields: [friendships.requesterId],
    references: [user.id],
    relationName: "requester",
  }),
  addressee: one(user, {
    fields: [friendships.addresseeId],
    references: [user.id],
    relationName: "addressee",
  }),
}));
