import Link from "next/link";

import { Button } from "@repo/ui/components/button";
import { Card } from "@repo/ui/components/card";

export default function NotFound() {
  return (
    <main className="bg-dots grid flex-1 place-items-center px-4 py-16">
      <Card className="w-full max-w-sm gap-3 px-5 py-6">
        <p className="label-mono text-sun">404 · page not found</p>
        <h1 className="title-wide text-3xl">Torn out</h1>
        <p className="text-muted-foreground text-sm">
          This page isn&apos;t in the notebook. It may have moved, or it was
          never written.
        </p>
        <Button
          variant="header"
          className="mt-1 w-fit"
          render={<Link href="/dashboard" />}
        >
          Back to Today
        </Button>
      </Card>
    </main>
  );
}
