import { z } from "zod";

import { visibilities } from "./index";

export const updateProfileSchema = z.object({
  displayName: z.string().min(1).max(100),
  bio: z.string().max(500).optional(),
  timezone: z.string().optional(),
  weightUnit: z.enum(["lbs", "kg"]).optional(),
  weekStartsOn: z.coerce.number().int().min(0).max(6).optional(),
  goalWeight: z.coerce.number().positive().nullable().optional(),
  weightVisibility: z.enum(visibilities).optional(),
});

export const sendFriendRequestSchema = z.object({
  addresseeId: z.string(),
});

export const respondFriendRequestSchema = z.object({
  friendshipId: z.string(),
  action: z.enum(["accepted", "rejected"]),
});

export const removeFriendSchema = z.object({
  friendshipId: z.string(),
});

export const searchUsersSchema = z.object({
  query: z.string().min(1).max(100),
});
