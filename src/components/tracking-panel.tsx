"use client";

import { useState, type FormEvent } from "react";
import Link from "next/link";
import {
  Check,
  Clock3,
  MapPin,
  PackageCheck,
  RotateCcw,
  Search,
  SearchX,
  ShieldCheck,
  Store,
  Ticket,
  Wallet,
} from "lucide-react";
import { cn } from "cn";
import {
  formatDateTime,
  formatQty,
  formatRupiah,
  maskPhone,
} from "@/lib/format";
import {
  PAYMENT_METHOD_LABEL,
  STATUS_META,
  type OrderStatus,
} from "@/lib/order-status";

type TrackingResult = {
  orderCode: string;
  status: OrderStatus;
  intakeDate: string;
  estimatedDone: string | null;
  completedAt: string | null;
  customerName: string;
  items: Array<{
    id: string;
    serviceName: string;
    unit: string;
    qty: number;
    unitPrice: number;
    subtotal: number;
  }>;
  totalAmount: number;
  paymentStatus: string;
  invoiceNumber: string | null;
  paidAt: string | null;
  paymentMethod: string | null;
  notes: string | null;
  history: Array<{ status: string; note: string | null; createdAt: string }>;
  outlet: {
    name: string;
    address: string;
    phone: string;
    openTime: string;
    closeTime: string;
    showPhone: boolean;
  };
};

const TRACK_STAGES: Array<{
  id: OrderStatus;
  label: string;
  icon: typeof Clock3;
}> = [
  { id: "diterima", label: "Diterima", icon: Ticket },
  { id: "dicuci", label: "Dicuci", icon: Clock3 },
  { id: "dikeringkan", label: "Disetrika", icon: Check },
  { id: "siap_diambil", label: "Siap diambil", icon: PackageCheck },
  { id: "sudah_diambil", label: "Sudah diambil", icon: Check },
];

export function TrackingPanel({
  initialCode,
  outlet,
}: {
  initialCode: string;
  outlet: {
    name: string;
    address: string;
    phone: string;
    openTime: string;
    closeTime: string;
    showPhone: boolean;
  };
}) {
  const [code, setCode] = useState(initialCode);
  const [phone, setPhone] = useState("");
  const [pending, setPending] = useState(false);
  const [error, setError] = useState("");
  const [result, setResult] = useState<TrackingResult | null>(null);

  async function onSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (pending) return;
    if (!code.trim() || !phone.trim()) {
      setError(
        "Kode pesanan dan nomor HP harus diisi supaya data cucianmu bisa dibuka.",
      );
      setResult(null);
      return;
    }
    setPending(true);
    setError("");
    try {
      const response = await fetch("/api/track", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ code: code.trim(), phone: phone.trim() }),
      });
      const payload = await response.json();
      if (!response.ok) {
        setError(
          payload?.error?.message ??
            "Pesanan tidak ditemukan. Periksa kode dan nomor HP kamu.",
        );
        setResult(null);
        return;
      }
      setResult(payload.data as TrackingResult);
      window.setTimeout(() => {
        document
          .getElementById("hasil-lacak")
          ?.scrollIntoView({ behavior: "smooth", block: "start" });
      }, 50);
    } catch {
      setError(
        "Tidak bisa menghubungi server. Periksa koneksi lalu coba lagi.",
      );
    } finally {
      setPending(false);
    }
  }

  function reset() {
    setResult(null);
    setError("");
    setCode("");
    setPhone("");
  }

  const currentIndex = result
    ? Math.max(
        0,
        TRACK_STAGES.findIndex((stage) => stage.id === result.status),
      )
    : 0;
  const cancelled = result?.status === "dibatalkan";
  const stageTime = (id: OrderStatus) =>
    result?.history.find((entry) => entry.status === id)?.createdAt;

  return (
    <>
      <section className="hero-glow relative overflow-hidden">
        <div className="mx-auto grid w-full max-w-[1180px] items-center gap-8 px-5 py-10 pb-14 sm:px-8 lg:grid-cols-[1.05fr_0.95fr] lg:gap-14 lg:py-16">
          <div className="flex flex-col items-start gap-4">
            <span className="inline-flex items-center gap-2 rounded-full bg-primary-soft px-4 py-2 text-[11px] font-bold tracking-[0.08em] text-primary uppercase">
              <span
                className="size-2 rounded-full bg-accent"
                aria-hidden="true"
              />
              Lacak pesanan
            </span>
            <h1 className="font-serif text-3xl font-semibold leading-[1.08] tracking-tight sm:text-5xl">
              Cucianmu sekarang
              <br />
              di tahap <em className="italic text-primary">mana?</em>
            </h1>
            <p className="max-w-[560px] text-base leading-7 text-muted-foreground">
              Masukkan kode pesanan dan nomor HP yang kamu berikan saat mencuci.
              Status terbaru, estimasi selesai, dan total tagihan langsung
              muncul — tanpa perlu akun.
            </p>
            <div className="flex flex-wrap gap-x-5 gap-y-2">
              {[
                "Tanpa akun",
                "Tanpa perlu telepon",
                "Data hanya kamu & outlet",
              ].map((item) => (
                <span
                  key={item}
                  className="inline-flex items-center gap-2 text-sm font-medium text-muted-foreground"
                >
                  <Check className="size-4 text-success" aria-hidden="true" />
                  {item}
                </span>
              ))}
            </div>
          </div>

          <form
            onSubmit={onSubmit}
            className="flex flex-col gap-4 rounded-[28px] border bg-card p-6 shadow-card sm:p-7"
            noValidate
          >
            <div className="flex flex-col gap-1">
              <h2 className="text-xl font-bold">Lihat status cucian</h2>
              <p className="text-sm leading-6 text-muted-foreground">
                Kode pesanan ada di nota atau invoice yang kamu terima.
              </p>
            </div>

            <div className="flex flex-col gap-2">
              <label htmlFor="track-code" className="text-sm font-semibold">
                Kode pesanan
              </label>
              <input
                id="track-code"
                value={code}
                onChange={(event) => {
                  setCode(event.target.value.toUpperCase());
                  setError("");
                }}
                placeholder="Contoh format: LDY-YYMMDD-001"
                autoComplete="off"
                className="h-11 w-full rounded-xl border bg-background px-4 text-sm uppercase outline-none transition focus:border-primary focus:bg-card focus:ring-3 focus:ring-primary/15"
              />
            </div>

            <div className="flex flex-col gap-2">
              <label htmlFor="track-phone" className="text-sm font-semibold">
                Nomor HP
              </label>
              <input
                id="track-phone"
                value={phone}
                onChange={(event) => {
                  setPhone(event.target.value);
                  setError("");
                }}
                placeholder="08xx-xxxx-xxxx"
                inputMode="tel"
                autoComplete="tel"
                className="h-11 w-full rounded-xl border bg-background px-4 text-sm outline-none transition focus:border-primary focus:bg-card focus:ring-3 focus:ring-primary/15"
              />
            </div>

            {error ? (
              <p
                role="alert"
                className="flex items-start gap-2 rounded-xl bg-accent-soft px-3 py-2.5 text-sm leading-6 text-accent-ink"
              >
                <SearchX
                  className="mt-0.5 size-4 shrink-0"
                  aria-hidden="true"
                />
                {error}
              </p>
            ) : null}

            <button
              type="submit"
              disabled={pending}
              className="inline-flex h-12 w-full items-center justify-center gap-2 rounded-full bg-primary px-6 text-base font-bold text-primary-foreground transition-colors hover:bg-primary-hover disabled:opacity-60"
            >
              <Search className="size-4" aria-hidden="true" />
              {pending ? "Mencari pesanan…" : "Lacak cucian"}
            </button>

            <p className="rounded-xl bg-secondary px-3 py-3 text-xs leading-5 text-muted-foreground">
              <strong className="block text-foreground">
                Di mana kode pesanan saya?
              </strong>
              Kode ada di nota atau invoice. Nomor HP harus sama dengan yang
              kamu berikan saat mencuci.
            </p>
          </form>
        </div>
      </section>

      {result ? (
        <section
          id="hasil-lacak"
          className="scroll-mt-24 pb-16"
          aria-live="polite"
        >
          <div className="mx-auto w-full max-w-[1180px] px-5 sm:px-8">
            <div className="flex flex-col gap-5 rounded-[28px] border bg-card p-5 shadow-card sm:p-8">
              <div className="flex flex-col gap-4 border-b pb-5 lg:flex-row lg:items-start lg:justify-between">
                <div className="flex flex-col gap-3">
                  <div className="flex flex-wrap items-center gap-3">
                    <span className="text-[11px] font-bold tracking-[0.08em] text-muted-foreground uppercase">
                      Pesanan
                    </span>
                    <span className="inline-flex items-center gap-2 rounded-lg bg-primary-soft px-3 py-1 text-lg font-extrabold tracking-tight text-primary">
                      <Ticket className="size-4" aria-hidden="true" />
                      {result.orderCode}
                    </span>
                    <StatusBadge status={result.status} />
                  </div>
                  <h2 className="font-serif text-2xl font-semibold tracking-tight sm:text-3xl">
                    Halo, {result.customerName.split(" ")[0]}.{" "}
                    {result.status === "siap_diambil"
                      ? "Cucianmu sudah siap diambil."
                      : result.status === "sudah_diambil"
                        ? "Cucian sudah kamu ambil."
                        : result.status === "dibatalkan"
                          ? "Pesanan ini dibatalkan."
                          : "Cucianmu sedang kami kerjakan."}
                  </h2>
                  <div className="flex flex-wrap gap-x-6 gap-y-2 text-sm text-muted-foreground">
                    <span className="inline-flex items-center gap-2">
                      <Clock3 className="size-4" aria-hidden="true" />
                      Masuk {formatDateTime(result.intakeDate)}
                    </span>
                    <span className="inline-flex items-center gap-2">
                      <PackageCheck className="size-4" aria-hidden="true" />
                      Estimasi{" "}
                      {result.estimatedDone
                        ? formatDateTime(result.estimatedDone)
                        : "menyusul"}
                    </span>
                    <span className="inline-flex items-center gap-2">
                      <ShieldCheck className="size-4" aria-hidden="true" />
                      {maskPhone(phone)}
                    </span>
                  </div>
                </div>
              </div>

              {cancelled ? (
                <p className="rounded-xl bg-accent-soft px-4 py-3 text-sm text-accent-ink">
                  Pesanan dibatalkan. Hubungi outlet jika kamu sudah melakukan
                  pembayaran.
                </p>
              ) : (
                <div
                  className="grid gap-3 lg:grid-cols-5 lg:gap-2"
                  aria-label="Riwayat status pesanan"
                >
                  {TRACK_STAGES.map((stage, index) => {
                    const done = index < currentIndex;
                    const current = index === currentIndex;
                    const Icon = stage.icon;
                    return (
                      <div
                        key={stage.id}
                        className="relative flex items-start gap-3 pl-10 lg:flex-col lg:items-center lg:gap-2 lg:pl-0 lg:pt-10 lg:text-center"
                      >
                        {index < TRACK_STAGES.length - 1 ? (
                          <span
                            aria-hidden="true"
                            className={cn(
                              "absolute left-4 top-8 -bottom-3 w-0.5 lg:top-4 lg:bottom-auto lg:left-[calc(50%+16px)] lg:right-[-16px] lg:h-0.5 lg:w-auto",
                              done ? "bg-primary/40" : "bg-border",
                            )}
                          />
                        ) : null}
                        <span
                          className={cn(
                            "absolute left-0 top-0 grid size-8 place-items-center rounded-full border bg-card text-muted-foreground lg:left-1/2 lg:-translate-x-1/2",
                            done &&
                              "border-primary bg-primary text-primary-foreground",
                            current &&
                              "border-accent bg-accent text-accent-foreground ring-4 ring-accent-soft",
                          )}
                        >
                          <Icon className="size-3.5" aria-hidden="true" />
                        </span>
                        <span className="flex flex-col gap-0.5 lg:items-center">
                          <span
                            className={cn(
                              "text-sm font-bold text-muted-foreground",
                              (done || current) && "text-foreground",
                              current && "text-primary",
                            )}
                          >
                            {stage.label}
                          </span>
                          <span className="text-xs text-muted-foreground">
                            {stageTime(stage.id)
                              ? formatDateTime(stageTime(stage.id))
                              : "Menunggu"}
                          </span>
                        </span>
                      </div>
                    );
                  })}
                </div>
              )}

              <div className="grid items-start gap-5 lg:grid-cols-[1.15fr_0.85fr]">
                <article className="flex flex-col gap-4 rounded-2xl border bg-card p-5">
                  <h3 className="text-base font-bold">Rincian cucian</h3>
                  <div className="flex flex-col">
                    {result.items.map((item) => (
                      <div
                        key={item.id}
                        className="flex items-start justify-between gap-4 border-b border-dashed py-3 first:pt-0 last:border-0 last:pb-0"
                      >
                        <span>
                          <span className="block text-sm font-bold">
                            {item.serviceName}
                          </span>
                          <span className="mt-0.5 block text-xs text-muted-foreground">
                            {formatQty(item.qty, item.unit)} ·{" "}
                            {formatRupiah(item.unitPrice)} / {item.unit}
                          </span>
                        </span>
                        <span className="text-sm font-bold whitespace-nowrap">
                          {formatRupiah(item.subtotal)}
                        </span>
                      </div>
                    ))}
                  </div>
                  {result.notes ? (
                    <p className="rounded-xl bg-secondary px-3 py-3 text-xs leading-6 text-muted-foreground">
                      <strong className="text-foreground">Catatan:</strong>{" "}
                      {result.notes}
                    </p>
                  ) : null}
                  <div className="flex items-start gap-3 rounded-xl border bg-secondary px-3 py-3">
                    <Store
                      className="mt-0.5 size-4 shrink-0 text-primary"
                      aria-hidden="true"
                    />
                    <span>
                      <span className="block text-sm font-bold">
                        Ambil di {result.outlet.name}
                      </span>
                      <span className="mt-0.5 block text-xs leading-6 text-muted-foreground">
                        {result.outlet.address} · Buka{" "}
                        {result.outlet.openTime.replace(":", ".")}–
                        {result.outlet.closeTime.replace(":", ".")}. Tunjukkan
                        kode pesanan saat mengambil.
                      </span>
                    </span>
                  </div>
                </article>

                <article className="flex flex-col gap-4 rounded-2xl bg-primary p-5 text-primary-foreground">
                  <h3 className="text-base font-bold">Tagihan</h3>
                  <span
                    className={cn(
                      "inline-flex w-fit items-center gap-2 rounded-full px-3 py-1 text-xs font-bold",
                      result.paymentStatus === "lunas"
                        ? "bg-success-soft text-success"
                        : "bg-accent-soft text-accent-ink",
                    )}
                  >
                    <Wallet className="size-3.5" aria-hidden="true" />
                    {result.paymentStatus === "lunas"
                      ? `Lunas${result.paymentMethod ? ` · ${PAYMENT_METHOD_LABEL[result.paymentMethod as keyof typeof PAYMENT_METHOD_LABEL] ?? result.paymentMethod}` : ""}`
                      : "Belum lunas · bayar di outlet"}
                  </span>
                  <div className="flex flex-col gap-3 border-y border-primary-foreground/20 py-3">
                    <div className="flex items-center justify-between gap-3 text-xs">
                      <span className="text-primary-foreground/70">
                        Nomor invoice
                      </span>
                      <span className="font-semibold">
                        {result.invoiceNumber ?? "—"}
                      </span>
                    </div>
                    <div className="flex items-center justify-between gap-3 text-xs">
                      <span className="text-primary-foreground/70">
                        Pembayaran
                      </span>
                      <span className="font-semibold">
                        {result.paymentStatus === "lunas"
                          ? (() => {
                              const labels = {
                                tunai: "Tunai",
                                transfer: "Transfer manual",
                              } as const;
                              return result.paymentMethod
                                ? (labels[
                                    result.paymentMethod as keyof typeof labels
                                  ] ?? result.paymentMethod)
                                : "Lunas";
                            })()
                          : "Bayar di outlet (tunai/transfer)"}
                      </span>
                    </div>
                    {result.paidAt ? (
                      <div className="flex items-center justify-between gap-3 text-xs">
                        <span className="text-primary-foreground/70">
                          Dibayar
                        </span>
                        <span className="font-semibold">
                          {formatDateTime(result.paidAt)}
                        </span>
                      </div>
                    ) : null}
                  </div>
                  <div className="flex items-baseline justify-between gap-3">
                    <span className="text-sm text-primary-foreground/75">
                      Total tagihan
                    </span>
                    <span className="font-serif text-3xl font-semibold tracking-tight">
                      {formatRupiah(result.totalAmount)}
                    </span>
                  </div>
                  {result.outlet.showPhone ? (
                    <a
                      href={`tel:${result.outlet.phone.replace(/\D/g, "")}`}
                      className="mt-auto inline-flex items-center gap-2 text-xs font-semibold text-primary-foreground/75 hover:text-primary-foreground"
                    >
                      <MapPin className="size-3.5" aria-hidden="true" />
                      {result.outlet.phone}
                    </a>
                  ) : null}
                </article>
              </div>

              <div className="flex flex-wrap items-center justify-between gap-3 pt-2">
                <button
                  type="button"
                  onClick={reset}
                  className="inline-flex items-center gap-2 rounded-full border bg-card px-5 py-2.5 text-sm font-bold transition-colors hover:border-primary hover:text-primary"
                >
                  <RotateCcw className="size-4" aria-hidden="true" />
                  Lacak pesanan lain
                </button>
                <span className="text-xs text-muted-foreground">
                  Data diperbarui oleh staff saat status berubah.
                </span>
              </div>
            </div>
          </div>
        </section>
      ) : null}

      <section className="bg-primary py-12 text-primary-foreground">
        <div className="mx-auto flex w-full max-w-[1180px] flex-col items-start justify-between gap-5 px-5 sm:px-8 lg:flex-row lg:items-center">
          <div>
            <h2 className="font-serif text-2xl font-semibold tracking-tight sm:text-3xl">
              Cucian belum masuk? Mulai dari outlet.
            </h2>
            <p className="mt-2 max-w-[560px] text-sm leading-7 text-primary-foreground/75">
              Serahkan cucianmu di {outlet.name}, staff akan menimbang dan
              mencatat pesanan. Kamu akan menerima kode pesanan dan estimasi
              selesai saat itu juga.
            </p>
          </div>
          <Link
            href="/#layanan"
            className="inline-flex items-center gap-2 rounded-full bg-card px-5 py-3 text-sm font-bold text-primary transition-colors hover:bg-primary-soft"
          >
            <MapPin className="size-4" aria-hidden="true" />
            Lihat layanan &amp; lokasi
          </Link>
        </div>
      </section>
    </>
  );
}

function StatusBadge({ status }: { status: OrderStatus }) {
  const meta = STATUS_META[status] ?? STATUS_META.diterima;
  const tone =
    meta.tone === "success"
      ? "bg-success-soft text-success"
      : meta.tone === "accent" || meta.tone === "danger"
        ? "bg-accent-soft text-accent-ink"
        : meta.tone === "info"
          ? "bg-primary-soft text-primary"
          : "bg-secondary text-muted-foreground";
  return (
    <span
      className={cn(
        "inline-flex items-center gap-2 rounded-full px-3 py-1 text-sm font-bold",
        tone,
      )}
    >
      <span className="size-1.5 rounded-full bg-current" aria-hidden="true" />
      {meta.short}
    </span>
  );
}
