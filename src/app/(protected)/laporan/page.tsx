import type { Metadata } from "next";
import Link from "next/link";
import {
  Banknote,
  Calculator,
  ChartColumnBig,
  Download,
  Info,
  PackageCheck,
  PieChart,
  Receipt,
  TrendingUp,
} from "lucide-react";
import { PageHeading } from "@/components/page-heading";
import { StatCard } from "@/components/stat-card";
import { EmptyState } from "@/components/empty-state";
import { formatDate, formatDateTime, formatRupiah } from "@/lib/format";
import { requireSession } from "@/lib/session";
import {
  getReport,
  paymentMethodLabel,
  periodRangeLabel,
  type ReportPeriod,
} from "@/services/reports.service";
import { reportPeriodSchema } from "@/validators/orders";

export const metadata: Metadata = { title: "Riwayat & laporan" };
export const runtime = "nodejs";

const PERIODS: ReportPeriod[] = ["hari", "7h", "30h"];

export default async function ReportsPage({
  searchParams,
}: {
  searchParams: Promise<{ periode?: string }>;
}) {
  await requireSession();
  const params = await searchParams;
  const parsed = reportPeriodSchema.safeParse({
    periode: params.periode ?? "7h",
  });
  const period = parsed.success ? parsed.data.periode : "7h";
  const report = await getReport(period);
  const maxBar = Math.max(1, ...report.series.map((bucket) => bucket.value));
  const visibleHistory = report.history.slice(0, 12);

  return (
    <div>
      <PageHeading
        eyebrow="Riwayat & laporan"
        title="Riwayat & laporan"
        description="Lihat pesanan yang sudah selesai, pendapatan, dan performa layanan. Pesanan yang ditandai sudah diambil otomatis pindah ke halaman ini."
        actions={
          <a
            href={`/api/reports/export?periode=${period}`}
            className="inline-flex items-center gap-2 rounded-full bg-primary px-5 py-3 text-sm font-bold text-primary-foreground hover:bg-primary-hover"
          >
            <Download className="size-4" aria-hidden="true" />
            Unduh laporan
          </a>
        }
      />

      <div
        className="mb-5 flex flex-wrap gap-2"
        role="group"
        aria-label="Pilih periode laporan"
      >
        {PERIODS.map((item) => (
          <Link
            key={item}
            href={`/laporan?periode=${item}`}
            aria-current={period === item ? "page" : undefined}
            className={
              period === item
                ? "rounded-full bg-primary px-4 py-2 text-xs font-bold text-primary-foreground"
                : "rounded-full border bg-card px-4 py-2 text-xs font-bold text-muted-foreground hover:border-primary hover:text-primary"
            }
          >
            {periodRangeLabel(item)}
          </Link>
        ))}
      </div>

      <section
        className="mb-5 grid grid-cols-2 gap-3 xl:grid-cols-4"
        aria-label={`Ringkasan ${report.label}`}
      >
        <StatCard
          label="Pendapatan"
          value={formatRupiah(report.revenue)}
          note={
            <>
              <TrendingUp className="mr-1 inline size-3" aria-hidden="true" />
              {report.label}
            </>
          }
          icon={Banknote}
          accent
        />
        <StatCard
          label="Pesanan selesai"
          value={report.ordersCount}
          note="Sudah diambil pelanggan"
          icon={PackageCheck}
        />
        <StatCard
          label="Rata-rata / pesanan"
          value={formatRupiah(report.average)}
          note={`Dari ${report.paymentCount} pembayaran diterima`}
          icon={Calculator}
        />
        <StatCard
          label="Belum lunas"
          value={formatRupiah(report.unpaidTotal)}
          note={`${report.unpaidCount} invoice perlu ditagih`}
          icon={Receipt}
        />
      </section>

      <div className="mb-5 grid gap-4 xl:grid-cols-[1.55fr_0.95fr]">
        <section
          className="flex flex-col gap-4 rounded-2xl border bg-card p-5"
          aria-labelledby="chart-heading"
        >
          <div className="flex flex-wrap items-start justify-between gap-3">
            <div>
              <h2
                id="chart-heading"
                className="flex items-center gap-2 text-base font-bold"
              >
                <ChartColumnBig
                  className="size-4 text-primary"
                  aria-hidden="true"
                />
                Tren pendapatan
              </h2>
              <p className="mt-1 text-xs text-muted-foreground">
                {report.label} · {report.series.length} titik waktu
              </p>
            </div>
            <div className="text-right">
              <strong className="block font-serif text-xl font-semibold">
                {formatRupiah(report.revenue)}
              </strong>
              <span className="text-xs text-muted-foreground">
                total periode ini
              </span>
            </div>
          </div>
          <div
            className="flex h-[190px] items-end gap-2 pt-4"
            role="img"
            aria-label={`Grafik pendapatan ${report.label}`}
          >
            {report.series.map((bucket, index) => (
              <div
                key={bucket.label}
                className="flex h-full min-w-0 flex-1 flex-col items-center gap-2"
                title={`${bucket.label}: ${formatRupiah(bucket.value)}`}
              >
                <div className="flex h-full w-full items-end justify-center overflow-hidden rounded-lg bg-secondary">
                  <div
                    className={
                      index === report.series.length - 1
                        ? "w-full rounded-t-lg bg-accent"
                        : "w-full rounded-t-lg bg-primary"
                    }
                    style={{
                      height: `${Math.max(2, Math.round((bucket.value / maxBar) * 100))}%`,
                    }}
                  />
                </div>
                <span className="text-xs font-semibold whitespace-nowrap text-muted-foreground">
                  {bucket.label}
                </span>
              </div>
            ))}
          </div>
        </section>

        <section
          className="flex flex-col gap-4 rounded-2xl border bg-card p-5"
          aria-labelledby="breakdown-heading"
        >
          <div>
            <h2
              id="breakdown-heading"
              className="flex items-center gap-2 text-base font-bold"
            >
              <PieChart className="size-4 text-primary" aria-hidden="true" />
              Layanan terlaris
            </h2>
            <p className="mt-1 text-xs text-muted-foreground">
              Kontribusi terhadap pembayaran diterima
            </p>
          </div>
          {report.breakdown.length === 0 ? (
            <p className="rounded-xl border border-dashed bg-background px-4 py-6 text-center text-sm text-muted-foreground">
              Belum ada pesanan selesai di periode ini.
            </p>
          ) : (
            <div className="flex flex-col gap-3">
              {report.breakdown.map((service, index) => (
                <div key={service.name} className="flex flex-col gap-1.5">
                  <div className="flex items-baseline justify-between gap-3 text-xs">
                    <span className="font-semibold text-foreground">
                      {service.name}
                    </span>
                    <span className="whitespace-nowrap text-muted-foreground">
                      {service.pct}% · {formatRupiah(service.amount)}
                    </span>
                  </div>
                  <div className="h-2 overflow-hidden rounded-full bg-secondary">
                    <div
                      className={
                        index === 0
                          ? "h-full rounded-full bg-primary"
                          : index === 1
                            ? "h-full rounded-full bg-accent"
                            : "h-full rounded-full bg-primary/60"
                      }
                      style={{ width: `${service.pct}%` }}
                    />
                  </div>
                </div>
              ))}
            </div>
          )}
        </section>
      </div>

      <section
        className="rounded-2xl border bg-card p-5"
        aria-labelledby="history-heading"
      >
        <div className="mb-4 flex flex-wrap items-start justify-between gap-3">
          <div>
            <h2
              id="history-heading"
              className="flex items-center gap-2 text-base font-bold"
            >
              <Receipt className="size-4 text-primary" aria-hidden="true" />
              Pesanan selesai terakhir
            </h2>
            <p className="mt-1 text-xs text-muted-foreground">
              {report.history.length} pesanan selesai di periode ini.
            </p>
          </div>
          <span className="rounded-full bg-secondary px-3 py-1 text-xs font-semibold text-muted-foreground">
            {report.history.length} pesanan
          </span>
        </div>

        {visibleHistory.length === 0 ? (
          <EmptyState
            icon={Receipt}
            title="Belum ada riwayat"
            description="Pesanan akan muncul di sini setelah ditandai sudah diambil."
          />
        ) : (
          <>
            <div className="hidden overflow-x-auto lg:block">
              <table className="w-full border-collapse text-sm">
                <thead>
                  <tr className="bg-secondary">
                    {[
                      "Pesanan",
                      "Pelanggan",
                      "Selesai",
                      "Total",
                      "Pembayaran",
                      "Status",
                    ].map((header) => (
                      <th
                        key={header}
                        scope="col"
                        className="px-3 py-3 text-left text-[11px] font-bold tracking-[0.08em] text-muted-foreground uppercase first:rounded-l-lg first:pl-4 last:rounded-r-lg"
                      >
                        {header}
                      </th>
                    ))}
                  </tr>
                </thead>
                <tbody>
                  {visibleHistory.map((order) => (
                    <tr key={order.id} className="border-t">
                      <td className="py-3 pl-4">
                        <Link
                          href={`/pesanan/${order.id}`}
                          className="text-xs font-bold text-primary hover:underline"
                        >
                          {order.orderCode}
                        </Link>
                      </td>
                      <td className="px-3 py-3 font-semibold">
                        {order.customerName}
                      </td>
                      <td className="px-3 py-3 text-xs text-muted-foreground">
                        {formatDateTime(order.completedAt)}
                      </td>
                      <td className="px-3 py-3 font-bold whitespace-nowrap">
                        {formatRupiah(order.totalAmount)}
                      </td>
                      <td className="px-3 py-3 text-xs text-muted-foreground">
                        {paymentMethodLabel(order.method)}
                      </td>
                      <td className="px-3 py-3">
                        <span className="inline-flex items-center gap-1 rounded-full bg-success-soft px-2.5 py-1 text-xs font-bold text-success">
                          <CheckIcon />
                          {order.paymentStatus === "lunas"
                            ? "Lunas"
                            : "Belum lunas"}
                        </span>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>

            <div className="flex flex-col gap-3 lg:hidden">
              {visibleHistory.map((order) => (
                <article
                  key={order.id}
                  className="flex flex-col gap-2 rounded-xl border p-4"
                >
                  <div className="flex items-start justify-between gap-3">
                    <div>
                      <Link
                        href={`/pesanan/${order.id}`}
                        className="text-xs font-bold text-primary"
                      >
                        {order.orderCode}
                      </Link>
                      <span className="mt-0.5 block font-bold">
                        {order.customerName}
                      </span>
                    </div>
                    <span className="font-bold whitespace-nowrap">
                      {formatRupiah(order.totalAmount)}
                    </span>
                  </div>
                  <div className="flex flex-wrap gap-x-4 gap-y-1 text-xs text-muted-foreground">
                    <span>
                      Selesai:{" "}
                      <strong className="text-foreground">
                        {formatDate(order.completedAt)}
                      </strong>
                    </span>
                    <span>
                      Metode:{" "}
                      <strong className="text-foreground">
                        {paymentMethodLabel(order.method)}
                      </strong>
                    </span>
                  </div>
                </article>
              ))}
            </div>
          </>
        )}
      </section>

      <p className="mt-4 flex items-start gap-2 text-xs leading-6 text-muted-foreground">
        <Info
          className="mt-1 size-4 shrink-0 text-primary"
          aria-hidden="true"
        />
        Angka di halaman ini dihitung dari pesanan dan pembayaran yang
        tersimpan. Unduh laporan untuk mendapatkan CSV pesanan selesai.
      </p>
    </div>
  );
}

function CheckIcon() {
  return (
    <svg
      viewBox="0 0 24 24"
      className="size-3"
      fill="none"
      stroke="currentColor"
      strokeWidth="3"
      aria-hidden="true"
    >
      <path d="m5 12 5 5L20 7" />
    </svg>
  );
}
