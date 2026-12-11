import type { Metadata } from "next";
import { getLatestOrderPreview } from "@/services/orders.service";
import { getOutletSettings } from "@/services/outlet.service";
import { requireSession } from "@/lib/session";
import { SettingsClient } from "./settings-client";

export const metadata: Metadata = { title: "Pengaturan outlet" };
export const runtime = "nodejs";

export default async function SettingsPage() {
  const { user } = await requireSession();
  const [outlet, preview] = await Promise.all([
    getOutletSettings(),
    getLatestOrderPreview(),
  ]);
  return (
    <SettingsClient
      user={{ name: user.name, email: user.email }}
      preview={preview}
      outlet={{
        name: outlet.name,
        address: outlet.address,
        phone: outlet.phone,
        invoiceFooter: outlet.invoiceFooter ?? "",
        openTime: outlet.openTime,
        closeTime: outlet.closeTime,
        openDays: outlet.openDays,
        orderPrefix: outlet.orderPrefix,
        invoicePrefix: outlet.invoicePrefix,
        showPhone: outlet.showPhone,
      }}
    />
  );
}
