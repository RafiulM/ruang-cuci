import type { LucideIcon } from "lucide-react";
import { cn } from "cn";

export function StatCard({
  label,
  value,
  note,
  icon: Icon,
  accent = false,
}: {
  label: string;
  value: string | number;
  note?: React.ReactNode;
  icon: LucideIcon;
  accent?: boolean;
}) {
  return (
    <article
      className={cn(
        "flex flex-col gap-2 rounded-2xl border p-4",
        accent
          ? "border-primary bg-primary text-primary-foreground"
          : "border-border bg-card",
      )}
    >
      <div className="flex items-start justify-between gap-2">
        <span
          className={cn(
            "text-xs font-semibold leading-5",
            accent ? "text-primary-foreground/75" : "text-muted-foreground",
          )}
        >
          {label}
        </span>
        <span
          className={cn(
            "grid size-8 shrink-0 place-items-center rounded-xl",
            accent
              ? "bg-primary-foreground/12 text-primary-foreground"
              : "bg-secondary text-primary",
          )}
        >
          <Icon className="size-4" aria-hidden="true" />
        </span>
      </div>
      <span
        className={cn(
          "font-serif text-xl font-semibold leading-tight tracking-tight sm:text-2xl xl:text-3xl",
          accent ? "text-primary-foreground" : "text-foreground",
        )}
      >
        {value}
      </span>
      {note ? (
        <span
          className={cn(
            "text-xs leading-5",
            accent ? "text-primary-foreground/75" : "text-muted-foreground",
          )}
        >
          {note}
        </span>
      ) : null}
    </article>
  );
}
