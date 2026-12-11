"use client";

import { useMemo, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  ArrowRight,
  CheckCheck,
  PackageCheck,
  Plus,
  Receipt,
  RefreshCw,
  Search,
  SearchX,
  Shirt,
  Wallet,
} from "lucide-react";
import { cn } from "cn";
import { PageHeading } from "@/components/page-heading";
import { ServiceEarningsChart } from "@/components/service-earnings-chart";
import { StatCard } from "@/components/stat-card";
import { StatusBadge, PaymentBadge } from "@/components/status-badge";
import { EmptyState } from "@/components/empty-state";
import { Toast } from "@/components/toast";
import {
  formatDate,
  formatDateLong,
  formatQty,
  formatRupiah,
  formatTime,
} from "@/lib/format";
import {
  NEXT_ACTION_LABEL,
  NEXT_STATUS,
  STATUS_META,
  type OrderStatus,
} from "@/lib/order-status";
import type {
  OrderListRow,
  ServiceEarningsData,
} from "@/services/orders.service";

type Stats = {
  active: number;
  ready: number;
  unpaidTotal: number;
  completedToday: number;
  newToday: number;
};

const FILTERS: Array<{ id: OrderStatus | "semua"; label: string }> = [
  { id: "semua", label: "Semua" },
  { id: "diterima", label: "Diterima" },
  { id: "dicuci", label: "Dicuci" },
  { id: "dikeringkan", label: "Disetrika" },
  { id: "siap_diambil", label: "Siap diambil" },
];

export function DashboardClient({
  orders,
  stats,
  earnings,
}: {
  orders: OrderListRow[];
  stats: Stats;
  earnings: ServiceEarningsData;
}) {
  const router = useRouter();
  const [items, setItems] = useState(orders);
  const [query, setQuery] = useState("");
  const [filter, setFilter] = useState<OrderStatus | "semua">("semua");
  const [payment, setPayment] = useState("semua");
  const [sort, setSort] = useState("terbaru");
  const [notice, setNotice] = useState("");
  const [pendingId, setPendingId] = useState<string | null>(null);

  const counts = useMemo(() => {
    const map: Record<string, number> = {
      semua: items.length,
      diterima: 0,
      dicuci: 0,
      dikeringkan: 0,
      siap_diambil: 0,
    };
    for (const order of items) map[order.status] = (map[order.status] ?? 0) + 1;
    return map;
  }, [items]);

  const filtered = useMemo(() => {
    const needle = query.trim().toLowerCase();
    const list = items.filter((order) => {
      const matchQuery =
        !needle ||
        order.customerName.toLowerCase().includes(needle) ||
        order.orderCode.toLowerCase().includes(needle) ||
        order.items.some((item) =>
          item.serviceName.toLowerCase().includes(needle),
        );
      const matchStatus = filter === "semua" || order.status === filter;
      const matchPayment =
        payment === "semua" ||
        (payment === "lunas"
          ? order.paymentStatus === "lunas"
          : order.paymentStatus !== "lunas");
      return matchQuery && matchStatus && matchPayment;
    });
    if (sort === "total") list.sort((a, b) => b.totalAmount - a.totalAmount);
    if (sort === "estimasi") {
      list.sort(
        (a, b) =>
          (a.estimatedDone ? new Date(a.estimatedDone).getTime() : Infinity) -
          (b.estimatedDone ? new Date(b.estimatedDone).getTime() : Infinity),
      );
    }
    return list;
  }, [items, query, filter, payment, sort]);

  async function advance(order: OrderListRow) {
    const next = NEXT_STATUS[order.status];
    if (!next || pendingId) return;
    setPendingId(order.id);
    setNotice("");
    try {
      const response = await fetch(`/api/orders/${order.id}/status`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ status: next }),
      });
      const payload = await response.json();
      if (!response.ok) {
        setNotice(payload?.error?.message ?? "Status tidak bisa diubah.");
        return;
      }
      setItems((list) =>
        list.map((item) =>
          item.id === order.id
            ? {
                ...item,
                status: next,
                completedAt:
                  next === "sudah_diambil" ? new Date() : item.completedAt,
              }
            : item,
        ),
      );
      setNotice(
        next === "sudah_diambil"
          ? `${order.orderCode} ditandai sudah diambil. Pesanan pindah ke riwayat.`
          : `${order.orderCode} dipindah ke status ${STATUS_META[next].label}.`,
      );
      router.refresh();
    } catch {
      setNotice("Gagal memperbarui status. Periksa koneksi lalu coba lagi.");
    } finally {
      setPendingId(null);
    }
  }

  const unpaidCount = items.filter(
    (order) => order.paymentStatus !== "lunas",
  ).length;

  return (
    <div>
      <PageHeading
        eyebrow={`${formatDateLong(new Date())} · Outlet aktif`}
        title="Cucian masuk hari ini"
        description="Pantau semua pesanan aktif, perbarui statusnya, dan lihat tagihan yang belum lunas. Klik tombol proses untuk memindahkan cucian ke tahap berikutnya."
        actions={
          <>
            <Link
              href="/laporan"
              className="inline-flex items-center gap-2 rounded-full border bg-card px-5 py-3 text-sm font-bold text-foreground transition-colors hover:border-primary hover:text-primary"
            >
              <Wallet className="size-4" aria-hidden="true" />
              Lihat laporan
            </Link>
            <Link
              href="/cucian-baru"
              className="inline-flex items-center gap-2 rounded-full bg-primary px-5 py-3 text-sm font-bold text-primary-foreground transition-colors hover:bg-primary-hover"
            >
              <Plus className="size-4" aria-hidden="true" />
              Cucian baru
            </Link>
          </>
        }
      />

      <section
        className="mb-6 grid grid-cols-2 gap-3 xl:grid-cols-4"
        aria-label="Ringkasan pesanan"
      >
        <StatCard
          label="Pesanan aktif"
          value={stats.active}
          note={
            <>
              <strong className="text-success">
                +{stats.newToday} hari ini
              </strong>{" "}
              · semua tercatat
            </>
          }
          icon={Shirt}
        />
        <StatCard
          label="Siap diambil"
          value={stats.ready}
          note="Segera hubungi pelanggannya"
          icon={PackageCheck}
          accent
        />
        <StatCard
          label="Belum lunas"
          value={formatRupiah(stats.unpaidTotal)}
          note={`${unpaidCount} invoice menunggu pembayaran`}
          icon={Receipt}
        />
        <StatCard
          label="Selesai hari ini"
          value={stats.completedToday}
          note="Pesanan yang sudah diambil"
          icon={CheckCheck}
        />
      </section>

      <ServiceEarningsChart data={earnings} />

      <section
        className="mb-5 flex flex-col gap-3 rounded-2xl border bg-card p-4"
        aria-label="Filter pesanan"
      >
        <div className="flex flex-col gap-3 lg:flex-row lg:items-center lg:justify-between">
          <div className="relative flex-1">
            <Search
              className="absolute top-1/2 left-3 size-4 -translate-y-1/2 text-muted-foreground"
              aria-hidden="true"
            />
            <input
              type="search"
              value={query}
              onChange={(event) => setQuery(event.target.value)}
              placeholder="Cari nama pelanggan, kode pesanan, atau layanan…"
              className="h-11 w-full rounded-xl border bg-background pr-4 pl-10 text-sm outline-none transition focus:border-primary focus:bg-card focus:ring-3 focus:ring-primary/15"
              aria-label="Cari pesanan"
            />
          </div>
          <div className="flex flex-wrap gap-2">
            <select
              value={payment}
              onChange={(event) => setPayment(event.target.value)}
              aria-label="Filter pembayaran"
              className="h-11 rounded-xl border bg-background px-3 text-sm font-medium outline-none focus:border-primary focus:ring-3 focus:ring-primary/15"
            >
              <option value="semua">Semua pembayaran</option>
              <option value="belum">Belum lunas</option>
              <option value="lunas">Lunas</option>
            </select>
            <select
              value={sort}
              onChange={(event) => setSort(event.target.value)}
              aria-label="Urutkan pesanan"
              className="h-11 rounded-xl border bg-background px-3 text-sm font-medium outline-none focus:border-primary focus:ring-3 focus:ring-primary/15"
            >
              <option value="terbaru">Terbaru</option>
              <option value="total">Total tertinggi</option>
              <option value="estimasi">Estimasi terdekat</option>
            </select>
          </div>
        </div>

        <div
          className="flex flex-wrap gap-2"
          role="group"
          aria-label="Filter status"
        >
          {FILTERS.map((item) => {
            const active = filter === item.id;
            return (
              <button
                key={item.id}
                type="button"
                aria-pressed={active}
                onClick={() => setFilter(item.id)}
                className={cn(
                  "inline-flex items-center gap-2 rounded-full border px-3 py-2 text-xs font-bold transition-colors",
                  active
                    ? "border-primary bg-primary text-primary-foreground"
                    : "border-border bg-card text-muted-foreground hover:border-primary hover:text-primary",
                )}
              >
                {item.label}
                <span
                  className={cn(
                    "min-w-5 rounded-full px-1 text-center text-xs leading-5",
                    active
                      ? "bg-primary-foreground/18 text-primary-foreground"
                      : "bg-secondary text-muted-foreground",
                  )}
                >
                  {counts[item.id] ?? 0}
                </span>
              </button>
            );
          })}
        </div>
        <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-muted-foreground">
          <span>
            Menampilkan {filtered.length} dari {items.length} pesanan aktif
          </span>
          <span className="inline-flex items-center gap-1.5">
            <RefreshCw className="size-3.5" aria-hidden="true" />
            Diperbarui dari database
          </span>
        </div>
      </section>

      {filtered.length === 0 ? (
        items.length === 0 ? (
          <EmptyState
            icon={Shirt}
            title="Belum ada pesanan"
            description="Mulai dengan mencatat cucian pertama. Setelah tersimpan, pesanan akan muncul di dashboard dan bisa dilacak pelanggan."
            action={
              <Link
                href="/cucian-baru"
                className="inline-flex items-center gap-2 rounded-full bg-primary px-4 py-2.5 text-sm font-bold text-primary-foreground hover:bg-primary-hover"
              >
                <Plus className="size-4" aria-hidden="true" />
                Catat cucian pertama
              </Link>
            }
          />
        ) : (
          <EmptyState
            icon={SearchX}
            title="Belum ada pesanan yang cocok"
            description="Coba kata kunci lain, ganti filter status, atau catat cucian baru supaya muncul di daftar ini."
            action={
              <button
                type="button"
                onClick={() => {
                  setQuery("");
                  setFilter("semua");
                  setPayment("semua");
                }}
                className="inline-flex items-center gap-2 rounded-full border bg-card px-4 py-2.5 text-sm font-bold hover:border-primary hover:text-primary"
              >
                <RefreshCw className="size-4" aria-hidden="true" />
                Reset filter
              </button>
            }
          />
        )
      ) : (
        <>
          <div className="hidden overflow-hidden rounded-2xl border bg-card xl:block">
            <table className="w-full border-collapse text-sm">
              <thead>
                <tr className="bg-secondary">
                  {[
                    "Pesanan",
                    "Layanan",
                    "Total",
                    "Status",
                    "Estimasi",
                    "",
                  ].map((header) => (
                    <th
                      key={header}
                      scope="col"
                      className="px-3 py-3 text-left text-[11px] font-bold tracking-[0.08em] text-muted-foreground uppercase first:pl-4 last:pr-4"
                    >
                      {header || <span className="sr-only">Aksi</span>}
                    </th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {filtered.map((order) => {
                  const next = NEXT_STATUS[order.status];
                  return (
                    <tr
                      key={order.id}
                      className="border-t transition-colors hover:bg-secondary/60"
                    >
                      <td className="py-3 pl-4">
                        <Link
                          href={`/pesanan/${order.id}`}
                          className="inline-flex items-center gap-1 text-xs font-bold tracking-tight text-primary hover:underline"
                        >
                          {order.orderCode}
                          <ArrowRight className="size-3" aria-hidden="true" />
                        </Link>
                        <span className="mt-0.5 block font-bold text-foreground">
                          {order.customerName}
                        </span>
                      </td>
                      <td className="px-3 py-3">
                        <span className="block font-semibold">
                          {order.items[0]?.serviceName ?? "—"}
                        </span>
                        <span className="mt-0.5 block text-xs text-muted-foreground">
                          {order.items.length > 1
                            ? `+${order.items.length - 1} layanan · `
                            : ""}
                          {order.items[0]
                            ? `${formatQty(order.items[0].qty, order.items[0].unit)} · masuk ${formatDate(order.intakeDate)}`
                            : `Masuk ${formatDate(order.intakeDate)}`}
                        </span>
                      </td>
                      <td className="px-3 py-3">
                        <span className="block font-bold whitespace-nowrap">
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
                      <td className="px-3 py-3">
                        <span className="block text-sm font-semibold">
                          {order.estimatedDone
                            ? formatDate(order.estimatedDone)
                            : "—"}
                        </span>
                        <span className="block text-xs text-muted-foreground">
                          {order.estimatedDone
                            ? new Intl.DateTimeFormat("id-ID", {
                                hour: "2-digit",
                                minute: "2-digit",
                                hour12: false,
                                timeZone: "Asia/Jakarta",
                              })
                                .format(new Date(order.estimatedDone))
                                .replace(":", ".")
                            : ""}
                        </span>
                      </td>
                      <td className="py-3 pr-4 text-right">
                        {next ? (
                          <button
                            type="button"
                            onClick={() => advance(order)}
                            disabled={pendingId === order.id}
                            className="inline-flex items-center gap-1 rounded-full border bg-card px-3 py-2 text-xs font-bold whitespace-nowrap text-primary transition-colors hover:border-primary hover:bg-primary hover:text-primary-foreground disabled:opacity-50"
                          >
                            {pendingId === order.id
                              ? "Menyimpan…"
                              : NEXT_ACTION_LABEL[order.status]}
                            <ArrowRight className="size-3" aria-hidden="true" />
                          </button>
                        ) : null}
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>

          <div className="flex flex-col gap-3 xl:hidden">
            {filtered.map((order) => {
              const next = NEXT_STATUS[order.status];
              return (
                <article
                  key={order.id}
                  className="flex flex-col gap-3 rounded-2xl border bg-card p-4"
                >
                  <div className="flex items-start justify-between gap-3">
                    <div className="flex min-w-0 flex-col gap-1">
                      <Link
                        href={`/pesanan/${order.id}`}
                        className="text-xs font-bold text-primary hover:underline"
                      >
                        {order.orderCode}
                      </Link>
                      <span className="text-base font-bold">
                        {order.customerName}
                      </span>
                    </div>
                    <StatusBadge status={order.status} />
                  </div>
                  <div className="flex flex-wrap gap-x-5 gap-y-2 border-t border-dashed pt-3">
                    <span className="flex flex-col gap-0.5">
                      <span className="text-xs text-muted-foreground">
                        Layanan
                      </span>
                      <span className="text-sm font-semibold">
                        {order.items[0]?.serviceName ?? "—"}
                      </span>
                    </span>
                    <span className="flex flex-col gap-0.5">
                      <span className="text-xs text-muted-foreground">
                        Jumlah
                      </span>
                      <span className="text-sm font-semibold">
                        {order.items[0]
                          ? formatQty(order.items[0].qty, order.items[0].unit)
                          : "—"}
                      </span>
                    </span>
                    <span className="flex flex-col gap-0.5">
                      <span className="text-xs text-muted-foreground">
                        Total
                      </span>
                      <span className="text-sm font-semibold">
                        {formatRupiah(order.totalAmount)}
                      </span>
                    </span>
                    <span className="flex flex-col gap-0.5">
                      <span className="text-xs text-muted-foreground">
                        Estimasi
                      </span>
                      <span className="text-sm font-semibold">
                        {order.estimatedDone
                          ? `${formatDate(order.estimatedDone)}, ${formatTime(order.estimatedDone)}`
                          : "—"}
                      </span>
                    </span>
                  </div>
                  <div className="flex items-center justify-between gap-3">
                    <PaymentBadge status={order.paymentStatus} />
                    {next ? (
                      <button
                        type="button"
                        onClick={() => advance(order)}
                        disabled={pendingId === order.id}
                        className="inline-flex items-center gap-1 rounded-full border bg-card px-3 py-2 text-xs font-bold text-primary disabled:opacity-50"
                      >
                        {pendingId === order.id
                          ? "Menyimpan…"
                          : NEXT_ACTION_LABEL[order.status]}
                        <ArrowRight className="size-3" aria-hidden="true" />
                      </button>
                    ) : null}
                  </div>
                </article>
              );
            })}
          </div>
        </>
      )}

      <Toast message={notice} onClose={() => setNotice("")} />
    </div>
  );
}
