import type { Metadata } from "next";
import Link from "next/link";
import { ShieldCheck, WashingMachine } from "lucide-react";
import { PublicHeader } from "@/components/public-header";
import { TrackingPanel } from "@/components/tracking-panel";
import { getOutletSettings } from "@/services/outlet.service";

export const metadata: Metadata = {
  title: "Lacak pesanan — Ruang Cuci",
  description:
    "Masukkan kode pesanan dan nomor HP untuk melihat status cucian, estimasi selesai, dan total tagihan.",
};

export const runtime = "nodejs";

export default async function TrackPage({
  searchParams,
}: {
  searchParams: Promise<{ code?: string | string[] }>;
}) {
  const params = await searchParams;
  const initialCode =
    typeof params.code === "string" ? params.code.toUpperCase() : "";
  const outlet = await getOutletSettings();

  return (
    <div className="min-h-screen bg-background">
      <PublicHeader active="lacak" />
      <main id="main-content">
        <TrackingPanel
          initialCode={initialCode}
          outlet={{
            name: outlet.name,
            address: outlet.address,
            phone: outlet.phone,
            openTime: outlet.openTime,
            closeTime: outlet.closeTime,
            showPhone: outlet.showPhone,
          }}
        />
      </main>

      <footer className="border-t bg-card">
        <div className="mx-auto flex w-full max-w-[1180px] flex-wrap items-center justify-between gap-4 px-5 py-5 text-xs text-muted-foreground sm:px-8">
          <span className="inline-flex items-center gap-2">
            <WashingMachine
              className="size-4 text-primary"
              aria-hidden="true"
            />
            © 2026 {outlet.name} · {outlet.address}
          </span>
          <span className="inline-flex items-center gap-2">
            <ShieldCheck className="size-4 text-primary" aria-hidden="true" />
            Halaman publik · tanpa akun
          </span>
          <Link
            href="/login"
            className="font-semibold text-primary hover:underline"
          >
            Masuk staff
          </Link>
        </div>
      </footer>
    </div>
  );
}
