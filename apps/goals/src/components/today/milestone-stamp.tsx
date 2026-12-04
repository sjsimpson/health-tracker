"use client";

import { useEffect } from "react";

export type Stamp = { days: number; goal: string; color: string };

export function MilestoneStamp({
  stamp,
  onDone,
}: {
  stamp: Stamp | null;
  onDone: () => void;
}) {
  useEffect(() => {
    if (!stamp) return;
    const timer = setTimeout(onDone, 2600);
    return () => clearTimeout(timer);
  }, [stamp, onDone]);

  if (!stamp) return null;

  return (
    <button
      type="button"
      onClick={onDone}
      aria-label="Dismiss"
      className="fixed inset-0 z-30 grid place-items-center bg-transparent"
    >
      <div
        role="status"
        style={{ "--c": stamp.color } as React.CSSProperties}
        className="animate-stamp bg-card/90 flex -rotate-6 flex-col items-center gap-1 rounded-lg border-[3px] border-(--c) px-6 py-4 text-(--c) shadow-[4px_4px_0_var(--c)]"
      >
        <span className="title-wide text-5xl tracking-[-0.03em]">
          {stamp.days} days
        </span>
        <span className="label-mono text-[11px]">{stamp.goal} streak</span>
      </div>
    </button>
  );
}
