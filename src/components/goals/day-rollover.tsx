"use client";

import { useEffect, useRef } from "react";
import { useRouter } from "next/navigation";

import { todayInTimeZone } from "@/lib/dates";

export function DayRollover({ timeZone }: { timeZone: string }) {
  const router = useRouter();
  const lastSeenDay = useRef<string | null>(null);

  useEffect(() => {
    lastSeenDay.current ??= todayInTimeZone(timeZone);

    function refreshOnNewDay() {
      const day = todayInTimeZone(timeZone);
      if (day === lastSeenDay.current) return;
      lastSeenDay.current = day;
      router.refresh();
    }

    const interval = setInterval(refreshOnNewDay, 1_000);
    window.addEventListener("focus", refreshOnNewDay);
    window.addEventListener("pageshow", refreshOnNewDay);
    document.addEventListener("visibilitychange", refreshOnNewDay);
    return () => {
      clearInterval(interval);
      window.removeEventListener("focus", refreshOnNewDay);
      window.removeEventListener("pageshow", refreshOnNewDay);
      document.removeEventListener("visibilitychange", refreshOnNewDay);
    };
  }, [timeZone, router]);

  return null;
}
