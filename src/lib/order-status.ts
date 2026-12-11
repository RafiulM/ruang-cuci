export const ORDER_STATUSES = [
  "diterima",
  "dicuci",
  "dikeringkan",
  "siap_diambil",
  "sudah_diambil",
  "dibatalkan",
] as const;

export type OrderStatus = (typeof ORDER_STATUSES)[number];

export const ACTIVE_STATUSES: OrderStatus[] = [
  "diterima",
  "dicuci",
  "dikeringkan",
  "siap_diambil",
];

export const STATUS_FLOW: OrderStatus[] = [
  "diterima",
  "dicuci",
  "dikeringkan",
  "siap_diambil",
  "sudah_diambil",
];

export const STATUS_META: Record<
  OrderStatus,
  {
    label: string;
    short: string;
    tone: "neutral" | "info" | "accent" | "success" | "danger";
  }
> = {
  diterima: { label: "Diterima", short: "Diterima", tone: "neutral" },
  dicuci: { label: "Dicuci", short: "Dicuci", tone: "info" },
  dikeringkan: {
    label: "Dikeringkan / disetrika",
    short: "Disetrika",
    tone: "accent",
  },
  siap_diambil: {
    label: "Siap diambil",
    short: "Siap diambil",
    tone: "success",
  },
  sudah_diambil: {
    label: "Sudah diambil",
    short: "Sudah diambil",
    tone: "success",
  },
  dibatalkan: { label: "Dibatalkan", short: "Dibatalkan", tone: "danger" },
};

export const NEXT_STATUS: Partial<Record<OrderStatus, OrderStatus>> = {
  diterima: "dicuci",
  dicuci: "dikeringkan",
  dikeringkan: "siap_diambil",
  siap_diambil: "sudah_diambil",
};

export const NEXT_ACTION_LABEL: Partial<Record<OrderStatus, string>> = {
  diterima: "Mulai cuci",
  dicuci: "Ke setrika",
  dikeringkan: "Siap diambil",
  siap_diambil: "Sudah diambil",
};

export const CANCELLABLE_STATUSES: OrderStatus[] = [
  "diterima",
  "dicuci",
  "dikeringkan",
];

export const PAYMENT_METHODS = ["tunai", "transfer"] as const;
export type PaymentMethod = (typeof PAYMENT_METHODS)[number];

export const PAYMENT_METHOD_LABEL: Record<PaymentMethod, string> = {
  tunai: "Tunai",
  transfer: "Transfer",
};

export function isOrderStatus(value: string): value is OrderStatus {
  return (ORDER_STATUSES as readonly string[]).includes(value);
}
