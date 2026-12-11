import type { Metadata } from "next";
import { requireSession } from "@/lib/session";
import { getCustomerStats, listCustomers } from "@/services/customers.service";
import { CustomersClient } from "./customers-client";

export const metadata: Metadata = { title: "Pelanggan" };
export const runtime = "nodejs";

export default async function CustomersPage() {
  await requireSession();
  const [customers, stats] = await Promise.all([
    listCustomers({ q: "", sort: "name-asc", limit: 200 }),
    getCustomerStats(),
  ]);

  return (
    <CustomersClient
      customers={customers.map((customer) => ({
        id: customer.id,
        name: customer.name,
        phone: customer.phone,
        address: customer.address ?? "",
        notes: customer.notes ?? "",
        totalOrders: customer.totalOrders,
        lastOrderAt: customer.lastOrderAt,
        createdAt: customer.createdAt,
      }))}
      stats={stats}
    />
  );
}
