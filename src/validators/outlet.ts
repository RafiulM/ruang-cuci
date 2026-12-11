import { z } from "zod";
import { normalizePhone } from "@/lib/format";

export const updateOutletSchema = z
  .object({
    name: z.string().trim().min(1).max(100).optional(),
    address: z.string().trim().max(300).optional(),
    phone: z.string().trim().max(24).optional(),
    invoiceFooter: z.string().trim().max(500).optional(),
    openTime: z
      .string()
      .regex(/^([01]\d|2[0-3]):[0-5]\d$/, "Jam buka tidak valid.")
      .optional(),
    closeTime: z
      .string()
      .regex(/^([01]\d|2[0-3]):[0-5]\d$/, "Jam tutup tidak valid.")
      .optional(),
    openDays: z
      .string()
      .regex(/^[0-6](,[0-6])*$/, "Hari buka tidak valid.")
      .optional(),
    orderPrefix: z
      .string()
      .trim()
      .min(2)
      .max(6)
      .regex(/^[A-Za-z0-9]+$/, "Awalan hanya boleh huruf dan angka.")
      .transform((value) => value.toUpperCase())
      .optional(),
    invoicePrefix: z
      .string()
      .trim()
      .min(2)
      .max(6)
      .regex(/^[A-Za-z0-9]+$/, "Awalan hanya boleh huruf dan angka.")
      .transform((value) => value.toUpperCase())
      .optional(),
    showPhone: z.boolean().optional(),
  })
  .strict()
  .refine(
    (value) => Object.values(value).some((field) => field !== undefined),
    "Provide at least one field to update.",
  );

export type UpdateOutletInput = z.infer<typeof updateOutletSchema>;

export const trackOrderSchema = z
  .object({
    code: z.string().trim().min(3).max(40),
    phone: z
      .string()
      .trim()
      .min(8)
      .max(24)
      .transform(normalizePhone)
      .refine(
        (value) => value.length >= 8 && value.length <= 15,
        "Nomor HP tidak valid.",
      ),
  })
  .strict();

export type TrackOrderInput = z.infer<typeof trackOrderSchema>;
