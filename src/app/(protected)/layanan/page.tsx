import type { Metadata } from "next";
import { requireSession } from "@/lib/session";
import { listServices } from "@/services/services.service";
import { ServicesClient } from "./services-client";

export const metadata: Metadata = { title: "Layanan & tarif" };
export const runtime = "nodejs";

export default async function ServicesPage() {
  await requireSession();
  const services = await listServices(true);
  return (
    <ServicesClient
      services={services.map((service) => ({
        id: service.id,
        name: service.name,
        unit: service.unit,
        price: service.price,
        estimatedDays: service.estimatedDays,
        isActive: service.isActive,
        monthlyOrders: service.monthlyOrders,
      }))}
    />
  );
}
