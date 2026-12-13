"use client";

import { useEffect } from "react";

import { TIME_ZONE_COOKIE } from "@repo/auth/time-zone";

export function TimeZoneCookie() {
  useEffect(() => {
    const zone = Intl.DateTimeFormat().resolvedOptions().timeZone;
    document.cookie = `${TIME_ZONE_COOKIE}=${encodeURIComponent(zone)}; path=/; max-age=86400; samesite=lax`;
  }, []);
  return null;
}
