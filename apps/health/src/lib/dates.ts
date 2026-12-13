import { format, getISOWeek, parseISO } from "date-fns";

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

export function formatDateLine(date: string): string {
  const day = parseISO(date);
  return `${format(day, "EEE dd MMM")} · WK ${getISOWeek(day)}`.toUpperCase();
}
