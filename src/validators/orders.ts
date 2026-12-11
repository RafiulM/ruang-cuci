import { z } from "zod";
import { PAYMENT_METHODS, STATUS_FLOW } from "@/lib/order-status";
import {
  customerAddress,
  customerName,
  customerNotes,
  customerPhone,
} from "./customers";

export const orderIdSchema = z.string().uuid();

export const orderItemSchema = z
  .object({
    serviceId: z.string().uuid(),
    qty: z.coerce.number().positive().max(100),
  })
  .strict();

export const newOrderCustomerSchema = z
  .object({
    name: customerName,
    phone: customerPhone,
    address: customerAddress.default(""),
    notes: customerNotes.default(""),
  })
  .strict();

export const createOrderSchema = z
  .object({
    customerId: z.string().uuid().optional(),
    newCustomer: newOrderCustomerSchema.optional(),
    items: z.array(orderItemSchema).min(1).max(10),
    estimatedDone: z
      .string()
      .trim()
      .refine(
        (value) => !Number.isNaN(Date.parse(value)),
        "Estimasi selesai tidak valid.",
      ),
    notes: z.string().trim().max(1000).default(""),
    paymentStatus: z.enum(["belum_lunas", "lunas"]).default("belum_lunas"),
    paymentMethod: z.enum(PAYMENT_METHODS).optional(),
  })
  .strict()
  .refine(
    (value) => Boolean(value.customerId) !== Boolean(value.newCustomer),
    "Pilih pelanggan lama atau isi pelanggan baru, tidak keduanya.",
  )
  .refine(
    (value) =>
      value.paymentStatus === "belum_lunas" || Boolean(value.paymentMethod),
    "Pilih metode pembayaran untuk invoice lunas.",
  )
  .refine(
    (value) =>
      new Set(value.items.map((item) => item.serviceId)).size ===
      value.items.length,
    "Layanan yang sama tidak boleh ditambahkan dua kali.",
  );

export const updateOrderStatusSchema = z
  .object({
    status: z.enum([...STATUS_FLOW.slice(1), "dibatalkan"]),
    note: z.string().trim().max(500).optional(),
  })
  .strict();

export const markPaidSchema = z
  .object({
    method: z.enum(PAYMENT_METHODS),
  })
  .strict();

export const listOrdersSchema = z
  .object({
    scope: z.enum(["active", "all", "history"]).default("active"),
    q: z.string().trim().max(100).default(""),
    status: z
      .enum([
        "diterima",
        "dicuci",
        "dikeringkan",
        "siap_diambil",
        "sudah_diambil",
        "dibatalkan",
      ])
      .optional(),
    limit: z.coerce.number().int().min(1).max(200).default(200),
  })
  .strict();

export const reportPeriodSchema = z
  .object({
    periode: z.enum(["hari", "7h", "30h"]).default("7h"),
  })
  .strict();

export type CreateOrderInput = z.infer<typeof createOrderSchema>;
export type UpdateOrderStatusInput = z.infer<typeof updateOrderStatusSchema>;
export type MarkPaidInput = z.infer<typeof markPaidSchema>;
export type ListOrdersInput = z.infer<typeof listOrdersSchema>;
