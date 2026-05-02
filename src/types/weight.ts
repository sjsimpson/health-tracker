import { z } from "zod";

export const logWeightSchema = z.object({
  weight: z.coerce.number().positive().max(1500),
  date: z.string().date(),
});

export const deleteWeightSchema = z.object({
  entryId: z.string(),
});
