"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";

import {
  CalendarBlank,
  ListChecks,
  UserCircle,
  UsersThree,
} from "@phosphor-icons/react";

import { cn } from "@repo/ui/lib/utils";

const tabs = [
  { title: "Today", href: "/dashboard", icon: CalendarBlank },
  { title: "Goals", href: "/goals", icon: ListChecks },
  { title: "Friends", href: "/friends", icon: UsersThree },
  {
    title: "You",
    href: "/profile",
    icon: UserCircle,
    also: ["/settings", "/weight"],
  },
];

export function activeTabHref(pathname: string) {
  return tabs.find((tab) =>
    [tab.href, ...(tab.also ?? [])].some(
      (href) => pathname === href || pathname.startsWith(`${href}/`)
    )
  )?.href;
}

export function AppNav() {
  const active = activeTabHref(usePathname());

  return (
    <>
      <header className="border-rule bg-background sticky top-0 z-20 hidden border-b-[1.5px] md:block">
        <nav className="mx-auto flex max-w-3xl items-center gap-6 px-6 py-3">
          <Link href="/dashboard" className="title-wide mr-auto text-lg">
            Fremo Goals
          </Link>
          {tabs.map((tab) => (
            <Link
              key={tab.href}
              href={tab.href}
              aria-current={active === tab.href ? "page" : undefined}
              className={cn(
                "text-muted-foreground hover:text-foreground decoration-sun text-sm font-semibold decoration-2 underline-offset-8 transition-colors",
                active === tab.href && "text-foreground underline"
              )}
            >
              {tab.title}
            </Link>
          ))}
        </nav>
      </header>
      <nav className="border-rule bg-background fixed inset-x-0 bottom-0 z-20 grid grid-cols-4 border-t-[1.5px] px-1.5 pt-2 pb-[max(1rem,env(safe-area-inset-bottom))] md:hidden">
        {tabs.map((tab) => (
          <Link
            key={tab.href}
            href={tab.href}
            aria-current={active === tab.href ? "page" : undefined}
            className={cn(
              "text-ink-3 touch-target relative flex flex-col items-center gap-0.5 text-[10px] font-semibold",
              active === tab.href && "text-foreground [&_svg]:text-sun"
            )}
          >
            <tab.icon
              className="size-5"
              weight={active === tab.href ? "bold" : "regular"}
            />
            {tab.title}
          </Link>
        ))}
      </nav>
    </>
  );
}
