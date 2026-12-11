import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { ArrowLeft, Store } from "lucide-react";
import { PrintButton } from "@/components/print-button";
import { StatusBadge } from "@/components/status-badge";
import {
  formatDate,
  formatDateTime,
  formatQty,
  formatRupiah,
  phoneForDisplay,
} from "@/lib/format";
import { requireSession } from "@/lib/session";
import { getOrderDetail } from "@/services/orders.service";
import { getOutletSettings } from "@/services/outlet.service";
import { orderIdSchema } from "@/validators/orders";

export const metadata: Metadata = { title: "Invoice" };
export const runtime = "nodejs";

export default async function InvoicePage({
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

  const paid =
    order.invoice?.paymentStatus === "lunas" || order.paymentStatus === "lunas";
  const method = order.payments[0]?.method;

  return (
    <div className="min-h-screen bg-background print:bg-white">
      <div className="mx-auto w-full max-w-[760px] px-4 py-6 print:max-w-none print:p-0">
        <div className="mb-4 flex flex-wrap items-center justify-between gap-3 print:hidden">
          <Link
            href={`/pesanan/${order.id}`}
            className="inline-flex items-center gap-2 rounded-full px-3 py-2 text-sm font-semibold text-muted-foreground hover:bg-primary-soft hover:text-primary"
          >
            <ArrowLeft className="size-4" aria-hidden="true" />
            Kembali ke detail pesanan
          </Link>
          <PrintButton />
        </div>

        <article className="overflow-hidden rounded-[20px] border bg-card shadow-card print:rounded-none print:border-0 print:shadow-none">
          <header className="flex flex-col gap-4 bg-primary px-6 py-6 text-primary-foreground sm:flex-row sm:items-start sm:justify-between print:bg-white print:text-foreground print:border-b">
            <div className="flex items-start gap-3">
              <span className="grid size-10 place-items-center rounded-xl bg-primary-foreground/12 print:bg-primary print:text-white">
                <Store className="size-5" aria-hidden="true" />
              </span>
              <div>
                <h1 className="font-serif text-2xl font-semibold tracking-tight">
                  {outlet.name}
                </h1>
                <p className="mt-1 text-xs leading-6 text-primary-foreground/75 print:text-muted-foreground">
                  {outlet.address}
                  <br />
                  {outlet.phone} · Buka {outlet.openTime.replace(":", ".")}–
                  {outlet.closeTime.replace(":", ".")}
                </p>
              </div>
            </div>
            <div className="text-left sm:text-right">
              <span className="text-[11px] font-bold tracking-[0.08em] text-primary-foreground/70 uppercase print:text-muted-foreground">
                Invoice
              </span>
              <p className="mt-1 font-serif text-2xl font-semibold tracking-tight">
                {order.invoice?.invoiceNumber ?? "—"}
              </p>
              <p className="mt-1 text-xs text-primary-foreground/70 print:text-muted-foreground">
                {order.invoice
                  ? formatDate(order.invoice.issuedAt)
                  : formatDate(order.intakeDate)}
              </p>
            </div>
          </header>

          <div className="flex flex-col gap-6 px-6 py-6">
            <div className="grid gap-5 sm:grid-cols-2">
              <div>
                <span className="text-[11px] font-bold tracking-[0.08em] text-muted-foreground uppercase">
                  Ditagihkan kepada
                </span>
                <p className="mt-2 text-sm font-bold">{order.customer.name}</p>
                <p className="mt-1 text-xs leading-6 text-muted-foreground">
                  {phoneForDisplay(order.customer.phone)}
                  {order.customer.address ? (
                    <>
                      <br />
                      {order.customer.address}
                    </>
                  ) : null}
                </p>
              </div>
              <div className="sm:text-right">
                <span className="text-[11px] font-bold tracking-[0.08em] text-muted-foreground uppercase">
                  Detail pesanan
                </span>
                <p className="mt-2 text-sm font-bold">{order.orderCode}</p>
                <p className="mt-1 text-xs leading-6 text-muted-foreground">
                  Masuk {formatDateTime(order.intakeDate)}
                  <br />
                  Estimasi{" "}
                  {order.estimatedDone
                    ? formatDateTime(order.estimatedDone)
                    : "menyusul"}
                </p>
                <div className="mt-2 flex sm:justify-end">
                  <StatusBadge status={order.status} />
                </div>
              </div>
            </div>

            <div className="overflow-hidden rounded-xl border">
              <table className="w-full border-collapse text-sm">
                <thead>
                  <tr className="bg-secondary">
                    <th className="px-4 py-3 text-left text-[11px] font-bold tracking-[0.08em] text-muted-foreground uppercase">
                      Layanan
                    </th>
                    <th className="px-4 py-3 text-right text-[11px] font-bold tracking-[0.08em] text-muted-foreground uppercase">
                      Jumlah
                    </th>
                    <th className="px-4 py-3 text-right text-[11px] font-bold tracking-[0.08em] text-muted-foreground uppercase">
                      Harga
                    </th>
                    <th className="px-4 py-3 text-right text-[11px] font-bold tracking-[0.08em] text-muted-foreground uppercase">
                      Subtotal
                    </th>
                  </tr>
                </thead>
                <tbody>
                  {order.items.map((item) => (
                    <tr key={item.id} className="border-t">
                      <td className="px-4 py-3 font-semibold">
                        {item.serviceName}
                      </td>
                      <td className="px-4 py-3 text-right text-muted-foreground">
                        {formatQty(item.qty, item.unit)}
                      </td>
                      <td className="px-4 py-3 text-right text-muted-foreground">
                        {formatRupiah(item.unitPrice)}
                      </td>
                      <td className="px-4 py-3 text-right font-bold">
                        {formatRupiah(item.subtotal)}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>

            {order.notes ? (
              <p className="rounded-xl bg-secondary px-4 py-3 text-xs leading-6 text-muted-foreground">
                <strong className="text-foreground">Catatan:</strong>{" "}
                {order.notes}
              </p>
            ) : null}

            <div className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
              <div className="flex flex-col gap-2 text-xs">
                <span
                  className={
                    paid
                      ? "inline-flex w-fit items-center gap-2 rounded-full bg-success-soft px-3 py-1.5 font-bold text-success"
                      : "inline-flex w-fit items-center gap-2 rounded-full bg-accent-soft px-3 py-1.5 font-bold text-accent-ink"
                  }
                >
                  {paid ? "Lunas" : "Belum lunas"}
                  {paid && method
                    ? ` · ${method === "transfer" ? "Transfer" : "Tunai"}`
                    : ""}
                </span>
                {paid && order.invoice?.paidAt ? (
                  <span className="text-muted-foreground">
                    Dibayar {formatDateTime(order.invoice.paidAt)}
                  </span>
                ) : (
                  <span className="text-muted-foreground">
                    Pembayaran dilakukan di outlet.
                  </span>
                )}
              </div>
              <div className="flex items-baseline justify-between gap-6 border-t pt-4 sm:justify-end sm:border-0 sm:pt-0">
                <span className="text-sm text-muted-foreground">
                  Total tagihan
                </span>
                <span className="font-serif text-3xl font-semibold tracking-tight">
                  {formatRupiah(order.totalAmount)}
                </span>
              </div>
            </div>

            <p className="border-t pt-4 text-center text-xs leading-6 text-muted-foreground">
              {outlet.invoiceFooter ||
                "Terima kasih sudah mencuci di Ruang Cuci."}
            </p>
          </div>
        </article>

        <p className="mt-4 text-center text-xs text-muted-foreground print:hidden">
          Gunakan tombol cetak untuk menyimpan sebagai PDF atau mencetak ke
          printer.
        </p>
      </div>
    </div>
  );
}
