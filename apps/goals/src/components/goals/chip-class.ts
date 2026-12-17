import { cn } from "@repo/ui/lib/utils";

export function chipClass(done: boolean) {
  return cn(
    "ease-snap inline-flex min-h-9 items-center gap-2 rounded-md px-3 text-[13px] font-semibold transition-transform active:scale-[0.97]",
    done
      ? "border border-[color-mix(in_oklab,var(--done)_35%,var(--card))] bg-[color-mix(in_oklab,var(--done)_12%,var(--card))] text-[color-mix(in_oklab,var(--done)_70%,black)]"
      : "border-rule bg-card hover:bg-muted border-[1.5px]"
  );
}
