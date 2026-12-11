import "server-only";
import { asc, eq, sql } from "drizzle-orm";
import { db } from "@/db";
import { orderItems, orders, services } from "@/db/schema";
import type {
  CreateServiceInput,
  UpdateServiceInput,
} from "@/validators/services";

const fields = {
  id: services.id,
  name: services.name,
  unit: services.unit,
  price: services.price,
  estimatedDays: services.estimatedDays,
  isActive: services.isActive,
  createdAt: services.createdAt,
};

export async function listServices(includeInactive = true) {
  const usage = db
    .select({
      serviceId: orderItems.serviceId,
      monthlyOrders: sql<number>`count(*)::int`.as("monthly_orders"),
    })
    .from(orderItems)
    .innerJoin(orders, eq(orders.id, orderItems.orderId))
    .where(sql`${orders.createdAt} >= date_trunc('month', now())`)
    .groupBy(orderItems.serviceId)
    .as("service_usage");

  const rows = await db
    .select({
      ...fields,
      monthlyOrders: sql<number>`coalesce(${usage.monthlyOrders}, 0)::int`,
    })
    .from(services)
    .leftJoin(usage, eq(usage.serviceId, services.id))
    .where(includeInactive ? undefined : eq(services.isActive, true))
    .orderBy(asc(services.createdAt));
  return rows;
}

export async function getService(id: string) {
  const [service] = await db
    .select(fields)
    .from(services)
    .where(eq(services.id, id))
    .limit(1);
  return service;
}

export async function createService(input: CreateServiceInput) {
  const [service] = await db.insert(services).values(input).returning(fields);
  return service;
}

export async function updateService(id: string, input: UpdateServiceInput) {
  const [service] = await db
    .update(services)
    .set(input)
    .where(eq(services.id, id))
    .returning(fields);
  return service;
}

export async function countActiveServices() {
  const [row] = await db
    .select({
      active: sql<number>`count(*) filter (where ${services.isActive})::int`,
      total: sql<number>`count(*)::int`,
    })
    .from(services);
  return row ?? { active: 0, total: 0 };
}
