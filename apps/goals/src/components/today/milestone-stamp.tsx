"use client";

import { useEffect } from "react";

export type Stamp = {
  goalId: string;
  days: number;
  goal: string;
  color: string;
};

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
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") onDone();
    };
    window.addEventListener("keydown", onKey);
    return () => {
      clearTimeout(timer);
      window.removeEventListener("keydown", onKey);
    };
  }, [stamp, onDone]);

  const label = stamp ? `${stamp.days}-day ${stamp.goal} streak` : "";

  return (
    <>
      <p role="status" className="sr-only">
        {label}
      </p>
      {stamp && (
        <div className="pointer-events-none fixed inset-0 z-30 grid place-items-center">
          <button
            type="button"
            onClick={onDone}
            aria-label={`${label}. Dismiss`}
            style={{ "--c": stamp.color } as React.CSSProperties}
            className="animate-stamp bg-card/90 pointer-events-auto flex -rotate-6 flex-col items-center gap-1 rounded-lg border-[3px] border-(--c) px-6 py-4 text-(--c) shadow-[4px_4px_0_var(--c)] motion-reduce:animate-none"
          >
            <span className="title-wide text-5xl tracking-[-0.03em]">
              {stamp.days} days
            </span>
            <span className="label-mono text-[11px]">{stamp.goal} streak</span>
          </button>
        </div>
      )}
    </>
  );
}
