import type { Metadata } from "next";
import Link from "next/link";
import { ArrowRight, ReceiptText, Search, SearchX } from "lucide-react";
import { PageHeading } from "@/components/page-heading";
import { StatusBadge, PaymentBadge } from "@/components/status-badge";
import { EmptyState } from "@/components/empty-state";
import { formatDate, formatQty, formatRupiah } from "@/lib/format";
import { requireSession } from "@/lib/session";
import { listOrders } from "@/services/orders.service";
import type { OrderStatus } from "@/lib/order-status";

export const metadata: Metadata = { title: "Semua pesanan" };
export const runtime = "nodejs";

const SCOPES = [
  { id: "all", label: "Semua" },
  { id: "active", label: "Aktif" },
  { id: "history", label: "Selesai" },
] as const;

export default async function OrdersPage({
  searchParams,
}: {
  searchParams: Promise<{ scope?: string; q?: string; status?: string }>;
}) {
  await requireSession();
  const params = await searchParams;
  const scope = SCOPES.some((item) => item.id === params.scope)
    ? (params.scope as "all" | "active" | "history")
    : "all";
  const q = typeof params.q === "string" ? params.q : "";
  const status = (params.status || "") as OrderStatus | "";
  const orders = await listOrders({
    scope,
    q,
    status: status || undefined,
    limit: 200,
  });

  return (
    <div>
      <PageHeading
        eyebrow="Daftar pesanan"
        title="Semua pesanan"
        description="Cari pesanan aktif maupun riwayat. Buka detail untuk memperbarui status, menandai pembayaran, atau mencetak invoice."
        actions={
          <Link
            href="/cucian-baru"
            className="inline-flex items-center gap-2 rounded-full bg-primary px-5 py-3 text-sm font-bold text-primary-foreground hover:bg-primary-hover"
          >
            <ReceiptText className="size-4" aria-hidden="true" />
            Cucian baru
          </Link>
        }
      />

      <div className="mb-4 flex flex-wrap gap-2">
        {SCOPES.map((item) => (
          <Link
            key={item.id}
            href={`/pesanan?scope=${item.id}${q ? `&q=${encodeURIComponent(q)}` : ""}${status ? `&status=${status}` : ""}`}
            className={
              scope === item.id
                ? "rounded-full bg-primary px-4 py-2 text-xs font-bold text-primary-foreground"
                : "rounded-full border bg-card px-4 py-2 text-xs font-bold text-muted-foreground hover:border-primary hover:text-primary"
            }
          >
            {item.label}
          </Link>
        ))}
      </div>

      <form
        action="/pesanan"
        method="get"
        className="mb-4 flex flex-col gap-2 rounded-2xl border bg-card p-4 sm:flex-row sm:items-center"
      >
        <input type="hidden" name="scope" value={scope} />
        <div className="relative flex-1">
          <Search
            className="absolute top-1/2 left-3 size-4 -translate-y-1/2 text-muted-foreground"
            aria-hidden="true"
          />
          <input
            type="search"
            name="q"
            defaultValue={q}
            placeholder="Cari nama pelanggan atau kode pesanan…"
            aria-label="Cari pesanan"
            className="h-11 w-full rounded-xl border bg-background pr-4 pl-10 text-sm outline-none focus:border-primary focus:ring-3 focus:ring-primary/15"
          />
        </div>
        <select
          name="status"
          defaultValue={status}
          aria-label="Filter status"
          className="h-11 rounded-xl border bg-background px-3 text-sm font-medium outline-none focus:border-primary focus:ring-3 focus:ring-primary/15"
        >
          <option value="">Semua status</option>
          <option value="diterima">Diterima</option>
          <option value="dicuci">Dicuci</option>
          <option value="dikeringkan">Disetrika</option>
          <option value="siap_diambil">Siap diambil</option>
          <option value="sudah_diambil">Sudah diambil</option>
          <option value="dibatalkan">Dibatalkan</option>
        </select>
        <button
          type="submit"
          className="h-11 rounded-full border border-primary bg-card px-5 text-sm font-bold text-primary hover:bg-primary-soft"
        >
          Terapkan
        </button>
      </form>

      <p className="mb-3 text-xs text-muted-foreground">
        Menampilkan {orders.length} pesanan.
      </p>

      {orders.length === 0 ? (
        <EmptyState
          icon={SearchX}
          title="Pesanan tidak ditemukan"
          description="Coba kata kunci lain, ganti filter status, atau catat cucian baru."
          action={
            <Link
              href="/cucian-baru"
              className="inline-flex items-center gap-2 rounded-full bg-primary px-4 py-2.5 text-sm font-bold text-primary-foreground"
            >
              Cucian baru
            </Link>
          }
        />
      ) : (
        <>
          <div className="hidden overflow-hidden rounded-2xl border bg-card lg:block">
            <table className="w-full border-collapse text-sm">
              <thead>
                <tr className="bg-secondary">
                  {["Pesanan", "Layanan", "Total", "Status", "Masuk", ""].map(
                    (header, index) => (
                      <th
                        key={`${header}-${index}`}
                        scope="col"
                        className="px-3 py-3 text-left text-[11px] font-bold tracking-[0.08em] text-muted-foreground uppercase first:pl-4 last:pr-4"
                      >
                        {header || <span className="sr-only">Aksi</span>}
                      </th>
                    ),
                  )}
                </tr>
              </thead>
              <tbody>
                {orders.map((order) => (
                  <tr key={order.id} className="border-t hover:bg-secondary/60">
                    <td className="py-3 pl-4">
                      <span className="block text-xs font-bold text-primary">
                        {order.orderCode}
                      </span>
                      <span className="mt-0.5 block font-bold">
                        {order.customerName}
                      </span>
                    </td>
                    <td className="px-3 py-3">
                      <span className="block font-semibold">
                        {order.items[0]?.serviceName ?? "—"}
                      </span>
                      <span className="mt-0.5 block text-xs text-muted-foreground">
                        {order.items[0]
                          ? formatQty(order.items[0].qty, order.items[0].unit)
                          : ""}
                        {order.items.length > 1
                          ? ` · +${order.items.length - 1} layanan`
                          : ""}
                      </span>
                    </td>
                    <td className="px-3 py-3">
                      <span className="block font-bold">
                        {formatRupiah(order.totalAmount)}
                      </span>
                      <PaymentBadge
                        status={order.paymentStatus}
                        className="mt-0.5"
                      />
                    </td>
                    <td className="px-3 py-3">
                      <StatusBadge status={order.status} />
                    </td>
                    <td className="px-3 py-3 text-xs text-muted-foreground">
                      {formatDate(order.intakeDate)}
                    </td>
                    <td className="py-3 pr-4 text-right">
                      <Link
                        href={`/pesanan/${order.id}`}
                        className="inline-flex items-center gap-1 rounded-full border bg-card px-3 py-2 text-xs font-bold text-primary hover:border-primary hover:bg-primary hover:text-primary-foreground"
                      >
                        Buka
                        <ArrowRight className="size-3" aria-hidden="true" />
                      </Link>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>

          <div className="flex flex-col gap-3 lg:hidden">
            {orders.map((order) => (
              <article
                key={order.id}
                className="flex flex-col gap-3 rounded-2xl border bg-card p-4"
              >
                <div className="flex items-start justify-between gap-3">
                  <div>
                    <span className="text-xs font-bold text-primary">
                      {order.orderCode}
                    </span>
                    <span className="mt-0.5 block font-bold">
                      {order.customerName}
                    </span>
                  </div>
                  <StatusBadge status={order.status} />
                </div>
                <div className="flex flex-wrap gap-x-5 gap-y-2 border-t border-dashed pt-3 text-sm">
                  <span>{order.items[0]?.serviceName ?? "—"}</span>
                  <span>{formatRupiah(order.totalAmount)}</span>
                  <PaymentBadge status={order.paymentStatus} />
                  <span className="text-muted-foreground">
                    {formatDate(order.intakeDate)}
                  </span>
                </div>
                <Link
                  href={`/pesanan/${order.id}`}
                  className="inline-flex items-center justify-center gap-1 rounded-full border px-3 py-2 text-xs font-bold text-primary"
                >
                  Buka detail
                  <ArrowRight className="size-3" aria-hidden="true" />
                </Link>
              </article>
            ))}
          </div>
        </>
      )}
    </div>
  );
}
