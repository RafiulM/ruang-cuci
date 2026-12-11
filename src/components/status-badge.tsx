import { cn } from "cn";
import { STATUS_META, type OrderStatus } from "@/lib/order-status";

const TONE_CLASS = {
  neutral: "bg-secondary text-muted-foreground",
  info: "bg-primary-soft text-primary",
  accent: "bg-accent-soft text-accent-ink",
  success: "bg-success-soft text-success",
  danger: "bg-accent-soft text-accent-ink",
} as const;

export function StatusBadge({
  status,
  className,
  dot = true,
}: {
  status: OrderStatus;
  className?: string;
  dot?: boolean;
}) {
  const meta = STATUS_META[status] ?? STATUS_META.diterima;
  return (
    <span
      className={cn(
        "inline-flex items-center gap-2 rounded-full px-3 py-1 text-xs font-bold whitespace-nowrap",
        TONE_CLASS[meta.tone],
        className,
      )}
    >
      {dot ? (
        <span className="size-1 rounded-full bg-current" aria-hidden="true" />
      ) : null}
      {meta.short}
    </span>
  );
}

export function PaymentBadge({
  status,
  method,
  className,
}: {
  status: string;
  method?: string | null;
  className?: string;
}) {
  const paid = status === "lunas";
  return (
    <span
      className={cn(
        "inline-flex items-center gap-1.5 text-xs font-semibold",
        paid ? "text-success" : "text-accent-ink",
        className,
      )}
    >
      <span aria-hidden="true">{paid ? "✓" : "◷"}</span>
      {paid ? `Lunas${method ? ` · ${method}` : ""}` : "Belum lunas"}
    </span>
  );
}
