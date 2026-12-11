import starter from "../../starter.config.json";

// Shared identity for metadata, auth cookies, and app links.
export const siteConfig = {
  id: starter.id,
  name: "Ruang Cuci",
  description:
    "Laundry kiloan dengan status pesanan yang jelas, invoice otomatis, dan halaman lacak untuk pelanggan.",
  homePath: "/dashboard",
} as const;
