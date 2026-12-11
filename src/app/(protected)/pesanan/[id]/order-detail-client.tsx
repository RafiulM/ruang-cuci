"use client";

import { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  ArrowRight,
  ArrowLeft,
  Banknote,
  Check,
  CheckCircle2,
  Clock3,
  Copy,
  History,
  Printer,
  ReceiptText,
  Route,
  Share2,
  Store,
  Trash2,
  UserRound,
  Wallet,
} from "lucide-react";
import { cn } from "cn";
import { StatusBadge } from "@/components/status-badge";
import { Toast } from "@/components/toast";
import {
  formatDate,
  formatDateTime,
  formatQty,
  formatRupiah,
  initials,
  phoneForDisplay,
} from "@/lib/format";
import {
  CANCELLABLE_STATUSES,
  NEXT_ACTION_LABEL,
  NEXT_STATUS,
  STATUS_FLOW,
  PAYMENT_METHOD_LABEL,
  STATUS_META,
  type OrderStatus,
} from "@/lib/order-status";
import type { OrderDetail } from "@/services/orders.service";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogTitle,
} from "@/components/ui/dialog";

const STAGE_ICONS = [ReceiptText, Clock3, Check, CheckCircle2, CheckCircle2];

export function OrderDetailClient({
  order,
  outlet,
}: {
  order: OrderDetail;
  outlet: {
    name: string;
    address: string;
    phone: string;
    invoiceFooter: string;
    showPhone: boolean;
  };
}) {
  const router = useRouter();
  const [notice, setNotice] = useState("");
  const [pending, setPending] = useState(false);
  const [cancelOpen, setCancelOpen] = useState(false);
  const [payOpen, setPayOpen] = useState(false);
  const [method, setMethod] = useState<"tunai" | "transfer">("tunai");
  const [error, setError] = useState("");

  const cancelled = order.status === "dibatalkan";
  const currentIndex = STATUS_FLOW.indexOf(order.status);
  const next = NEXT_STATUS[order.status];
  const canCancel = CANCELLABLE_STATUSES.includes(order.status);
  const paid =
    order.invoice?.paymentStatus === "lunas" || order.paymentStatus === "lunas";
  const payment = order.payments[0];

  async function copy(value: string, message: string) {
    try {
      await navigator.clipboard.writeText(value);
    } catch {
      // Clipboard can be blocked; the toast still confirms what to copy.
    }
    setNotice(message);
  }

  async function advance() {
    if (!next || pending) return;
    setPending(true);
    setError("");
    try {
      const response = await fetch(`/api/orders/${order.id}/status`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ status: next }),
      });
      const payload = await response.json();
      if (!response.ok) {
        setError(payload?.error?.message ?? "Status tidak bisa diubah.");
        return;
      }
      setNotice(
        next === "sudah_diambil"
          ? "Pesanan ditandai sudah diambil dan masuk ke riwayat."
          : `Status diperbarui menjadi ${STATUS_META[next].label}.`,
      );
      router.refresh();
    } catch {
      setError("Tidak bisa menghubungi server. Coba lagi.");
    } finally {
      setPending(false);
    }
  }

  async function cancelOrder() {
    if (pending) return;
    setPending(true);
    setError("");
    try {
      const response = await fetch(`/api/orders/${order.id}/status`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          status: "dibatalkan",
          note: "Dibatalkan oleh staff.",
        }),
      });
      const payload = await response.json();
      if (!response.ok) {
        setError(payload?.error?.message ?? "Pesanan tidak bisa dibatalkan.");
        return;
      }
      setCancelOpen(false);
      setNotice("Pesanan dibatalkan. Riwayat status tetap tersimpan.");
      router.refresh();
    } catch {
      setError("Tidak bisa menghubungi server. Coba lagi.");
    } finally {
      setPending(false);
    }
  }

  async function markPaid() {
    if (pending || paid) return;
    setPending(true);
    setError("");
    try {
      const response = await fetch(`/api/orders/${order.id}/payment`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ method }),
      });
      const payload = await response.json();
      if (!response.ok) {
        setError(payload?.error?.message ?? "Pembayaran tidak bisa disimpan.");
        return;
      }
      setPayOpen(false);
      setNotice(`Pembayaran ${method} tercatat. Invoice ditandai lunas.`);
      router.refresh();
    } catch {
      setError("Tidak bisa menghubungi server. Coba lagi.");
    } finally {
      setPending(false);
    }
  }

  return (
    <div>
      <header className="mb-6 flex flex-col gap-4 lg:flex-row lg:items-end lg:justify-between">
        <div className="flex min-w-0 flex-col gap-3">
          <Link
            href="/dashboard"
            className="inline-flex w-fit items-center gap-2 rounded-full px-2 py-1 -ml-2 text-sm font-semibold text-muted-foreground hover:bg-primary-soft hover:text-primary"
          >
            <ArrowLeft className="size-4" aria-hidden="true" />
            Kembali ke dashboard
          </Link>
          <div className="flex flex-wrap items-center gap-3">
            <h1 className="font-serif text-3xl font-semibold tracking-tight break-words sm:text-4xl">
              Pesanan {order.orderCode}
            </h1>
            <button
              type="button"
              onClick={() => copy(order.orderCode, "Kode pesanan disalin.")}
              aria-label="Salin kode pesanan"
              className="grid size-8 place-items-center rounded-full border bg-card text-muted-foreground hover:border-primary hover:text-primary"
            >
              <Copy className="size-4" aria-hidden="true" />
            </button>
            <StatusBadge status={order.status} />
          </div>
          <div className="flex flex-wrap gap-x-6 gap-y-2 text-sm text-muted-foreground">
            <span className="inline-flex items-center gap-2">
              <ReceiptText className="size-4" aria-hidden="true" />
              {order.invoice?.invoiceNumber ?? "Invoice belum terbit"}
            </span>
            <span className="inline-flex items-center gap-2">
              <Clock3 className="size-4" aria-hidden="true" />
              Masuk {formatDateTime(order.intakeDate)}
            </span>
            <span className="inline-flex items-center gap-2">
              <CalendarIcon />
              Estimasi{" "}
              {order.estimatedDone
                ? formatDateTime(order.estimatedDone)
                : "menyusul"}
            </span>
          </div>
        </div>

        <div className="flex flex-wrap gap-2">
          <button
            type="button"
            onClick={() =>
              copy(
                `${window.location.origin}/lacak?code=${order.orderCode}`,
                "Link lacak disalin. Bagikan ke pelanggan lewat WhatsApp.",
              )
            }
            className="inline-flex items-center gap-2 rounded-full border bg-card px-5 py-3 text-sm font-bold hover:border-primary hover:text-primary"
          >
            <Share2 className="size-4" aria-hidden="true" />
            Bagikan link lacak
          </button>
          <Link
            href={`/invoice/${order.id}`}
            className="inline-flex items-center gap-2 rounded-full bg-primary px-5 py-3 text-sm font-bold text-primary-foreground hover:bg-primary-hover"
          >
            <Printer className="size-4" aria-hidden="true" />
            Cetak invoice
          </Link>
        </div>
      </header>

      <div className="grid items-start gap-4 xl:grid-cols-[minmax(0,1fr)_360px]">
        <div className="flex min-w-0 flex-col gap-4">
          <section
            className="flex flex-col gap-4 rounded-2xl border bg-card p-5"
            aria-labelledby="status-heading"
          >
            <div className="flex flex-wrap items-start justify-between gap-3">
              <div>
                <h2
                  id="status-heading"
                  className="flex items-center gap-2 text-base font-bold"
                >
                  <Route className="size-4 text-primary" aria-hidden="true" />
                  Status cucian
                </h2>
                <p className="mt-1 text-xs leading-6 text-muted-foreground">
                  Setiap perubahan status tercatat lengkap dengan waktu dan
                  staff yang mengubah.
                </p>
              </div>
              {!cancelled && order.status === "siap_diambil" ? (
                <span className="inline-flex items-center gap-2 rounded-full bg-success-soft px-3 py-1 text-xs font-bold text-success">
                  <span
                    className="size-1.5 rounded-full bg-current"
                    aria-hidden="true"
                  />
                  Siap diambil
                </span>
              ) : null}
            </div>

            <div className="grid gap-3 lg:grid-cols-5 lg:gap-2">
              {STATUS_FLOW.map((stage, index) => {
                const done = !cancelled && index < currentIndex;
                const current = !cancelled && index === currentIndex;
                const Icon = STAGE_ICONS[index];
                const historyEntry = order.history.find(
                  (entry) => entry.status === stage,
                );
                return (
                  <div
                    key={stage}
                    className={cn(
                      "relative flex items-start gap-3 pl-10 lg:flex-col lg:items-center lg:gap-2 lg:pl-0 lg:pt-10 lg:text-center",
                      cancelled && index === 0 && "opacity-40",
                    )}
                  >
                    {index < STATUS_FLOW.length - 1 ? (
                      <span
                        aria-hidden="true"
                        className={cn(
                          "absolute top-8 -bottom-3 left-4 w-0.5 lg:top-4 lg:bottom-auto lg:left-[calc(50%+16px)] lg:right-[-16px] lg:h-0.5 lg:w-auto",
                          done ? "bg-primary/40" : "bg-border",
                        )}
                      />
                    ) : null}
                    <span
                      className={cn(
                        "absolute top-0 left-0 grid size-8 place-items-center rounded-full border bg-card text-muted-foreground lg:left-1/2 lg:-translate-x-1/2",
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
                        {STATUS_META[stage].short}
                      </span>
                      <span className="text-xs text-muted-foreground">
                        {cancelled && index === 0
                          ? "Dibatalkan"
                          : historyEntry
                            ? formatDateTime(historyEntry.createdAt)
                            : "Menunggu"}
                      </span>
                    </span>
                  </div>
                );
              })}
            </div>

            <div className="flex flex-col gap-3 border-t border-dashed pt-4 sm:flex-row sm:items-center sm:justify-between">
              <p className="flex-1 text-xs leading-6 text-muted-foreground">
                {cancelled
                  ? "Pesanan dibatalkan. Hubungi pelanggan jika pembayaran sudah diterima."
                  : order.status === "sudah_diambil"
                    ? "Cucian sudah diambil pelanggan. Pesanan tersimpan di riwayat."
                    : "Pastikan cucian sudah benar-benar siap sebelum menandai siap diambil."}
              </p>
              <div className="flex flex-wrap gap-2">
                {canCancel ? (
                  <button
                    type="button"
                    onClick={() => setCancelOpen(true)}
                    className="inline-flex items-center gap-2 rounded-full border bg-card px-4 py-2.5 text-sm font-bold hover:border-accent hover:text-accent-ink"
                  >
                    <Trash2 className="size-4" aria-hidden="true" />
                    Batalkan
                  </button>
                ) : null}
                {next ? (
                  <button
                    type="button"
                    onClick={advance}
                    disabled={pending}
                    className="inline-flex items-center gap-2 rounded-full bg-primary px-5 py-3 text-sm font-bold text-primary-foreground hover:bg-primary-hover disabled:opacity-60"
                  >
                    {pending ? "Menyimpan…" : NEXT_ACTION_LABEL[order.status]}
                    <ArrowRight className="size-4" aria-hidden="true" />
                  </button>
                ) : null}
              </div>
            </div>
            {error ? (
              <p
                role="alert"
                className="rounded-xl bg-accent-soft px-3 py-2.5 text-sm text-accent-ink"
              >
                {error}
              </p>
            ) : null}
          </section>

          <section
            className="flex flex-col gap-4 rounded-2xl border bg-card p-5"
            aria-labelledby="items-heading"
          >
            <div>
              <h2
                id="items-heading"
                className="flex items-center gap-2 text-base font-bold"
              >
                <ReceiptText
                  className="size-4 text-primary"
                  aria-hidden="true"
                />
                Rincian cucian
              </h2>
              <p className="mt-1 text-xs text-muted-foreground">
                {order.items.length} layanan ·{" "}
                {order.items
                  .map((item) => formatQty(item.qty, item.unit))
                  .join(" + ")}
              </p>
            </div>
            <div className="flex flex-col">
              {order.items.map((item) => (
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
            {order.notes ? (
              <p className="rounded-xl bg-secondary px-3 py-3 text-xs leading-6 text-muted-foreground">
                <strong className="text-foreground">Catatan pesanan:</strong>{" "}
                {order.notes}
              </p>
            ) : null}
            <div className="flex items-baseline justify-between gap-3 border-t pt-3">
              <span className="text-sm font-semibold text-muted-foreground">
                Total pesanan
              </span>
              <span className="font-serif text-2xl font-semibold tracking-tight">
                {formatRupiah(order.totalAmount)}
              </span>
            </div>
          </section>

          <section
            className="flex flex-col gap-4 rounded-2xl border bg-card p-5"
            aria-labelledby="customer-heading"
          >
            <div className="flex items-center justify-between gap-3">
              <h2
                id="customer-heading"
                className="flex items-center gap-2 text-base font-bold"
              >
                <UserRound className="size-4 text-primary" aria-hidden="true" />
                Pelanggan
              </h2>
              <Link
                href="/pelanggan"
                className="inline-flex items-center gap-1 rounded-full px-2 py-1 text-xs font-bold text-primary hover:bg-primary-soft"
              >
                Lihat daftar pelanggan
              </Link>
            </div>
            <div className="flex items-start gap-3">
              <span className="grid size-10 shrink-0 place-items-center rounded-full bg-accent-soft text-sm font-extrabold text-accent-ink">
                {initials(order.customer.name)}
              </span>
              <span className="flex flex-col gap-0.5">
                <span className="text-sm font-bold">{order.customer.name}</span>
                <span className="text-xs text-muted-foreground">
                  {phoneForDisplay(order.customer.phone)}
                  {order.customer.address ? ` · ${order.customer.address}` : ""}
                </span>
                {order.customer.notes ? (
                  <span className="text-xs text-muted-foreground">
                    Catatan pelanggan: {order.customer.notes}
                  </span>
                ) : null}
              </span>
            </div>
            <Link
              href="/cucian-baru"
              className="inline-flex w-fit items-center gap-1 text-xs font-bold text-primary hover:underline"
            >
              <ArrowRight className="size-3" aria-hidden="true" />
              Buat pesanan lagi untuk pelanggan ini
            </Link>
          </section>

          <section
            className="flex flex-col gap-4 rounded-2xl border bg-card p-5"
            aria-labelledby="history-heading"
          >
            <div>
              <h2
                id="history-heading"
                className="flex items-center gap-2 text-base font-bold"
              >
                <History className="size-4 text-primary" aria-hidden="true" />
                Riwayat status
              </h2>
              <p className="mt-1 text-xs text-muted-foreground">
                Jejak perubahan pesanan ini tidak bisa dihapus.
              </p>
            </div>
            <div className="flex flex-col gap-4">
              {order.history.map((entry, index) => (
                <div key={entry.id} className="relative flex gap-3 pl-8">
                  <span className="absolute top-1 left-0 grid size-5 place-items-center rounded-full bg-primary-soft text-primary">
                    <Check className="size-3" aria-hidden="true" />
                  </span>
                  {index < order.history.length - 1 ? (
                    <span
                      aria-hidden="true"
                      className="absolute top-6 -bottom-4 left-[9px] w-0.5 bg-border"
                    />
                  ) : null}
                  <span>
                    <span className="block text-sm font-bold">
                      {entry.status === "lunas"
                        ? "Invoice lunas"
                        : (STATUS_META[entry.status as OrderStatus]?.label ??
                          entry.status)}
                    </span>
                    <span className="mt-0.5 block text-xs text-muted-foreground">
                      {formatDateTime(entry.createdAt)} · {entry.changedByName}
                      {entry.note ? ` · ${entry.note}` : ""}
                    </span>
                  </span>
                </div>
              ))}
            </div>
          </section>
        </div>

        <aside
          className="overflow-hidden rounded-2xl border bg-card xl:sticky xl:top-6"
          aria-label="Invoice pesanan"
        >
          <div className="flex flex-col gap-3 bg-primary px-5 py-5 text-primary-foreground">
            <div className="flex items-center gap-3">
              <span className="grid size-8 place-items-center rounded-lg bg-primary-foreground/12">
                <Store className="size-4" aria-hidden="true" />
              </span>
              <span>
                <span className="block font-serif text-xl font-semibold tracking-tight">
                  {outlet.name}
                </span>
                <span className="block text-xs text-primary-foreground/70">
                  {outlet.address}
                  {outlet.showPhone ? ` · ${outlet.phone}` : ""}
                </span>
              </span>
            </div>
            <div className="flex items-center justify-between gap-3 border-t border-primary-foreground/20 pt-3">
              <span className="text-[11px] font-bold tracking-[0.08em] text-primary-foreground/70 uppercase">
                Invoice
              </span>
              <span className="text-sm font-extrabold tracking-tight">
                {order.invoice?.invoiceNumber ?? "—"}
              </span>
            </div>
          </div>

          <div className="flex flex-col gap-4 p-5">
            <dl className="flex flex-col gap-2 text-xs">
              {[
                [
                  "Diterbitkan",
                  order.invoice ? formatDate(order.invoice.issuedAt) : "—",
                ],
                ["Pelanggan", order.customer.name],
                ["Kode pesanan", order.orderCode],
              ].map(([label, value]) => (
                <div
                  key={label}
                  className="flex items-start justify-between gap-3"
                >
                  <dt className="text-muted-foreground">{label}</dt>
                  <dd className="text-right font-semibold">{value}</dd>
                </div>
              ))}
            </dl>

            <div className="flex flex-col gap-2 border-y border-dashed py-3 text-xs">
              {order.items.map((item) => (
                <div
                  key={item.id}
                  className="flex items-start justify-between gap-3"
                >
                  <span className="text-muted-foreground">
                    {item.serviceName} · {formatQty(item.qty, item.unit)}
                  </span>
                  <span className="font-bold whitespace-nowrap">
                    {formatRupiah(item.subtotal)}
                  </span>
                </div>
              ))}
            </div>

            <div className="flex items-baseline justify-between gap-3">
              <span className="text-sm text-muted-foreground">
                Total tagihan
              </span>
              <span className="font-serif text-3xl font-semibold tracking-tight">
                {formatRupiah(order.totalAmount)}
              </span>
            </div>

            <div
              className={cn(
                "flex items-center gap-2 rounded-xl px-3 py-3 text-sm font-bold",
                paid
                  ? "bg-success-soft text-success"
                  : "bg-accent-soft text-accent-ink",
              )}
            >
              <Wallet className="size-4" aria-hidden="true" />
              {paid
                ? `Lunas${payment ? ` · ${PAYMENT_METHOD_LABEL[payment.method as keyof typeof PAYMENT_METHOD_LABEL] ?? payment.method}` : ""}`
                : "Belum lunas"}
            </div>

            {paid && order.invoice?.paidAt ? (
              <p className="rounded-xl bg-secondary px-3 py-3 text-xs leading-6 text-muted-foreground">
                Dibayar pada {formatDateTime(order.invoice.paidAt)} oleh{" "}
                {payment?.receivedByName ?? "staff"}. Pembayaran tunai/transfer
                manual di outlet.
              </p>
            ) : null}

            {!paid ? (
              <button
                type="button"
                onClick={() => setPayOpen(true)}
                className="inline-flex h-11 items-center justify-center gap-2 rounded-full bg-primary px-4 text-sm font-bold text-primary-foreground hover:bg-primary-hover"
              >
                <Wallet className="size-4" aria-hidden="true" />
                Tandai lunas
              </button>
            ) : null}

            <div className="grid gap-2">
              <Link
                href={`/invoice/${order.id}`}
                className="inline-flex h-10 items-center justify-center gap-2 rounded-full border bg-card px-4 text-xs font-bold hover:border-primary hover:text-primary"
              >
                <Printer className="size-3.5" aria-hidden="true" />
                Pratinjau cetak
              </Link>
              <button
                type="button"
                onClick={() =>
                  copy(
                    order.invoice?.invoiceNumber ?? order.orderCode,
                    "Nomor invoice disalin.",
                  )
                }
                className="inline-flex h-10 items-center justify-center gap-2 rounded-full border bg-card px-4 text-xs font-bold hover:border-primary hover:text-primary"
              >
                <Copy className="size-3.5" aria-hidden="true" />
                Salin nomor invoice
              </button>
            </div>
          </div>
        </aside>
      </div>

      <Toast message={notice} onClose={() => setNotice("")} />

      <Dialog open={cancelOpen} onOpenChange={setCancelOpen}>
        <DialogContent className="w-[min(440px,calc(100vw-32px))] max-w-[440px] rounded-[24px] border bg-card p-6">
          <DialogTitle className="font-serif text-2xl font-semibold tracking-tight">
            Batalkan pesanan?
          </DialogTitle>
          <DialogDescription className="text-sm leading-6 text-muted-foreground">
            Riwayat status tetap tersimpan, tetapi pesanan tidak bisa
            dilanjutkan lagi. Tindakan ini tidak menghapus invoice.
          </DialogDescription>
          <div className="flex flex-col gap-2 sm:flex-row">
            <button
              type="button"
              onClick={cancelOrder}
              disabled={pending}
              className="inline-flex h-11 flex-1 items-center justify-center rounded-full bg-accent px-4 text-sm font-bold text-accent-foreground hover:bg-accent-hover disabled:opacity-60"
            >
              {pending ? "Membatalkan…" : "Ya, batalkan"}
            </button>
            <button
              type="button"
              onClick={() => setCancelOpen(false)}
              className="inline-flex h-11 flex-1 items-center justify-center rounded-full border bg-card px-4 text-sm font-bold hover:border-primary hover:text-primary"
            >
              Tidak
            </button>
          </div>
        </DialogContent>
      </Dialog>

      <Dialog open={payOpen} onOpenChange={setPayOpen}>
        <DialogContent className="w-[min(440px,calc(100vw-32px))] max-w-[440px] rounded-[24px] border bg-card p-6">
          <DialogTitle className="font-serif text-2xl font-semibold tracking-tight">
            Tandai invoice lunas
          </DialogTitle>
          <DialogDescription className="text-sm leading-6 text-muted-foreground">
            Catat pembayaran {formatRupiah(order.totalAmount)} dari{" "}
            {order.customer.name}.
          </DialogDescription>
          <div className="flex flex-col gap-2">
            <span className="text-sm font-semibold">Metode pembayaran</span>
            <select
              value={method}
              onChange={(event) =>
                setMethod(event.target.value as "tunai" | "transfer")
              }
              className="h-11 rounded-xl border bg-background px-3 text-sm outline-none focus:border-primary focus:ring-3 focus:ring-primary/15"
            >
              <option value="tunai">Tunai</option>
              <option value="transfer">Transfer manual</option>
            </select>
          </div>
          <div className="flex flex-col gap-2 sm:flex-row">
            <button
              type="button"
              onClick={markPaid}
              disabled={pending}
              className="inline-flex h-11 flex-1 items-center justify-center gap-2 rounded-full bg-primary px-4 text-sm font-bold text-primary-foreground hover:bg-primary-hover disabled:opacity-60"
            >
              <Banknote className="size-4" aria-hidden="true" />
              {pending ? "Menyimpan…" : "Simpan pembayaran"}
            </button>
            <button
              type="button"
              onClick={() => setPayOpen(false)}
              className="inline-flex h-11 flex-1 items-center justify-center rounded-full border bg-card px-4 text-sm font-bold hover:border-primary hover:text-primary"
            >
              Batal
            </button>
          </div>
        </DialogContent>
      </Dialog>
    </div>
  );
}

function CalendarIcon() {
  return (
    <svg
      viewBox="0 0 24 24"
      className="size-4"
      fill="none"
      stroke="currentColor"
      strokeWidth="2"
      aria-hidden="true"
    >
      <rect x="3" y="4" width="18" height="18" rx="2" />
      <path d="M16 2v4M8 2v4M3 10h18" />
    </svg>
  );
}
