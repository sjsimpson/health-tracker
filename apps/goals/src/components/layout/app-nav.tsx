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

import { initials } from "@/lib/initials";

const groups = ["Track", "People"] as const;

const tabs: {
  title: string;
  href: string;
  icon: typeof CalendarBlank;
  group: (typeof groups)[number];
  also?: string[];
}[] = [
  { title: "Today", href: "/dashboard", icon: CalendarBlank, group: "Track" },
  { title: "Goals", href: "/goals", icon: ListChecks, group: "Track" },
  { title: "Friends", href: "/friends", icon: UsersThree, group: "People" },
  {
    title: "You",
    href: "/profile",
    icon: UserCircle,
    group: "People",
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

export function AppNav({ userName }: { userName: string }) {
  const active = activeTabHref(usePathname());

  return (
    <>
      <aside className="border-rule bg-muted sticky top-0 z-20 hidden h-svh w-[220px] shrink-0 flex-col border-r-[1.5px] pt-7 pb-6 md:flex">
        <Link href="/dashboard" className="title-wide px-5 pb-5 text-lg">
          Fremo
          <br />
          Goals
        </Link>
        <nav aria-label="Main" className="flex flex-col">
          {groups.map((group) => (
            <div key={group} className="flex flex-col">
              <p className="label-mono text-ink-3 px-5 pt-4 pb-1.5 text-[10px]">
                {group}
              </p>
              {tabs
                .filter((tab) => tab.group === group)
                .map((tab) => {
                  const isActive = active === tab.href;
                  return (
                    <Link
                      key={tab.href}
                      href={tab.href}
                      aria-current={isActive ? "page" : undefined}
                      className={cn(
                        "flex h-10 items-center gap-3 text-[14.5px] font-semibold transition-colors",
                        isActive
                          ? "border-rule bg-background text-foreground relative z-10 -mr-[1.5px] ml-3 border-[1.5px] border-r-0 pl-5 font-bold"
                          : "text-ink-3 hover:text-foreground pl-8"
                      )}
                    >
                      <tab.icon
                        aria-hidden
                        className="size-5 shrink-0"
                        weight={isActive ? "fill" : "regular"}
                      />
                      {tab.title}
                    </Link>
                  );
                })}
            </div>
          ))}
        </nav>
        <Link
          href="/profile"
          className="border-border hover:text-sun mx-5 mt-auto flex items-center gap-2.5 border-t pt-4 transition-colors"
        >
          <span className="bg-rule text-background grid size-[30px] shrink-0 place-items-center rounded-[4px] text-xs font-bold">
            {initials(userName)}
          </span>
          <span className="truncate text-[13.5px] font-semibold">
            {userName}
          </span>
        </Link>
      </aside>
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
