import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { getOrderDetail } from "@/services/orders.service";
import { getOutletSettings } from "@/services/outlet.service";
import { requireSession } from "@/lib/session";
import { orderIdSchema } from "@/validators/orders";
import { OrderDetailClient } from "./order-detail-client";

export const metadata: Metadata = { title: "Detail pesanan" };
export const runtime = "nodejs";

export default async function OrderDetailPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  await requireSession();
  const { id } = await params;
  const parsed = orderIdSchema.safeParse(id);
  if (!parsed.success) notFound();

  const [order, outlet] = await Promise.all([
    getOrderDetail(parsed.data),
    getOutletSettings(),
  ]);
  if (!order) notFound();

  return (
    <OrderDetailClient
      order={order}
      outlet={{
        name: outlet.name,
        address: outlet.address,
        phone: outlet.phone,
        invoiceFooter: outlet.invoiceFooter ?? "",
        showPhone: outlet.showPhone,
      }}
    />
  );
}
