"use client";

import { useId, useState, type FormEvent } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  Clock3,
  Copy,
  Info,
  LogOut,
  Monitor,
  ReceiptText,
  Save,
  ShieldCheck,
  Store,
  UserRound,
} from "lucide-react";
import { cn } from "cn";
import { PageHeading } from "@/components/page-heading";
import { ThemeModePicker } from "@/components/theme-mode-picker";
import { Toast } from "@/components/toast";
import { authClient } from "@/lib/auth-client";
import { formatQty, formatRupiah, initials } from "@/lib/format";

const DAYS = [
  { value: "1", label: "Sen" },
  { value: "2", label: "Sel" },
  { value: "3", label: "Rab" },
  { value: "4", label: "Kam" },
  { value: "5", label: "Jum" },
  { value: "6", label: "Sab" },
  { value: "0", label: "Min" },
];

type PreviewOrder = {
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

type OutletState = {
  name: string;
  address: string;
  phone: string;
  invoiceFooter: string;
  openTime: string;
  closeTime: string;
  openDays: string;
  orderPrefix: string;
  invoicePrefix: string;
  showPhone: boolean;
};

export function SettingsClient({
  user,
  outlet,
  preview,
}: {
  user: { name: string; email: string };
  outlet: OutletState;
  preview: PreviewOrder | null;
}) {
  const router = useRouter();
  const [form, setForm] = useState(outlet);
  const [days, setDays] = useState(outlet.openDays.split(",").filter(Boolean));
  const [pending, setPending] = useState(false);
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");
  const [signingOut, setSigningOut] = useState(false);
  const nameId = useId();
  const addressId = useId();
  const phoneId = useId();
  const footerId = useId();

  function set<K extends keyof OutletState>(key: K, value: OutletState[K]) {
    setForm((current) => ({ ...current, [key]: value }));
    setError("");
  }

  function toggleDay(day: string) {
    setDays((current) =>
      current.includes(day)
        ? current.filter((item) => item !== day)
        : [...current, day],
    );
  }

  async function onSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (pending) return;
    if (!form.name.trim()) {
      setError("Nama outlet wajib diisi.");
      return;
    }
    if (days.length === 0) {
      setError("Pilih minimal satu hari buka.");
      return;
    }
    setPending(true);
    setError("");
    try {
      const response = await fetch("/api/outlet", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          ...form,
          openDays: DAYS.filter((day) => days.includes(day.value))
            .map((day) => day.value)
            .join(","),
        }),
      });
      const payload = await response.json();
      if (!response.ok) {
        setError(payload?.error?.message ?? "Pengaturan tidak bisa disimpan.");
        return;
      }
      setForm({
        name: payload.data.name,
        address: payload.data.address,
        phone: payload.data.phone,
        invoiceFooter: payload.data.invoiceFooter ?? "",
        openTime: payload.data.openTime,
        closeTime: payload.data.closeTime,
        openDays: payload.data.openDays,
        orderPrefix: payload.data.orderPrefix,
        invoicePrefix: payload.data.invoicePrefix,
        showPhone: payload.data.showPhone,
      });
      setDays(payload.data.openDays.split(",").filter(Boolean));
      setNotice(
        "Pengaturan outlet disimpan. Invoice baru akan memakai identitas ini.",
      );
      router.refresh();
    } catch {
      setError("Tidak bisa menghubungi server. Coba lagi.");
    } finally {
      setPending(false);
    }
  }

  async function signOut() {
    setSigningOut(true);
    await authClient.signOut();
    router.replace("/login");
    router.refresh();
  }

  async function copyTrackLink() {
    try {
      await navigator.clipboard.writeText(`${window.location.origin}/lacak`);
    } catch {
      // Clipboard can be blocked by the browser.
    }
    setNotice("Link halaman lacak disalin.");
  }

  return (
    <div>
      <PageHeading
        eyebrow="Pengaturan outlet"
        title="Pengaturan outlet"
        description="Identitas outlet, jam operasional, dan format invoice. Perubahan di sini dipakai untuk invoice dan halaman lacak pelanggan."
      />

      <form
        onSubmit={onSubmit}
        className="grid items-start gap-4 xl:grid-cols-[minmax(0,1fr)_360px]"
        noValidate
      >
        <div className="flex flex-col gap-4">
          <section
            className="flex flex-col gap-4 rounded-2xl border bg-card p-5"
            aria-labelledby="identity-heading"
          >
            <div className="flex items-start gap-3">
              <span className="grid size-10 shrink-0 place-items-center rounded-xl bg-primary-soft text-primary">
                <Store className="size-5" aria-hidden="true" />
              </span>
              <div>
                <h2 id="identity-heading" className="text-lg font-bold">
                  Identitas outlet
                </h2>
                <p className="text-xs leading-6 text-muted-foreground">
                  Muncul di invoice, halaman lacak, dan nota pelanggan.
                </p>
              </div>
            </div>
            <div className="grid gap-3 sm:grid-cols-2">
              <div className="flex flex-col gap-2 sm:col-span-2">
                <label htmlFor={nameId} className="text-sm font-semibold">
                  Nama outlet
                </label>
                <input
                  id={nameId}
                  value={form.name}
                  onChange={(event) => set("name", event.target.value)}
                  className="h-11 rounded-xl border bg-background px-4 text-sm outline-none focus:border-primary focus:ring-3 focus:ring-primary/15"
                />
              </div>
              <div className="flex flex-col gap-2 sm:col-span-2">
                <label htmlFor={addressId} className="text-sm font-semibold">
                  Alamat
                </label>
                <input
                  id={addressId}
                  value={form.address}
                  onChange={(event) => set("address", event.target.value)}
                  className="h-11 rounded-xl border bg-background px-4 text-sm outline-none focus:border-primary focus:ring-3 focus:ring-primary/15"
                />
              </div>
              <div className="flex flex-col gap-2">
                <label htmlFor={phoneId} className="text-sm font-semibold">
                  Nomor telepon
                </label>
                <input
                  id={phoneId}
                  value={form.phone}
                  onChange={(event) => set("phone", event.target.value)}
                  inputMode="tel"
                  className="h-11 rounded-xl border bg-background px-4 text-sm outline-none focus:border-primary focus:ring-3 focus:ring-primary/15"
                />
              </div>
              <div className="flex flex-col gap-2">
                <span className="text-sm font-semibold">Zona waktu</span>
                <select
                  value="wib"
                  aria-label="Zona waktu"
                  disabled
                  className="h-11 rounded-xl border bg-secondary px-3 text-sm text-muted-foreground"
                >
                  <option value="wib">WIB · Jakarta</option>
                </select>
              </div>
            </div>
          </section>

          <section
            className="flex flex-col gap-4 rounded-2xl border bg-card p-5"
            aria-labelledby="hours-heading"
          >
            <div className="flex items-start gap-3">
              <span className="grid size-10 shrink-0 place-items-center rounded-xl bg-primary-soft text-primary">
                <Clock3 className="size-5" aria-hidden="true" />
              </span>
              <div>
                <h2 id="hours-heading" className="text-lg font-bold">
                  Jam operasional
                </h2>
                <p className="text-xs leading-6 text-muted-foreground">
                  Dipakai sebagai info pengambilan di halaman lacak.
                </p>
              </div>
            </div>
            <div className="grid gap-3 sm:grid-cols-2">
              <div className="flex flex-col gap-2">
                <label htmlFor="open-time" className="text-sm font-semibold">
                  Buka
                </label>
                <select
                  id="open-time"
                  value={form.openTime}
                  onChange={(event) => set("openTime", event.target.value)}
                  className="h-11 rounded-xl border bg-background px-3 text-sm outline-none focus:border-primary focus:ring-3 focus:ring-primary/15"
                >
                  {["07:00", "08:00", "09:00", "10:00"].map((time) => (
                    <option key={time} value={time}>
                      {time.replace(":", ".")}
                    </option>
                  ))}
                </select>
              </div>
              <div className="flex flex-col gap-2">
                <label htmlFor="close-time" className="text-sm font-semibold">
                  Tutup
                </label>
                <select
                  id="close-time"
                  value={form.closeTime}
                  onChange={(event) => set("closeTime", event.target.value)}
                  className="h-11 rounded-xl border bg-background px-3 text-sm outline-none focus:border-primary focus:ring-3 focus:ring-primary/15"
                >
                  {["17:00", "18:00", "19:00", "20:00", "21:00"].map((time) => (
                    <option key={time} value={time}>
                      {time.replace(":", ".")}
                    </option>
                  ))}
                </select>
              </div>
              <div className="flex flex-col gap-2 sm:col-span-2">
                <span className="text-sm font-semibold">Hari buka</span>
                <div
                  className="flex flex-wrap gap-2"
                  role="group"
                  aria-label="Hari buka"
                >
                  {DAYS.map((day) => (
                    <button
                      key={day.value}
                      type="button"
                      aria-pressed={days.includes(day.value)}
                      onClick={() => toggleDay(day.value)}
                      className={cn(
                        "min-w-[54px] rounded-full border px-3 py-2 text-xs font-bold transition-colors",
                        days.includes(day.value)
                          ? "border-primary bg-primary text-primary-foreground"
                          : "bg-card text-muted-foreground hover:border-primary hover:text-primary",
                      )}
                    >
                      {day.label}
                    </button>
                  ))}
                </div>
                <span className="text-xs text-muted-foreground">
                  {days.length} hari dalam seminggu ·{" "}
                  {form.openTime.replace(":", ".")}–
                  {form.closeTime.replace(":", ".")}
                </span>
              </div>
            </div>
          </section>

          <section
            className="flex flex-col gap-4 rounded-2xl border bg-card p-5"
            aria-labelledby="invoice-heading"
          >
            <div className="flex items-start gap-3">
              <span className="grid size-10 shrink-0 place-items-center rounded-xl bg-primary-soft text-primary">
                <ReceiptText className="size-5" aria-hidden="true" />
              </span>
              <div>
                <h2 id="invoice-heading" className="text-lg font-bold">
                  Invoice &amp; kode pesanan
                </h2>
                <p className="text-xs leading-6 text-muted-foreground">
                  Format nomor dibuat otomatis; kamu hanya mengatur awalan.
                </p>
              </div>
            </div>
            <div className="grid gap-3 sm:grid-cols-2">
              <div className="flex flex-col gap-2">
                <label htmlFor="order-prefix" className="text-sm font-semibold">
                  Awalan kode pesanan
                </label>
                <input
                  id="order-prefix"
                  value={form.orderPrefix}
                  maxLength={6}
                  onChange={(event) =>
                    set("orderPrefix", event.target.value.toUpperCase())
                  }
                  className="h-11 rounded-xl border bg-background px-4 text-sm uppercase outline-none focus:border-primary focus:ring-3 focus:ring-primary/15"
                />
                <span className="text-xs text-muted-foreground">
                  Format: {form.orderPrefix || "LDY"}-YYMMDD-001
                </span>
              </div>
              <div className="flex flex-col gap-2">
                <label
                  htmlFor="invoice-prefix"
                  className="text-sm font-semibold"
                >
                  Awalan invoice
                </label>
                <input
                  id="invoice-prefix"
                  value={form.invoicePrefix}
                  maxLength={6}
                  onChange={(event) =>
                    set("invoicePrefix", event.target.value.toUpperCase())
                  }
                  className="h-11 rounded-xl border bg-background px-4 text-sm uppercase outline-none focus:border-primary focus:ring-3 focus:ring-primary/15"
                />
                <span className="text-xs text-muted-foreground">
                  Format: {form.invoicePrefix || "INV"}-YYMMDD-001
                </span>
              </div>
              <div className="flex flex-col gap-2 sm:col-span-2">
                <label htmlFor={footerId} className="text-sm font-semibold">
                  Catatan kaki invoice
                </label>
                <textarea
                  id={footerId}
                  value={form.invoiceFooter}
                  onChange={(event) => set("invoiceFooter", event.target.value)}
                  className="min-h-[84px] rounded-xl border bg-background px-4 py-3 text-sm outline-none focus:border-primary focus:ring-3 focus:ring-primary/15"
                />
              </div>
              <div className="sm:col-span-2">
                <div className="flex items-center justify-between gap-3 rounded-xl bg-secondary px-3 py-3">
                  <span className="flex flex-col">
                    <span className="text-sm font-bold">
                      Tampilkan nomor HP outlet
                    </span>
                    <span className="text-xs text-muted-foreground">
                      Pelanggan bisa menghubungi outlet dari invoice.
                    </span>
                  </span>
                  <button
                    type="button"
                    role="switch"
                    aria-checked={form.showPhone}
                    aria-label="Tampilkan nomor HP outlet"
                    onClick={() => set("showPhone", !form.showPhone)}
                    className={cn(
                      "relative h-6 w-[42px] shrink-0 rounded-full border transition-colors",
                      form.showPhone
                        ? "border-primary bg-primary"
                        : "border-border bg-card",
                    )}
                  >
                    <span
                      className={cn(
                        "absolute top-[3px] left-[3px] size-4 rounded-full bg-card shadow-sm transition-transform",
                        form.showPhone && "translate-x-[18px]",
                      )}
                      aria-hidden="true"
                    />
                  </button>
                </div>
              </div>
            </div>
          </section>

          <section
            className="flex flex-col gap-4 rounded-2xl border bg-card p-5"
            aria-labelledby="appearance-heading"
          >
            <div className="flex items-start gap-3">
              <span className="grid size-10 shrink-0 place-items-center rounded-xl bg-primary-soft text-primary">
                <Monitor className="size-5" aria-hidden="true" />
              </span>
              <div>
                <h2 id="appearance-heading" className="text-lg font-bold">
                  Tampilan
                </h2>
                <p className="text-xs leading-6 text-muted-foreground">
                  Pilih tema terang, gelap, atau ikuti pengaturan perangkat.
                  Pilihan tersimpan di perangkat ini.
                </p>
              </div>
            </div>
            <ThemeModePicker />
          </section>

          <section
            className="flex flex-col gap-4 rounded-2xl border bg-card p-5"
            aria-labelledby="account-heading"
          >
            <div className="flex items-start gap-3">
              <span className="grid size-10 shrink-0 place-items-center rounded-xl bg-primary-soft text-primary">
                <UserRound className="size-5" aria-hidden="true" />
              </span>
              <div>
                <h2 id="account-heading" className="text-lg font-bold">
                  Akun staff
                </h2>
                <p className="text-xs leading-6 text-muted-foreground">
                  Akun yang dipakai untuk masuk ke dashboard.
                </p>
              </div>
            </div>
            <div className="flex flex-wrap items-center gap-3">
              <span className="grid size-12 shrink-0 place-items-center rounded-full bg-accent-soft text-base font-extrabold text-accent-ink">
                {initials(user.name)}
              </span>
              <span className="flex min-w-0 flex-col">
                <span className="text-sm font-bold">{user.name}</span>
                <span className="text-xs text-muted-foreground">
                  {user.email} · Staff outlet
                </span>
              </span>
              <span className="ml-auto inline-flex items-center gap-1 rounded-full bg-primary-soft px-3 py-1 text-xs font-bold text-primary">
                <ShieldCheck className="size-3" aria-hidden="true" />
                Aktif
              </span>
            </div>
            <div className="flex flex-wrap gap-2">
              <button
                type="button"
                onClick={signOut}
                disabled={signingOut}
                className="inline-flex items-center gap-2 rounded-full border bg-card px-4 py-2.5 text-sm font-bold hover:border-accent hover:text-accent-ink disabled:opacity-60"
              >
                <LogOut className="size-4" aria-hidden="true" />
                {signingOut ? "Keluar…" : "Keluar dari akun"}
              </button>
            </div>
            <p className="text-xs leading-6 text-muted-foreground">
              Lupa kata sandi? Hubungi pemilik outlet. Pemulihan lewat email
              belum diaktifkan.
            </p>
          </section>

          {error ? (
            <p
              role="alert"
              className="rounded-xl bg-accent-soft px-3 py-2.5 text-sm text-accent-ink"
            >
              {error}
            </p>
          ) : null}
        </div>

        <aside
          className="flex flex-col gap-4 xl:sticky xl:top-6"
          aria-label="Pratinjau dan simpan"
        >
          <div className="overflow-hidden rounded-2xl border bg-card">
            <div className="flex flex-col gap-2 bg-primary px-5 py-5 text-primary-foreground">
              <div className="flex items-center gap-3">
                <span className="grid size-8 place-items-center rounded-lg bg-primary-foreground/12">
                  <Store className="size-4" aria-hidden="true" />
                </span>
                <span>
                  <span className="block font-serif text-xl font-semibold tracking-tight">
                    {form.name || "Ruang Cuci"}
                  </span>
                  <span className="block text-xs leading-5 text-primary-foreground/70">
                    {form.address || "Alamat outlet"}
                  </span>
                  {form.showPhone ? (
                    <span className="block text-xs text-primary-foreground/70">
                      {form.phone || "Nomor telepon"}
                    </span>
                  ) : null}
                </span>
              </div>
              <span className="inline-flex items-center gap-1 text-[11px] font-bold tracking-[0.08em] text-primary-foreground/70 uppercase">
                <ReceiptText className="size-3" aria-hidden="true" />
                Pratinjau invoice
              </span>
            </div>
            <div className="flex flex-col gap-3 p-5 text-xs">
              {preview ? (
                <>
                  <div className="flex items-start justify-between gap-3">
                    <span className="text-muted-foreground">Nomor invoice</span>
                    <span className="text-right font-semibold">
                      {preview.invoiceNumber ?? "—"}
                    </span>
                  </div>
                  <div className="flex items-start justify-between gap-3">
                    <span className="text-muted-foreground">Kode pesanan</span>
                    <span className="text-right font-semibold">
                      {preview.orderCode}
                    </span>
                  </div>
                  <div className="flex items-start justify-between gap-3">
                    <span className="text-muted-foreground">Pelanggan</span>
                    <span className="text-right font-semibold">
                      {preview.customerName}
                    </span>
                  </div>
                  <div className="flex flex-col gap-2 border-y border-dashed py-3">
                    {preview.items.map((item) => (
                      <div
                        key={`${item.serviceName}-${item.qty}`}
                        className="flex justify-between gap-3"
                      >
                        <span className="text-muted-foreground">
                          {item.serviceName} · {formatQty(item.qty, item.unit)}
                        </span>
                        <span className="font-bold">
                          {formatRupiah(item.subtotal)}
                        </span>
                      </div>
                    ))}
                  </div>
                  <div className="flex items-baseline justify-between gap-3">
                    <span className="text-sm text-muted-foreground">Total</span>
                    <span className="font-serif text-2xl font-semibold tracking-tight">
                      {formatRupiah(preview.totalAmount)}
                    </span>
                  </div>
                </>
              ) : (
                <div className="flex flex-col items-center gap-2 rounded-xl border border-dashed bg-secondary px-4 py-8 text-center">
                  <ReceiptText
                    className="size-5 text-primary"
                    aria-hidden="true"
                  />
                  <span className="text-sm font-bold text-foreground">
                    Belum ada invoice
                  </span>
                  <span className="text-xs leading-5 text-muted-foreground">
                    Pratinjau akan memakai pesanan pertama yang kamu buat.
                  </span>
                </div>
              )}
              <p className="border-t pt-3 text-center text-xs leading-6 text-muted-foreground">
                {form.invoiceFooter ||
                  "Terima kasih sudah mencuci di Ruang Cuci."}
              </p>
            </div>
          </div>

          <div className="flex flex-col gap-3 rounded-2xl border bg-card p-4">
            <p className="flex items-start gap-2 text-xs leading-6 text-muted-foreground">
              <Info
                className="mt-1 size-3.5 shrink-0 text-primary"
                aria-hidden="true"
              />
              Invoice yang sudah terbit tidak berubah. Hanya invoice baru yang
              memakai pengaturan terbaru.
            </p>
            <button
              type="submit"
              disabled={pending}
              className="inline-flex h-11 items-center justify-center gap-2 rounded-full bg-primary px-4 text-sm font-bold text-primary-foreground hover:bg-primary-hover disabled:opacity-60"
            >
              <Save className="size-4" aria-hidden="true" />
              {pending ? "Menyimpan…" : "Simpan perubahan"}
            </button>
          </div>

          <div className="flex flex-col gap-3 rounded-2xl border bg-card p-4">
            <span className="text-sm font-bold">Link halaman lacak</span>
            <div className="flex items-center gap-2 rounded-xl border bg-secondary px-3 py-2 text-xs font-semibold">
              <span className="min-w-0 flex-1 truncate">/lacak</span>
              <button
                type="button"
                onClick={copyTrackLink}
                aria-label="Salin link halaman lacak"
                className="grid size-7 shrink-0 place-items-center rounded-lg border bg-card text-muted-foreground hover:border-primary hover:text-primary"
              >
                <Copy className="size-3.5" aria-hidden="true" />
              </button>
            </div>
            <p className="text-xs leading-6 text-muted-foreground">
              Bagikan link ini ke pelanggan. Mereka tetap perlu kode pesanan dan
              nomor HP.
            </p>
            <Link
              href="/lacak"
              className="text-xs font-bold text-primary hover:underline"
            >
              Lihat halaman lacak
            </Link>
          </div>
        </aside>
      </form>

      <Toast message={notice} onClose={() => setNotice("")} />
    </div>
  );
}
