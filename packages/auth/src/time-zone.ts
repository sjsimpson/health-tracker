export const TIME_ZONE_COOKIE = "tz";

export function timeZoneFromCookie(cookieHeader: string | null | undefined) {
  const raw = cookieHeader
    ?.split(";")
    .map((part) => part.trim())
    .find((part) => part.startsWith(`${TIME_ZONE_COOKIE}=`))
    ?.slice(TIME_ZONE_COOKIE.length + 1);
  if (!raw) return null;
  try {
    const zone = decodeURIComponent(raw);
    new Intl.DateTimeFormat("en-US", { timeZone: zone });
    return zone;
  } catch {
    return null;
  }
}
