import { format, parseISO } from "date-fns";

import { weekNumber, type WeekStart } from "@/lib/week";

type Result<T> = { ok: true; value: T } | { ok: false };

const formatters = new Map<string, Intl.DateTimeFormat>();

function dateFormatterFor(timeZone: string): Result<Intl.DateTimeFormat> {
  const cached = formatters.get(timeZone);
  if (cached) return { ok: true, value: cached };
  try {
    const formatter = new Intl.DateTimeFormat("en-CA", {
      timeZone,
      year: "numeric",
      month: "2-digit",
      day: "2-digit",
    });
    formatters.set(timeZone, formatter);
    return { ok: true, value: formatter };
  } catch {
    return { ok: false };
  }
}

export function todayInTimeZone(
  timeZone: string | null | undefined,
  now: Date = new Date()
): string {
  const formatter = dateFormatterFor(timeZone || "UTC");
  return formatter.ok
    ? formatter.value.format(now)
    : todayInTimeZone("UTC", now);
}

export function formatDateLine(date: string, weekStartsOn: WeekStart): string {
  const day = format(parseISO(date), "EEE dd MMM");
  return `${day} · WK ${weekNumber(date, weekStartsOn)}`.toUpperCase();
}
