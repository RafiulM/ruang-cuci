import type { ReactNode } from "react";
import Link from "next/link";

export function PageHeading({
  eyebrow,
  title,
  description,
  actions,
  back,
}: {
  eyebrow?: string;
  title: string;
  description?: string;
  actions?: ReactNode;
  back?: { href: string; label: string };
}) {
  return (
    <header className="mb-6 flex flex-col gap-5 sm:flex-row sm:items-end sm:justify-between">
      <div className="flex min-w-0 flex-col gap-2">
        {back ? (
          <Link
            href={back.href}
            className="mb-1 inline-flex w-fit items-center gap-2 rounded-full px-2 py-1 -ml-2 text-sm font-semibold text-muted-foreground transition-colors hover:bg-primary-soft hover:text-primary"
          >
            <span aria-hidden="true">←</span>
            {back.label}
          </Link>
        ) : null}
        {eyebrow ? (
          <span className="inline-flex items-center gap-2 text-[11px] font-bold tracking-[0.08em] text-primary uppercase">
            <span
              className="size-2 rounded-full bg-accent"
              aria-hidden="true"
            />
            {eyebrow}
          </span>
        ) : null}
        <h1 className="font-serif text-3xl font-semibold tracking-tight text-foreground sm:text-4xl">
          {title}
        </h1>
        {description ? (
          <p className="max-w-[640px] text-sm leading-7 text-muted-foreground">
            {description}
          </p>
        ) : null}
      </div>
      {actions ? (
        <div className="flex shrink-0 flex-wrap gap-2">{actions}</div>
      ) : null}
    </header>
  );
}
