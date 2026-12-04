import Link from "next/link";

import { CaretLeft } from "@phosphor-icons/react/dist/ssr";

export function BackLink({ href, label }: { href: string; label: string }) {
  return (
    <Link
      href={href}
      className="touch-target text-brand relative inline-flex w-fit items-center gap-0.5 py-1 pr-1.5 text-sm font-semibold"
    >
      <CaretLeft weight="bold" className="size-4" />
      {label}
    </Link>
  );
}
