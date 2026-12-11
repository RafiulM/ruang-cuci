import "server-only";
import { desc, eq, ilike, or, sql } from "drizzle-orm";
import { db } from "@/db";
import { customers, orders } from "@/db/schema";
import type {
  CreateCustomerInput,
  ListCustomersInput,
  UpdateCustomerInput,
} from "@/validators/customers";

const fields = {
  id: customers.id,
  name: customers.name,
  phone: customers.phone,
  address: customers.address,
  notes: customers.notes,
  createdAt: customers.createdAt,
};

export async function listCustomers({ q, sort, limit }: ListCustomersInput) {
  const stats = db
    .select({
      customerId: orders.customerId,
      totalOrders: sql<number>`count(${orders.id})::int`.as("total_orders"),
      lastOrderAt: sql<Date | null>`max(${orders.intakeDate})`.as(
        "last_order_at",
      ),
    })
    .from(orders)
    .groupBy(orders.customerId)
    .as("customer_stats");

  const search = q
    ? or(
        ilike(customers.name, `%${q}%`),
        ilike(customers.phone, `%${q}%`),
        ilike(customers.address, `%${q}%`),
      )
    : undefined;

  const rows = await db
    .select({
      ...fields,
      totalOrders: sql<number>`coalesce(${stats.totalOrders}, 0)::int`,
      lastOrderAt: stats.lastOrderAt,
    })
    .from(customers)
    .leftJoin(stats, eq(stats.customerId, customers.id))
    .where(search)
    .orderBy(sort === "name-desc" ? desc(customers.name) : customers.name)
    .limit(limit);

  if (sort !== "orders") return rows;
  return [...rows].sort(
    (a, b) => b.totalOrders - a.totalOrders || a.name.localeCompare(b.name),
  );
}

export async function getCustomer(id: string) {
  const [customer] = await db
    .select(fields)
    .from(customers)
    .where(eq(customers.id, id))
    .limit(1);
  return customer;
}

export async function createCustomer(input: CreateCustomerInput) {
  const [customer] = await db
    .insert(customers)
    .values({
      name: input.name,
      phone: input.phone,
      address: input.address || null,
      notes: input.notes || null,
    })
    .returning(fields);
  return customer;
}

export async function updateCustomer(id: string, input: UpdateCustomerInput) {
  const [customer] = await db
    .update(customers)
    .set({
      ...input,
      address: input.address === undefined ? undefined : input.address || null,
      notes: input.notes === undefined ? undefined : input.notes || null,
    })
    .where(eq(customers.id, id))
    .returning(fields);
  return customer;
}

export async function getCustomerStats() {
  const [row] = await db
    .select({
      totalCustomers: sql<number>`count(*)::int`,
      newThisMonth: sql<number>`count(*) filter (where ${customers.createdAt} >= date_trunc('month', now()))::int`,
    })
    .from(customers);
  return row ?? { totalCustomers: 0, newThisMonth: 0 };
}
