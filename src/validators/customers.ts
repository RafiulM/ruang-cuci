import { z } from "zod";
import { normalizePhone } from "@/lib/format";

export const customerName = z.string().trim().min(1).max(100);
export const customerPhone = z
  .string()
  .trim()
  .min(8)
  .max(24)
  .refine(
    (value) => normalizePhone(value).length >= 8,
    "Nomor HP minimal 8 digit.",
  )
  .refine(
    (value) => normalizePhone(value).length <= 15,
    "Nomor HP terlalu panjang.",
  )
  .transform(normalizePhone);
export const customerAddress = z.string().trim().max(300);
export const customerNotes = z.string().trim().max(500);

export const createCustomerSchema = z
  .object({
    name: customerName,
    phone: customerPhone,
    address: customerAddress.default(""),
    notes: customerNotes.default(""),
  })
  .strict();

export const updateCustomerSchema = z
  .object({
    name: customerName.optional(),
    phone: customerPhone.optional(),
    address: customerAddress.optional(),
    notes: customerNotes.optional(),
  })
  .strict()
  .refine(
    (value) => Object.values(value).some((field) => field !== undefined),
    "Provide at least one field to update.",
  );

export const customerIdSchema = z.string().uuid();

export const listCustomersSchema = z
  .object({
    q: z.string().trim().max(100).default(""),
    sort: z.enum(["name-asc", "name-desc", "orders"]).default("name-asc"),
    limit: z.coerce.number().int().min(1).max(200).default(200),
  })
  .strict();

export type CreateCustomerInput = z.infer<typeof createCustomerSchema>;
export type UpdateCustomerInput = z.infer<typeof updateCustomerSchema>;
export type ListCustomersInput = z.infer<typeof listCustomersSchema>;
