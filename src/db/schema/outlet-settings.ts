import { boolean, pgTable, text, timestamp } from "drizzle-orm/pg-core";

export const outletSettings = pgTable("outlet_settings", {
  id: text("id").primaryKey().default("default"),
  name: text("name").notNull().default("Ruang Cuci"),
  address: text("address").notNull().default(""),
  phone: text("phone").notNull().default(""),
  invoiceFooter: text("invoice_footer"),
  openTime: text("open_time").notNull().default("08:00"),
  closeTime: text("close_time").notNull().default("20:00"),
  // Comma-separated day indexes, 0 = Sunday … 6 = Saturday.
  openDays: text("open_days").notNull().default("1,2,3,4,5,6,0"),
  orderPrefix: text("order_prefix").notNull().default("LDY"),
  invoicePrefix: text("invoice_prefix").notNull().default("INV"),
  showPhone: boolean("show_phone").notNull().default(true),
  updatedAt: timestamp("updated_at", { withTimezone: true })
    .defaultNow()
    .$onUpdate(() => new Date())
    .notNull(),
});
