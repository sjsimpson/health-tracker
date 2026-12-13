import { cn } from "@repo/ui/lib/utils";

function PageHeader({
  eyebrow,
  title,
  back,
  actions,
  className,
}: {
  eyebrow?: React.ReactNode;
  title: React.ReactNode;
  back?: React.ReactNode;
  actions?: React.ReactNode;
  className?: string;
}) {
  return (
    <header
      data-slot="page-header"
      className={cn("flex flex-col gap-1.5", className)}
    >
      {back}
      <div className="flex items-end justify-between gap-2">
        <div className="flex min-w-0 flex-col gap-1.5">
          {eyebrow && (
            <p className="label-mono text-muted-foreground">{eyebrow}</p>
          )}
          <h1 className="title-wide text-3xl break-words">{title}</h1>
        </div>
        {actions && (
          <div className="flex shrink-0 items-center gap-2">{actions}</div>
        )}
      </div>
    </header>
  );
}

export { PageHeader };
