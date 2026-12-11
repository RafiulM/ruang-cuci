import Link from "next/link";
import { WashingMachine } from "lucide-react";
import { siteConfig } from "@/config/site";

export function Brand({ href = "/" }: { href?: string }) {
  return (
    <Link
      href={href}
      className="inline-flex items-center gap-3 rounded-xl text-foreground no-underline"
      aria-label={`${siteConfig.name} — beranda`}
    >
      <span className="grid size-10 shrink-0 place-items-center rounded-xl bg-primary text-primary-foreground">
        <WashingMachine className="size-5" aria-hidden="true" />
      </span>
      <span className="flex flex-col leading-none">
        <span className="font-serif text-2xl font-semibold tracking-tight">
          {siteConfig.name}
        </span>
        <span className="mt-1 text-[11px] font-semibold tracking-[0.08em] text-muted-foreground uppercase">
          Laundry kiloan
        </span>
      </span>
    </Link>
  );
}
