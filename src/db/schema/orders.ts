import {
  index,
  integer,
  pgTable,
  text,
  timestamp,
  uuid,
} from "drizzle-orm/pg-core";
import { customers } from "./customers";
import { user } from "./user";

export const orders = pgTable(
  "orders",
  {
    id: uuid("id").defaultRandom().primaryKey(),
    orderCode: text("order_code").notNull().unique(),
    customerId: uuid("customer_id")
      .notNull()
      .references(() => customers.id, { onDelete: "restrict" }),
    staffId: text("staff_id")
      .notNull()
      .references(() => user.id, { onDelete: "restrict" }),
    // diterima | dicuci | dikeringkan | siap_diambil | sudah_diambil | dibatalkan
    status: text("status").notNull().default("diterima"),
    intakeDate: timestamp("intake_date", { withTimezone: true })
      .defaultNow()
      .notNull(),
    estimatedDone: timestamp("estimated_done", { withTimezone: true }),
    completedAt: timestamp("completed_at", { withTimezone: true }),
    totalAmount: integer("total_amount").notNull().default(0),
    // belum_lunas | lunas
    paymentStatus: text("payment_status").notNull().default("belum_lunas"),
    notes: text("notes"),
    createdAt: timestamp("created_at", { withTimezone: true })
      .defaultNow()
      .notNull(),
    updatedAt: timestamp("updated_at", { withTimezone: true })
      .defaultNow()
      .$onUpdate(() => new Date())
      .notNull(),
  },
  (table) => [
    index("orders_status_idx").on(table.status),
    index("orders_created_idx").on(table.createdAt.desc(), table.id.desc()),
    index("orders_customer_idx").on(table.customerId),
  ],
);
