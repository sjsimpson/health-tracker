"use client";

import Link from "next/link";

import { Button } from "@repo/ui/components/button";
import { Card } from "@repo/ui/components/card";

export default function AuthError({
  error,
  reset,
}: {
  error: Error & { digest?: string };
  reset: () => void;
}) {
  return (
    <Card className="mx-auto mt-8 w-full max-w-sm gap-3 px-5 py-6">
      <p className="label-mono text-sun">Sign-in trouble</p>
      <h1 className="title-wide text-3xl">Locked drawer</h1>
      <p className="text-muted-foreground text-sm">
        We couldn&apos;t sign you in just now. Try again, or head back to the
        start.
      </p>
      <div className="mt-1 flex gap-2">
        <Button variant="header" onClick={reset}>
          Try again
        </Button>
        <Button variant="ghost" render={<Link href="/" />}>
          Home
        </Button>
      </div>
      {error.digest && (
        <p className="text-ink-3 font-mono text-[10px]">ref {error.digest}</p>
      )}
    </Card>
  );
}
