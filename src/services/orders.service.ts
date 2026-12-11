import "server-only";
import {
  and,
  desc,
  eq,
  gte,
  ilike,
  inArray,
  like,
  lte,
  or,
  sql,
  type SQL,
} from "drizzle-orm";
import { db } from "@/db";
import {
  customers,
  invoices,
  orderItems,
  orders,
  orderStatusHistory,
  payments,
  services,
  user,
} from "@/db/schema";
import { addDays, formatDateInput, startOfJakartaDay } from "@/lib/format";
import {
  ACTIVE_STATUSES,
  CANCELLABLE_STATUSES,
  NEXT_STATUS,
  type OrderStatus,
} from "@/lib/order-status";
import { getOutletSettings } from "@/services/outlet.service";
import type {
  CreateOrderInput,
  ListOrdersInput,
  MarkPaidInput,
  UpdateOrderStatusInput,
} from "@/validators/orders";

export type OrderItemView = {
  id: string;
  serviceId: string;
  serviceName: string;
  unit: string;
  qty: number;
  unitPrice: number;
  subtotal: number;
};

export type OrderListRow = {
  id: string;
  orderCode: string;
  customerId: string;
  customerName: string;
  customerPhone: string;
  status: OrderStatus;
  paymentStatus: string;
  totalAmount: number;
  intakeDate: Date;
  estimatedDone: Date | null;
  completedAt: Date | null;
  notes: string | null;
  items: OrderItemView[];
};

export type OrderDetail = OrderListRow & {
  staffName: string;
  customer: {
    id: string;
    name: string;
    phone: string;
    address: string | null;
    notes: string | null;
  };
  invoice: {
    id: string;
    invoiceNumber: string;
    issuedAt: Date;
    totalAmount: number;
    paymentStatus: string;
    paidAt: Date | null;
  } | null;
  history: Array<{
    id: string;
    status: string;
    note: string | null;
    createdAt: Date;
    changedByName: string;
  }>;
  payments: Array<{
    id: string;
    amount: number;
    method: string;
    paidAt: Date;
    receivedByName: string;
  }>;
};

const orderFields = {
  id: orders.id,
  orderCode: orders.orderCode,
  customerId: orders.customerId,
  customerName: customers.name,
  customerPhone: customers.phone,
  status: orders.status,
  paymentStatus: orders.paymentStatus,
  totalAmount: orders.totalAmount,
  intakeDate: orders.intakeDate,
  estimatedDone: orders.estimatedDone,
  completedAt: orders.completedAt,
  notes: orders.notes,
};

const itemFields = {
  id: orderItems.id,
  orderId: orderItems.orderId,
  serviceId: orderItems.serviceId,
  serviceName: orderItems.serviceName,
  unit: orderItems.unit,
  qty: orderItems.qty,
  unitPrice: orderItems.unitPrice,
  subtotal: orderItems.subtotal,
};

async function itemsByOrder(orderIds: string[]) {
  const grouped = new Map<string, OrderItemView[]>();
  if (orderIds.length === 0) return grouped;
  const rows = await db
    .select(itemFields)
    .from(orderItems)
    .where(inArray(orderItems.orderId, orderIds))
    .orderBy(orderItems.createdAt);
  for (const row of rows) {
    const list = grouped.get(row.orderId) ?? [];
    list.push({
      id: row.id,
      serviceId: row.serviceId,
      serviceName: row.serviceName,
      unit: row.unit,
      qty: Number(row.qty),
      unitPrice: row.unitPrice,
      subtotal: row.subtotal,
    });
    grouped.set(row.orderId, list);
  }
  return grouped;
}

type OrderRow = Omit<OrderListRow, "status" | "items"> & { status: string };

function toListRow(row: OrderRow, items: OrderItemView[]): OrderListRow {
  return { ...row, status: row.status as OrderStatus, items };
}

export async function listOrders(
  input: ListOrdersInput = { scope: "all", q: "", limit: 200 },
) {
  const conditions: SQL[] = [];
  if (input.scope === "active") {
    conditions.push(inArray(orders.status, ACTIVE_STATUSES));
  } else if (input.scope === "history") {
    conditions.push(inArray(orders.status, ["sudah_diambil", "dibatalkan"]));
  }
  if (input.status) conditions.push(eq(orders.status, input.status));
  if (input.q) {
    const search = or(
      ilike(customers.name, `%${input.q}%`),
      ilike(orders.orderCode, `%${input.q}%`),
    );
    if (search) conditions.push(search);
  }

  const rows = await db
    .select(orderFields)
    .from(orders)
    .innerJoin(customers, eq(customers.id, orders.customerId))
    .where(conditions.length ? and(...conditions) : undefined)
    .orderBy(desc(orders.createdAt), desc(orders.id))
    .limit(input.limit);

  const grouped = await itemsByOrder(rows.map((row) => row.id));
  return rows.map((row) => toListRow(row, grouped.get(row.id) ?? []));
}

export async function getOrderDetail(id: string): Promise<OrderDetail | null> {
  const [row] = await db
    .select({
      ...orderFields,
      staffName: user.name,
      customerAddress: customers.address,
      customerNotes: customers.notes,
    })
    .from(orders)
    .innerJoin(customers, eq(customers.id, orders.customerId))
    .innerJoin(user, eq(user.id, orders.staffId))
    .where(eq(orders.id, id))
    .limit(1);
  if (!row) return null;

  const [items, invoiceRows, historyRows, paymentRows] = await Promise.all([
    itemsByOrder([id]),
    db.select().from(invoices).where(eq(invoices.orderId, id)).limit(1),
    db
      .select({
        id: orderStatusHistory.id,
        status: orderStatusHistory.status,
        note: orderStatusHistory.note,
        createdAt: orderStatusHistory.createdAt,
        changedByName: user.name,
      })
      .from(orderStatusHistory)
      .innerJoin(user, eq(user.id, orderStatusHistory.changedBy))
      .where(eq(orderStatusHistory.orderId, id))
      .orderBy(orderStatusHistory.createdAt),
    db
      .select({
        id: payments.id,
        amount: payments.amount,
        method: payments.method,
        paidAt: payments.paidAt,
        receivedByName: user.name,
      })
      .from(payments)
      .innerJoin(invoices, eq(invoices.id, payments.invoiceId))
      .innerJoin(user, eq(user.id, payments.receivedBy))
      .where(eq(invoices.orderId, id))
      .orderBy(desc(payments.paidAt)),
  ]);

  const invoice = invoiceRows[0]
    ? {
        id: invoiceRows[0].id,
        invoiceNumber: invoiceRows[0].invoiceNumber,
        issuedAt: invoiceRows[0].issuedAt,
        totalAmount: invoiceRows[0].totalAmount,
        paymentStatus: invoiceRows[0].paymentStatus,
        paidAt: invoiceRows[0].paidAt,
      }
    : null;

  return {
    ...row,
    status: row.status as OrderStatus,
    customer: {
      id: row.customerId,
      name: row.customerName,
      phone: row.customerPhone,
      address: row.customerAddress,
      notes: row.customerNotes,
    },
    items: items.get(id) ?? [],
    invoice,
    history: historyRows,
    payments: paymentRows,
  };
}

export type LatestOrderPreview = {
  id: string;
  orderCode: string;
  invoiceNumber: string | null;
  customerName: string;
  totalAmount: number;
  items: Array<{
    serviceName: string;
    qty: number;
    unit: string;
    subtotal: number;
  }>;
};

export async function getLatestOrderPreview(): Promise<LatestOrderPreview | null> {
  const [order] = await db
    .select({
      id: orders.id,
      orderCode: orders.orderCode,
      invoiceNumber: invoices.invoiceNumber,
      customerName: customers.name,
      totalAmount: orders.totalAmount,
    })
    .from(orders)
    .innerJoin(customers, eq(customers.id, orders.customerId))
    .leftJoin(invoices, eq(invoices.orderId, orders.id))
    .orderBy(desc(orders.createdAt), desc(orders.id))
    .limit(1);
  if (!order) return null;
  const items = await itemsByOrder([order.id]);
  return {
    ...order,
    items: (items.get(order.id) ?? []).map((item) => ({
      serviceName: item.serviceName,
      qty: item.qty,
      unit: item.unit,
      subtotal: item.subtotal,
    })),
  };
}

export type ServiceEarningsData = {
  days: Array<{ key: string; label: string; date: string }>;
  series: Array<{ name: string; total: number; values: number[] }>;
  total: number;
};

async function getServiceEarnings(): Promise<ServiceEarningsData> {
  const now = new Date();
  const rangeStart = addDays(startOfJakartaDay(now), -6);
  const days = Array.from({ length: 7 }, (_, index) =>
    addDays(rangeStart, index),
  );
  const dayIndex = new Map(
    days.map((day, index) => [formatDateInput(day), index]),
  );

  const rows = await db
    .select({
      name: orderItems.serviceName,
      day: sql<string>`to_char(${invoices.paidAt} at time zone 'Asia/Jakarta', 'YYYY-MM-DD')`,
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
    .groupBy(
      orderItems.serviceName,
      sql`to_char(${invoices.paidAt} at time zone 'Asia/Jakarta', 'YYYY-MM-DD')`,
    );

  const byService = new Map<string, number[]>();
  for (const row of rows) {
    const index = dayIndex.get(row.day);
    if (index === undefined) continue;
    const values = byService.get(row.name) ?? days.map(() => 0);
    values[index] = row.amount;
    byService.set(row.name, values);
  }

  const series = [...byService.entries()]
    .map(([name, values]) => ({
      name,
      values,
      total: values.reduce((sum, value) => sum + value, 0),
    }))
    .sort((a, b) => b.total - a.total);

  return {
    days: days.map((day) => ({
      key: formatDateInput(day),
      label: new Intl.DateTimeFormat("id-ID", {
        weekday: "short",
        timeZone: "Asia/Jakarta",
      }).format(day),
      date: new Intl.DateTimeFormat("id-ID", {
        day: "numeric",
        month: "short",
        timeZone: "Asia/Jakarta",
      }).format(day),
    })),
    series,
    total: series.reduce((sum, item) => sum + item.total, 0),
  };
}

export async function getDashboardData() {
  const startOfToday = startOfJakartaDay();

  const [
    activeOrders,
    ready,
    unpaid,
    completedToday,
    newToday,
    activeCount,
    earnings,
  ] = await Promise.all([
    listOrders({ scope: "active", q: "", limit: 200 }),
    db
      .select({ value: sql<number>`count(*)::int` })
      .from(orders)
      .where(eq(orders.status, "siap_diambil")),
    db
      .select({
        value: sql<number>`coalesce(sum(${orders.totalAmount}), 0)::int`,
      })
      .from(orders)
      .where(
        and(
          inArray(orders.status, ACTIVE_STATUSES),
          eq(orders.paymentStatus, "belum_lunas"),
        ),
      ),
    db
      .select({ value: sql<number>`count(*)::int` })
      .from(orders)
      .where(
        and(
          eq(orders.status, "sudah_diambil"),
          gte(orders.completedAt, startOfToday),
        ),
      ),
    db
      .select({ value: sql<number>`count(*)::int` })
      .from(orders)
      .where(gte(orders.intakeDate, startOfToday)),
    db
      .select({ value: sql<number>`count(*)::int` })
      .from(orders)
      .where(inArray(orders.status, ACTIVE_STATUSES)),
    getServiceEarnings(),
  ]);

  return {
    orders: activeOrders,
    stats: {
      active: activeCount[0]?.value ?? 0,
      ready: ready[0]?.value ?? 0,
      unpaidTotal: unpaid[0]?.value ?? 0,
      completedToday: completedToday[0]?.value ?? 0,
      newToday: newToday[0]?.value ?? 0,
    },
    earnings,
  };
}

export type CreateOrderResult =
  | {
      ok: true;
      id: string;
      orderCode: string;
      invoiceNumber: string;
      totalAmount: number;
    }
  | {
      ok: false;
      code:
        | "CUSTOMER_NOT_FOUND"
        | "SERVICE_NOT_FOUND"
        | "INACTIVE_SERVICE"
        | "INVALID_QTY"
        | "CODE_CONFLICT";
      message: string;
    };

function jakartaYmd() {
  return formatDateInput(new Date()).slice(2).replaceAll("-", "");
}

export async function createOrder(
  staffId: string,
  input: CreateOrderInput,
): Promise<CreateOrderResult> {
  let customerId = input.customerId;
  if (!customerId && input.newCustomer) {
    const [customer] = await db
      .insert(customers)
      .values({
        name: input.newCustomer.name,
        phone: input.newCustomer.phone,
        address: input.newCustomer.address || null,
        notes: input.newCustomer.notes || null,
      })
      .returning({ id: customers.id });
    customerId = customer.id;
  }
  if (!customerId) {
    return {
      ok: false,
      code: "CUSTOMER_NOT_FOUND",
      message: "Pelanggan belum dipilih.",
    };
  }

  const [customer] = await db
    .select({ id: customers.id })
    .from(customers)
    .where(eq(customers.id, customerId))
    .limit(1);
  if (!customer) {
    return {
      ok: false,
      code: "CUSTOMER_NOT_FOUND",
      message: "Pelanggan tidak ditemukan.",
    };
  }
  const resolvedCustomerId = customerId;

  const serviceIds = [...new Set(input.items.map((item) => item.serviceId))];
  const serviceRows = await db
    .select({
      id: services.id,
      name: services.name,
      unit: services.unit,
      price: services.price,
      isActive: services.isActive,
    })
    .from(services)
    .where(inArray(services.id, serviceIds));
  const serviceMap = new Map(serviceRows.map((row) => [row.id, row]));

  for (const item of input.items) {
    const service = serviceMap.get(item.serviceId);
    if (!service) {
      return {
        ok: false,
        code: "SERVICE_NOT_FOUND",
        message: "Layanan tidak ditemukan.",
      };
    }
    if (!service.isActive) {
      return {
        ok: false,
        code: "INACTIVE_SERVICE",
        message: `${service.name} sedang nonaktif.`,
      };
    }
    if (service.unit === "pcs" && !Number.isInteger(item.qty)) {
      return {
        ok: false,
        code: "INVALID_QTY",
        message: `${service.name} harus dihitung per pcs.`,
      };
    }
    if (service.unit === "kg" && item.qty < 0.5) {
      return {
        ok: false,
        code: "INVALID_QTY",
        message: `${service.name} minimal 0,5 kg.`,
      };
    }
  }

  const lines = input.items.map((item) => {
    const service = serviceMap.get(item.serviceId)!;
    const qty = Number(item.qty.toFixed(2));
    return {
      serviceId: service.id,
      serviceName: service.name,
      unit: service.unit,
      qty,
      unitPrice: service.price,
      subtotal: Math.round(qty * service.price),
    };
  });
  const totalAmount = lines.reduce((sum, line) => sum + line.subtotal, 0);
  const outlet = await getOutletSettings();
  const ymd = jakartaYmd();
  const estimatedDone = new Date(input.estimatedDone);

  for (let attempt = 0; attempt < 4; attempt += 1) {
    try {
      const result = await db.transaction(async (tx) => {
        const [last] = await tx
          .select({ orderCode: orders.orderCode })
          .from(orders)
          .where(like(orders.orderCode, `${outlet.orderPrefix}-${ymd}-%`))
          .orderBy(desc(orders.orderCode))
          .limit(1);
        const previous = last ? Number(last.orderCode.split("-").at(-1)) : 0;
        const sequence = String(
          (Number.isFinite(previous) ? previous : 0) + 1,
        ).padStart(3, "0");
        const orderCode = `${outlet.orderPrefix}-${ymd}-${sequence}`;
        const invoiceNumber = `${outlet.invoicePrefix}-${ymd}-${sequence}`;

        const [order] = await tx
          .insert(orders)
          .values({
            orderCode,
            customerId: resolvedCustomerId,
            staffId,
            status: "diterima",
            intakeDate: new Date(),
            estimatedDone,
            totalAmount,
            paymentStatus: input.paymentStatus,
            notes: input.notes || null,
          })
          .returning({ id: orders.id });

        await tx.insert(orderItems).values(
          lines.map((line) => ({
            orderId: order.id,
            serviceId: line.serviceId,
            serviceName: line.serviceName,
            unit: line.unit,
            qty: line.qty.toFixed(2),
            unitPrice: line.unitPrice,
            subtotal: line.subtotal,
          })),
        );

        await tx.insert(invoices).values({
          invoiceNumber,
          orderId: order.id,
          totalAmount,
          paymentStatus: input.paymentStatus,
          paidAt: input.paymentStatus === "lunas" ? new Date() : null,
        });

        await tx.insert(orderStatusHistory).values({
          orderId: order.id,
          status: "diterima",
          changedBy: staffId,
          note: "Pesanan dicatat.",
        });

        if (input.paymentStatus === "lunas" && input.paymentMethod) {
          const [invoice] = await tx
            .select({ id: invoices.id })
            .from(invoices)
            .where(eq(invoices.orderId, order.id))
            .limit(1);
          await tx.insert(payments).values({
            invoiceId: invoice.id,
            amount: totalAmount,
            method: input.paymentMethod,
            receivedBy: staffId,
          });
          await tx.insert(orderStatusHistory).values({
            orderId: order.id,
            status: "lunas",
            changedBy: staffId,
            note: `Pembayaran ${input.paymentMethod} diterima.`,
          });
        }

        return { id: order.id, orderCode, invoiceNumber };
      });
      return { ok: true, ...result, totalAmount };
    } catch (error) {
      if ((error as { code?: string }).code === "23505") continue;
      throw error;
    }
  }

  return {
    ok: false,
    code: "CODE_CONFLICT",
    message: "Kode pesanan bentrok. Coba simpan sekali lagi.",
  };
}

export type StatusUpdateResult =
  | { ok: true }
  | { ok: false; code: "NOT_FOUND" | "INVALID_TRANSITION"; message: string };

export async function updateOrderStatus(
  staffId: string,
  orderId: string,
  input: UpdateOrderStatusInput,
): Promise<StatusUpdateResult> {
  const [order] = await db
    .select({ id: orders.id, status: orders.status })
    .from(orders)
    .where(eq(orders.id, orderId))
    .limit(1);
  if (!order)
    return {
      ok: false,
      code: "NOT_FOUND",
      message: "Pesanan tidak ditemukan.",
    };

  const current = order.status as OrderStatus;
  if (input.status === "dibatalkan") {
    if (!CANCELLABLE_STATUSES.includes(current)) {
      return {
        ok: false,
        code: "INVALID_TRANSITION",
        message: "Pesanan ini tidak bisa dibatalkan lagi.",
      };
    }
  } else if (NEXT_STATUS[current] !== input.status) {
    return {
      ok: false,
      code: "INVALID_TRANSITION",
      message: "Status harus mengikuti urutan tahapan cucian.",
    };
  }

  await db.transaction(async (tx) => {
    await tx
      .update(orders)
      .set({
        status: input.status,
        completedAt: input.status === "sudah_diambil" ? new Date() : undefined,
      })
      .where(eq(orders.id, orderId));
    await tx.insert(orderStatusHistory).values({
      orderId,
      status: input.status,
      changedBy: staffId,
      note: input.note || null,
    });
  });

  return { ok: true };
}

export type MarkPaidResult =
  | { ok: true; alreadyPaid: boolean }
  | { ok: false; code: "NOT_FOUND"; message: string };

export async function markInvoicePaid(
  staffId: string,
  orderId: string,
  input: MarkPaidInput,
): Promise<MarkPaidResult> {
  const [row] = await db
    .select({
      orderId: orders.id,
      totalAmount: orders.totalAmount,
      invoiceId: invoices.id,
      paymentStatus: invoices.paymentStatus,
    })
    .from(orders)
    .innerJoin(invoices, eq(invoices.orderId, orders.id))
    .where(eq(orders.id, orderId))
    .limit(1);
  if (!row)
    return {
      ok: false,
      code: "NOT_FOUND",
      message: "Pesanan tidak ditemukan.",
    };
  if (row.paymentStatus === "lunas") return { ok: true, alreadyPaid: true };

  await db.transaction(async (tx) => {
    const paidAt = new Date();
    await tx
      .update(invoices)
      .set({ paymentStatus: "lunas", paidAt })
      .where(eq(invoices.id, row.invoiceId));
    await tx
      .update(orders)
      .set({ paymentStatus: "lunas" })
      .where(eq(orders.id, orderId));
    await tx.insert(payments).values({
      invoiceId: row.invoiceId,
      amount: row.totalAmount,
      method: input.method,
      receivedBy: staffId,
      paidAt,
    });
    await tx.insert(orderStatusHistory).values({
      orderId,
      status: "lunas",
      changedBy: staffId,
      note: `Pembayaran ${input.method} diterima.`,
    });
  });

  return { ok: true, alreadyPaid: false };
}

export async function getOrderIdByCode(code: string) {
  const [row] = await db
    .select({ id: orders.id })
    .from(orders)
    .where(eq(orders.orderCode, code.trim().toUpperCase()))
    .limit(1);
  return row?.id ?? null;
}

export type TrackingResult = {
  orderCode: string;
  status: OrderStatus;
  intakeDate: Date;
  estimatedDone: Date | null;
  completedAt: Date | null;
  customerName: string;
  items: OrderItemView[];
  totalAmount: number;
  paymentStatus: string;
  invoiceNumber: string | null;
  paidAt: Date | null;
  paymentMethod: string | null;
  notes: string | null;
  history: Array<{ status: string; note: string | null; createdAt: Date }>;
  outlet: {
    name: string;
    address: string;
    phone: string;
    openTime: string;
    closeTime: string;
    openDays: string;
    showPhone: boolean;
  };
};

export async function trackOrder(
  code: string,
  phone: string,
): Promise<TrackingResult | null> {
  const [row] = await db
    .select({
      ...orderFields,
      invoiceNumber: invoices.invoiceNumber,
      paidAt: invoices.paidAt,
    })
    .from(orders)
    .innerJoin(customers, eq(customers.id, orders.customerId))
    .leftJoin(invoices, eq(invoices.orderId, orders.id))
    .where(
      and(
        eq(orders.orderCode, code.trim().toUpperCase()),
        eq(customers.phone, phone),
      ),
    )
    .limit(1);
  if (!row) return null;

  const [items, historyRows, paymentRows, outlet] = await Promise.all([
    itemsByOrder([row.id]),
    db
      .select({
        status: orderStatusHistory.status,
        note: orderStatusHistory.note,
        createdAt: orderStatusHistory.createdAt,
      })
      .from(orderStatusHistory)
      .where(eq(orderStatusHistory.orderId, row.id))
      .orderBy(orderStatusHistory.createdAt),
    row.invoiceNumber
      ? db
          .select({ method: payments.method, paidAt: payments.paidAt })
          .from(payments)
          .innerJoin(invoices, eq(invoices.id, payments.invoiceId))
          .where(eq(invoices.orderId, row.id))
          .orderBy(desc(payments.paidAt))
          .limit(1)
      : Promise.resolve([]),
    getOutletSettings(),
  ]);

  return {
    orderCode: row.orderCode,
    status: row.status as OrderStatus,
    intakeDate: row.intakeDate,
    estimatedDone: row.estimatedDone,
    completedAt: row.completedAt,
    customerName: row.customerName,
    items: items.get(row.id) ?? [],
    totalAmount: row.totalAmount,
    paymentStatus: row.paymentStatus,
    invoiceNumber: row.invoiceNumber,
    paidAt: row.paidAt,
    paymentMethod: paymentRows[0]?.method ?? null,
    notes: row.notes,
    history: historyRows,
    outlet: {
      name: outlet.name,
      address: outlet.address,
      phone: outlet.phone,
      openTime: outlet.openTime,
      closeTime: outlet.closeTime,
      openDays: outlet.openDays,
      showPhone: outlet.showPhone,
    },
  };
}
