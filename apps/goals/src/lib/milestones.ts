export const STREAK_MILESTONES = [7, 30, 100, 365] as const;

export function streakMilestone(streak: number): number | null {
  return (STREAK_MILESTONES as readonly number[]).includes(streak)
    ? streak
    : null;
}
