import { z } from "zod";

export const serviceName = z.string().trim().min(1).max(100);
export const serviceUnit = z.enum(["kg", "pcs"]);
export const servicePrice = z.coerce.number().int().min(500).max(10_000_000);
export const serviceDays = z.coerce.number().int().min(1).max(14);

export const createServiceSchema = z
  .object({
    name: serviceName,
    unit: serviceUnit,
    price: servicePrice,
    estimatedDays: serviceDays,
    isActive: z.boolean().default(true),
  })
  .strict();

export const updateServiceSchema = z
  .object({
    name: serviceName.optional(),
    unit: serviceUnit.optional(),
    price: servicePrice.optional(),
    estimatedDays: serviceDays.optional(),
    isActive: z.boolean().optional(),
  })
  .strict()
  .refine(
    (value) => Object.values(value).some((field) => field !== undefined),
    "Provide at least one field to update.",
  );

export const serviceIdSchema = z.string().uuid();
export const listServicesSchema = z
  .object({
    includeInactive: z
      .enum(["true", "false"])
      .default("true")
      .transform((value) => value === "true"),
  })
  .strict();

export type CreateServiceInput = z.infer<typeof createServiceSchema>;
export type UpdateServiceInput = z.infer<typeof updateServiceSchema>;
