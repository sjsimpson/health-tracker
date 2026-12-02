type Result<T> = { ok: true; value: T } | { ok: false };

function dateFormatterFor(timeZone: string): Result<Intl.DateTimeFormat> {
  try {
    return {
      ok: true,
      value: new Intl.DateTimeFormat("en-CA", {
        timeZone,
        year: "numeric",
        month: "2-digit",
        day: "2-digit",
      }),
    };
  } catch {
    return { ok: false };
  }
}

const utcFormatter = new Intl.DateTimeFormat("en-CA", {
  timeZone: "UTC",
  year: "numeric",
  month: "2-digit",
  day: "2-digit",
});

export function todayInTimeZone(
  timeZone: string | null | undefined,
  now: Date = new Date()
): string {
  const formatter = timeZone ? dateFormatterFor(timeZone) : { ok: false as const };
  return (formatter.ok ? formatter.value : utcFormatter).format(now);
}
