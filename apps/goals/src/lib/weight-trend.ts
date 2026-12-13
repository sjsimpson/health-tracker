import { differenceInCalendarDays, parseISO } from "date-fns";

export type WeightTrend = "up" | "down" | "steady";

const STEADY_WITHIN = 0.5;

export function weightTrend(
  entries: { date: string; weight: number }[],
  today: string
): WeightTrend | null {
  const recent: number[] = [];
  const prior: number[] = [];
  for (const e of entries) {
    const age = differenceInCalendarDays(parseISO(today), parseISO(e.date));
    if (age >= 0 && age < 7) recent.push(e.weight);
    else if (age >= 7 && age < 14) prior.push(e.weight);
  }
  if (recent.length === 0 || prior.length === 0) return null;
  const avg = (xs: number[]) => xs.reduce((a, b) => a + b, 0) / xs.length;
  const change = avg(recent) - avg(prior);
  if (Math.abs(change) < STEADY_WITHIN) return "steady";
  return change > 0 ? "up" : "down";
}
