"use client";

import { usePathname } from "next/navigation";

import { cn } from "@repo/ui/lib/utils";

export function GoalListPane({ children }: { children: React.ReactNode }) {
  const isIndex = usePathname() === "/goals";
  return (
    <aside
      aria-label="Your goals"
      className={cn(
        isIndex
          ? "order-last xl:sticky xl:top-8 xl:order-none"
          : "hidden xl:sticky xl:top-8 xl:block",
        "[&:not(:has([data-goal-list]))]:hidden"
      )}
    >
      {children}
    </aside>
  );
}
