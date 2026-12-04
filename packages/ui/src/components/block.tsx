import { cn } from "@repo/ui/lib/utils";

type BlockState =
  | "empty"
  | "on"
  | "half"
  | "future"
  | "none"
  | "paused"
  | "start"
  | "end";

const stateClasses: Record<BlockState, string> = {
  empty: "",
  on: "border-(--c) bg-(--c) text-white/85",
  half: "border-(--c) bg-[color-mix(in_oklab,var(--c)_30%,var(--card))]",
  future: "border-dashed bg-transparent",
  none: "border-transparent bg-transparent",
  paused:
    "border-ink-3 bg-[repeating-linear-gradient(135deg,transparent_0_3px,var(--ink-3)_3px_4px)]",
  start: "border-transparent bg-transparent text-(--c) after:content-['▸']",
  end: "border-transparent bg-transparent text-ink-3 after:content-['×']",
};

function Block({
  state = "empty",
  today = false,
  color,
  className,
  style,
  ...props
}: React.ComponentProps<"span"> & {
  state?: BlockState;
  today?: boolean;
  color?: string;
}) {
  return (
    <span
      data-slot="block"
      data-state={state}
      data-today={today || undefined}
      style={
        { ...(color && { "--c": color }), ...style } as React.CSSProperties
      }
      className={cn(
        "border-border bg-card grid size-[22px] shrink-0 place-items-center rounded-sm border-[1.25px] text-[11px] leading-none transition-[background-color,border-color,scale] duration-200",
        stateClasses[state],
        today && "border-foreground border-[1.75px]",
        className
      )}
      {...props}
    />
  );
}

export { Block, type BlockState };
