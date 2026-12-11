import "server-only";
import { and, desc, eq, gte, inArray, lte, sql } from "drizzle-orm";
import { db } from "@/db";
import { customers, invoices, orderItems, orders, payments } from "@/db/schema";
import {
  ACTIVE_STATUSES,
  PAYMENT_METHOD_LABEL,
  type PaymentMethod,
} from "@/lib/order-status";
import {
  addDays,
  formatDate,
  formatDateInput,
  startOfJakartaDay,
} from "@/lib/format";

export type ReportPeriod = "hari" | "7h" | "30h";

const PERIOD_LABEL: Record<ReportPeriod, string> = {
  hari: "Hari ini",
  "7h": "7 hari terakhir",
  "30h": "30 hari terakhir",
};

const PERIOD_DAYS: Record<ReportPeriod, number> = {
  hari: 1,
  "7h": 7,
  "30h": 30,
};

export type ReportHistoryRow = {
  id: string;
  orderCode: string;
  customerName: string;
  completedAt: Date;
  totalAmount: number;
  method: string | null;
  paymentStatus: string;
  invoiceNumber: string | null;
};

export type ReportData = {
  period: ReportPeriod;
  label: string;
  rangeStart: Date;
  rangeEnd: Date;
  revenue: number;
  ordersCount: number;
  paymentCount: number;
  average: number;
  unpaidTotal: number;
  unpaidCount: number;
  series: Array<{ label: string; value: number }>;
  breakdown: Array<{ name: string; amount: number; pct: number }>;
  history: ReportHistoryRow[];
};

function jakartaHour(value: Date) {
  return Number(
    new Intl.DateTimeFormat("en-GB", {
      hour: "2-digit",
      hour12: false,
      timeZone: "Asia/Jakarta",
    }).format(value),
  );
}

type SeriesBucket = { label: string; value: number; key?: string };

function seriesBuckets(period: ReportPeriod, rangeStart: Date): SeriesBucket[] {
  if (period === "hari") {
    return Array.from({ length: 7 }, (_, index) => ({
      label: String(8 + index * 2).padStart(2, "0"),
      value: 0,
    }));
  }
  if (period === "7h") {
    return Array.from({ length: 7 }, (_, index) => {
      const day = addDays(rangeStart, index);
      return {
        label: new Intl.DateTimeFormat("id-ID", {
          weekday: "short",
          timeZone: "Asia/Jakarta",
        }).format(day),
        value: 0,
        key: formatDateInput(day),
      };
    });
  }
  return Array.from({ length: 6 }, (_, index) => ({
    label: `Mg ${index + 1}`,
    value: 0,
  }));
}

function fillSeries(
  period: ReportPeriod,
  rangeStart: Date,
  now: Date,
  paymentRows: Array<{ amount: number; paidAt: Date }>,
) {
  const buckets = seriesBuckets(period, rangeStart);
  const dayIndex = new Map<string, number>();
  if (period === "7h") {
    buckets.forEach((bucket, index) => {
      if (bucket.key) dayIndex.set(bucket.key, index);
    });
  }
  for (const payment of paymentRows) {
    if (period === "hari") {
      const index = Math.min(
        6,
        Math.max(0, Math.floor((jakartaHour(payment.paidAt) - 8) / 2)),
      );
      buckets[index].value += payment.amount;
    } else if (period === "7h") {
      const index = dayIndex.get(formatDateInput(payment.paidAt));
      if (index !== undefined) buckets[index].value += payment.amount;
    } else {
      const days = Math.floor(
        (payment.paidAt.getTime() - rangeStart.getTime()) /
          (24 * 60 * 60 * 1000),
      );
      const index = Math.min(5, Math.max(0, Math.floor(days / 5)));
      buckets[index].value += payment.amount;
    }
  }
  return buckets.map(({ label, value }) => ({ label, value }));
}

export async function getReport(period: ReportPeriod): Promise<ReportData> {
  const now = new Date();
  const startOfToday = startOfJakartaDay(now);
  const rangeStart = addDays(startOfToday, -(PERIOD_DAYS[period] - 1));

  const [paymentRows, completedRows, completedCountRows, unpaidRows] =
    await Promise.all([
      db
        .select({ amount: payments.amount, paidAt: payments.paidAt })
        .from(payments)
        .where(
          and(gte(payments.paidAt, rangeStart), lte(payments.paidAt, now)),
        ),
      db
        .select({
          id: orders.id,
          orderCode: orders.orderCode,
          customerName: customers.name,
          completedAt: orders.completedAt,
          totalAmount: orders.totalAmount,
          paymentStatus: orders.paymentStatus,
          invoiceNumber: invoices.invoiceNumber,
          invoiceId: invoices.id,
        })
        .from(orders)
        .innerJoin(customers, eq(customers.id, orders.customerId))
        .leftJoin(invoices, eq(invoices.orderId, orders.id))
        .where(
          and(
            eq(orders.status, "sudah_diambil"),
            gte(orders.completedAt, rangeStart),
            lte(orders.completedAt, now),
          ),
        )
        .orderBy(desc(orders.completedAt))
        .limit(500),
      db
        .select({ value: sql<number>`count(*)::int` })
        .from(orders)
        .where(
          and(
            eq(orders.status, "sudah_diambil"),
            gte(orders.completedAt, rangeStart),
            lte(orders.completedAt, now),
          ),
        ),
      db
        .select({
          value: sql<number>`coalesce(sum(${orders.totalAmount}), 0)::int`,
          count: sql<number>`count(*)::int`,
        })
        .from(orders)
        .where(
          and(
            inArray(orders.status, ACTIVE_STATUSES),
            eq(orders.paymentStatus, "belum_lunas"),
          ),
        ),
    ]);

  const revenue = paymentRows.reduce((sum, row) => sum + row.amount, 0);
  const unpaid = unpaidRows[0] ?? { value: 0, count: 0 };
  const completedCount = completedCountRows[0]?.value ?? 0;

  const invoiceIds = completedRows
    .map((row) => row.invoiceId)
    .filter((id): id is string => Boolean(id));
  const methodRows = invoiceIds.length
    ? await db
        .select({
          invoiceId: payments.invoiceId,
          method: payments.method,
          paidAt: payments.paidAt,
        })
        .from(payments)
        .where(inArray(payments.invoiceId, invoiceIds))
        .orderBy(desc(payments.paidAt))
    : [];
  const methodByInvoice = new Map<string, string>();
  for (const row of methodRows) {
    if (!methodByInvoice.has(row.invoiceId)) {
      methodByInvoice.set(row.invoiceId, row.method);
    }
  }

  const breakdownRows = await db
    .select({
      name: orderItems.serviceName,
      amount: sql<number>`sum(${orderItems.subtotal})::int`,
    })
    .from(orderItems)
    .innerJoin(orders, eq(orders.id, orderItems.orderId))
    .innerJoin(invoices, eq(invoices.orderId, orders.id))
    .where(
      and(
        eq(invoices.paymentStatus, "lunas"),
        gte(invoices.paidAt, rangeStart),
        lte(invoices.paidAt, now),
      ),
    )
    .groupBy(orderItems.serviceName)
    .orderBy(desc(sql`sum(${orderItems.subtotal})`))
    .limit(5);
  const breakdownTotal = breakdownRows.reduce(
    (sum, row) => sum + row.amount,
    0,
  );

  return {
    period,
    label: PERIOD_LABEL[period],
    rangeStart,
    rangeEnd: now,
    revenue,
    ordersCount: completedCount,
    paymentCount: paymentRows.length,
    average: paymentRows.length ? Math.round(revenue / paymentRows.length) : 0,
    unpaidTotal: unpaid.value,
    unpaidCount: unpaid.count,
    series: fillSeries(period, rangeStart, now, paymentRows),
    breakdown: breakdownRows.map((row) => ({
      name: row.name,
      amount: row.amount,
      pct: breakdownTotal ? Math.round((row.amount / breakdownTotal) * 100) : 0,
    })),
    history: completedRows.map((row) => ({
      id: row.id,
      orderCode: row.orderCode,
      customerName: row.customerName,
      completedAt: row.completedAt ?? now,
      totalAmount: row.totalAmount,
      method: row.invoiceId
        ? (methodByInvoice.get(row.invoiceId) ?? null)
        : null,
      paymentStatus: row.paymentStatus,
      invoiceNumber: row.invoiceNumber,
    })),
  };
}

export function paymentMethodLabel(method: string | null) {
  if (!method) return "—";
  return PAYMENT_METHOD_LABEL[method as PaymentMethod] ?? method;
}

export function periodRangeLabel(period: ReportPeriod) {
  return PERIOD_LABEL[period];
}

export function reportCsv(report: ReportData) {
  const header = [
    "Kode pesanan",
    "Pelanggan",
    "Tanggal selesai",
    "Total",
    "Metode",
    "Status bayar",
    "Invoice",
  ];
  const rows = report.history.map((row) => [
    row.orderCode,
    row.customerName,
    formatDate(row.completedAt),
    String(row.totalAmount),
    paymentMethodLabel(row.method),
    row.paymentStatus === "lunas" ? "Lunas" : "Belum lunas",
    row.invoiceNumber ?? "",
  ]);
  const escape = (value: string) => `"${value.replaceAll('"', '""')}"`;
  return [header, ...rows].map((row) => row.map(escape).join(",")).join("\n");
}
