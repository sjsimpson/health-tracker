import { z } from "zod";

export const knownGoalTypes = [
  "Calories",
  "Protein",
  "Steps",
  "Water",
  "Gym",
  "Sleep",
  "Meditation",
  "Reading",
] as const;

export type KnownGoalType = (typeof knownGoalTypes)[number];

export const goalUnitSuggestions: Record<KnownGoalType, string[]> = {
  Calories: ["kcal"],
  Protein: ["g", "oz"],
  Steps: ["steps"],
  Water: ["glasses", "cups", "liters", "oz"],
  Gym: ["minutes", "hours"],
  Sleep: ["hours"],
  Meditation: ["minutes"],
  Reading: ["minutes", "pages"],
};

export const allUnits = [
  "kcal",
  "g",
  "oz",
  "steps",
  "glasses",
  "cups",
  "liters",
  "minutes",
  "hours",
  "pages",
] as const;

export const goalTargetPlaceholders: Record<KnownGoalType, string> = {
  Calories: "2000",
  Protein: "150",
  Steps: "10000",
  Water: "8",
  Gym: "60",
  Sleep: "8",
  Meditation: "15",
  Reading: "30",
};

export const targetDirections = ["over", "under"] as const;
export type TargetDirection = (typeof targetDirections)[number];

export const goalDefaultDirection: Record<KnownGoalType, TargetDirection> = {
  Calories: "under",
  Protein: "over",
  Steps: "over",
  Water: "over",
  Gym: "over",
  Sleep: "over",
  Meditation: "over",
  Reading: "over",
};

export function getDefaultDirection(type: string): TargetDirection {
  if (isKnownGoalType(type)) return goalDefaultDirection[type];
  return "over";
}

export function isCompleted(
  value: number,
  targetValue: number,
  direction: string | null
): boolean {
  return direction === "under" ? value <= targetValue : value >= targetValue;
}

export function entryCompleted(
  value: number | null,
  targetValue: number | null,
  direction: string | null
): boolean {
  if (targetValue === null) return true;
  return value !== null && isCompleted(value, targetValue, direction);
}

export function isKnownGoalType(type: string): type is KnownGoalType {
  return knownGoalTypes.includes(type as KnownGoalType);
}

export function getUnitsForGoalType(type: string): readonly string[] {
  if (isKnownGoalType(type)) return goalUnitSuggestions[type];
  return allUnits;
}

export type SelectOption<T extends string = string> = {
  label: string;
  value: T;
};

export const visibilities = ["private", "public"] as const;

export const visibilityOptions: SelectOption[] = [
  { label: "Private", value: "private" },
  { label: "Public", value: "public" },
];

export const directionOptions: SelectOption<TargetDirection>[] = [
  { label: "At least (≥)", value: "over" },
  { label: "At most (≤)", value: "under" },
];

export const weekStartOptions: SelectOption[] = [
  { label: "Sunday", value: "0" },
  { label: "Monday", value: "1" },
];

export const weightUnitOptions: SelectOption[] = [
  { label: "Pounds (lbs)", value: "lbs" },
  { label: "Kilograms (kg)", value: "kg" },
];

export const createGoalSchema = z.object({
  type: z.string().min(1).max(100),
  targetValue: z.coerce.number().positive().optional(),
  targetDirection: z.enum(targetDirections).optional(),
  unit: z.string().min(1).max(20).optional(),
  daysPerWeek: z.coerce.number().int().min(1).max(7),
  visibility: z.enum(visibilities).default("private"),
});

export const updateGoalSchema = z.object({
  goalId: z.string(),
  targetValue: z.coerce.number().positive().nullable().optional(),
  targetDirection: z.enum(targetDirections).nullable().optional(),
  unit: z.string().max(20).nullable().optional(),
  daysPerWeek: z.coerce.number().int().min(1).max(7).optional(),
  visibility: z.enum(visibilities).optional(),
  isActive: z.boolean().optional(),
});

export const replaceGoalSchema = updateGoalSchema.omit({ isActive: true });

export const checkInSchema = z.object({
  goalId: z.string(),
  date: z.string().date(),
  value: z.coerce.number().min(0).optional(),
  checked: z.boolean().optional(),
});

export const undoCheckInSchema = z.object({
  goalId: z.string(),
  date: z.string().date(),
});

export const deleteGoalSchema = z.object({
  goalId: z.string(),
});
