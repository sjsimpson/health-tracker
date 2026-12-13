"use client";

import Link from "next/link";

import { Button } from "@repo/ui/components/button";
import { Card } from "@repo/ui/components/card";

export default function AppError({
  error,
  reset,
}: {
  error: Error & { digest?: string };
  reset: () => void;
}) {
  return (
    <Card className="mx-auto mt-8 w-full max-w-sm gap-3 px-5 py-6">
      <p className="label-mono text-sun">Something went wrong</p>
      <h1 className="title-wide text-3xl">Ink smudge</h1>
      <p className="text-muted-foreground text-sm">
        This page didn&apos;t load. Your check-ins are safe; try again, and if
        it keeps happening, come back in a bit.
      </p>
      <div className="mt-1 flex gap-2">
        <Button variant="header" onClick={reset}>
          Try again
        </Button>
        <Button variant="ghost" render={<Link href="/dashboard" />}>
          Today
        </Button>
      </div>
      {error.digest && (
        <p className="text-ink-3 font-mono text-[10px]">ref {error.digest}</p>
      )}
    </Card>
  );
}
