import "server-only";
import { and, count, eq, inArray, sql } from "drizzle-orm";
import { db } from "@/db";
import { customers, orders, services } from "@/db/schema";
import { ACTIVE_STATUSES } from "@/lib/order-status";

export async function getNavigationCounts() {
  const [active, ready, customerCount, serviceCount] = await Promise.all([
    db
      .select({ value: count() })
      .from(orders)
      .where(inArray(orders.status, ACTIVE_STATUSES)),
    db
      .select({ value: count() })
      .from(orders)
      .where(eq(orders.status, "siap_diambil")),
    db.select({ value: count() }).from(customers),
    db
      .select({ value: count() })
      .from(services)
      .where(eq(services.isActive, true)),
  ]);
  return {
    activeOrders: Number(active[0]?.value ?? 0),
    readyOrders: Number(ready[0]?.value ?? 0),
    customers: Number(customerCount[0]?.value ?? 0),
    services: Number(serviceCount[0]?.value ?? 0),
  };
}

export async function getOutstandingTotal() {
  const [row] = await db
    .select({
      value: sql<number>`coalesce(sum(${orders.totalAmount}), 0)::int`,
    })
    .from(orders)
    .where(
      and(
        inArray(orders.status, ACTIVE_STATUSES),
        eq(orders.paymentStatus, "belum_lunas"),
      ),
    );
  return row?.value ?? 0;
}
