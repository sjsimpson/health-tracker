"use client";

import { useEffect } from "react";
import { useRouter } from "next/navigation";

import { todayInTimeZone } from "@/lib/dates";

export function DayRollover({
  today,
  timeZone,
}: {
  today: string;
  timeZone: string;
}) {
  const router = useRouter();

  useEffect(() => {
    function refreshIfStale() {
      if (todayInTimeZone(timeZone) !== today) router.refresh();
    }
    const interval = setInterval(refreshIfStale, 60_000);
    window.addEventListener("focus", refreshIfStale);
    window.addEventListener("pageshow", refreshIfStale);
    document.addEventListener("visibilitychange", refreshIfStale);
    return () => {
      clearInterval(interval);
      window.removeEventListener("focus", refreshIfStale);
      window.removeEventListener("pageshow", refreshIfStale);
      document.removeEventListener("visibilitychange", refreshIfStale);
    };
  }, [today, timeZone, router]);

  return null;
}
