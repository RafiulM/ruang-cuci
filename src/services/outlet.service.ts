import "server-only";
import { eq } from "drizzle-orm";
import { db } from "@/db";
import { outletSettings } from "@/db/schema";
import type { UpdateOutletInput } from "@/validators/outlet";

const DEFAULT_SETTINGS = {
  id: "default",
  name: "Ruang Cuci",
  address: "Jl. Cibubur Raya No. 24, Jakarta Timur",
  phone: "0812-9000-1122",
  invoiceFooter:
    "Terima kasih sudah mencuci di Ruang Cuci. Cucian yang tidak diambil lebih dari 7 hari akan kami hubungi.",
  openTime: "08:00",
  closeTime: "20:00",
  openDays: "1,2,3,4,5,6,0",
  orderPrefix: "LDY",
  invoicePrefix: "INV",
  showPhone: true,
};

export async function getOutletSettings() {
  const [existing] = await db
    .select()
    .from(outletSettings)
    .where(eq(outletSettings.id, "default"))
    .limit(1);
  if (existing) return existing;

  // Safe for a fresh database where the seed migration was skipped.
  await db
    .insert(outletSettings)
    .values(DEFAULT_SETTINGS)
    .onConflictDoNothing();
  const [created] = await db
    .select()
    .from(outletSettings)
    .where(eq(outletSettings.id, "default"))
    .limit(1);
  return created ?? { ...DEFAULT_SETTINGS, updatedAt: new Date() };
}

export async function updateOutletSettings(input: UpdateOutletInput) {
  await getOutletSettings();
  const [updated] = await db
    .update(outletSettings)
    .set(input)
    .where(eq(outletSettings.id, "default"))
    .returning();
  return updated;
}
