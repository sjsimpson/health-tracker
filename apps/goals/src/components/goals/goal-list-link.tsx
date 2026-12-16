"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";

export function GoalListLink({
  href,
  className,
  children,
}: {
  href: string;
  className: string;
  children: React.ReactNode;
}) {
  const pathname = usePathname();
  return (
    <Link
      href={href}
      aria-current={pathname === href ? "page" : undefined}
      className={className}
    >
      {children}
    </Link>
  );
}

export function GoalListPane({ children }: { children: React.ReactNode }) {
  const isIndex = usePathname() === "/goals";
  return (
    <aside
      aria-label="Your goals"
      className={
        isIndex
          ? "order-last xl:sticky xl:top-8 xl:order-none"
          : "hidden xl:sticky xl:top-8 xl:block"
      }
    >
      {children}
    </aside>
  );
}
