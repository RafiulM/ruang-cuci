import type { Metadata } from "next";
import { requireSession } from "@/lib/session";
import { listCustomers } from "@/services/customers.service";
import { listServices } from "@/services/services.service";
import { OrderForm } from "./order-form";

export const metadata: Metadata = { title: "Catat cucian baru" };
export const runtime = "nodejs";

export default async function NewOrderPage({
  searchParams,
}: {
  searchParams: Promise<{ customer?: string }>;
}) {
  await requireSession();
  const params = await searchParams;
  const [customers, services] = await Promise.all([
    listCustomers({ q: "", sort: "name-asc", limit: 200 }),
    listServices(false),
  ]);

  return (
    <OrderForm
      initialCustomerId={
        typeof params.customer === "string" ? params.customer : undefined
      }
      customers={customers.map((customer) => ({
        id: customer.id,
        name: customer.name,
        phone: customer.phone,
        address: customer.address ?? "",
        notes: customer.notes ?? "",
      }))}
      services={services.map((service) => ({
        id: service.id,
        name: service.name,
        unit: service.unit,
        price: service.price,
        estimatedDays: service.estimatedDays,
      }))}
    />
  );
}
