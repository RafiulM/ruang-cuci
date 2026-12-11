"use client";

import { useId, useState, type FormEvent } from "react";
import { useRouter } from "next/navigation";
import { Check, Clock3, Pencil, Plus, Power } from "lucide-react";
import { cn } from "cn";
import { PageHeading } from "@/components/page-heading";
import { ServiceIcon } from "@/components/service-icon";
import { Toast } from "@/components/toast";
import { formatRupiah } from "@/lib/format";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogTitle,
} from "@/components/ui/dialog";

type Service = {
  id: string;
  name: string;
  unit: string;
  price: number;
  estimatedDays: number;
  isActive: boolean;
  monthlyOrders: number;
};

const EMPTY = {
  name: "",
  unit: "kg",
  price: "",
  estimatedDays: "2",
  isActive: true,
};

export function ServicesClient({ services }: { services: Service[] }) {
  const router = useRouter();
  const [items, setItems] = useState(services);
  const [open, setOpen] = useState(false);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [draft, setDraft] = useState(EMPTY);
  const [error, setError] = useState("");
  const [pending, setPending] = useState(false);
  const [notice, setNotice] = useState("");
  const nameId = useId();
  const priceId = useId();
  const daysId = useId();

  const activeCount = items.filter((service) => service.isActive).length;
  const activeOrders = items
    .filter((service) => service.isActive)
    .reduce((sum, service) => sum + service.monthlyOrders, 0);

  function openAdd() {
    setEditingId(null);
    setDraft(EMPTY);
    setError("");
    setOpen(true);
  }

  function openEdit(service: Service) {
    setEditingId(service.id);
    setDraft({
      name: service.name,
      unit: service.unit,
      price: String(service.price),
      estimatedDays: String(service.estimatedDays),
      isActive: service.isActive,
    });
    setError("");
    setOpen(true);
  }

  async function toggle(service: Service) {
    setPending(true);
    setError("");
    try {
      const response = await fetch(`/api/services/${service.id}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ isActive: !service.isActive }),
      });
      const payload = await response.json();
      if (!response.ok) {
        setNotice(payload?.error?.message ?? "Layanan tidak bisa diubah.");
        return;
      }
      setItems((list) =>
        list.map((item) =>
          item.id === service.id
            ? { ...item, isActive: Boolean(payload.data.isActive) }
            : item,
        ),
      );
      setNotice(
        `${service.name} ${service.isActive ? "dinonaktifkan" : "diaktifkan"}.`,
      );
      router.refresh();
    } catch {
      setNotice("Tidak bisa menghubungi server. Coba lagi.");
    } finally {
      setPending(false);
    }
  }

  async function onSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (pending) return;
    if (!draft.name.trim()) {
      setError("Nama layanan wajib diisi.");
      return;
    }
    if (!draft.price || Number(draft.price) < 500) {
      setError("Harga per satuan minimal Rp 500.");
      return;
    }
    setPending(true);
    setError("");
    const payload = {
      name: draft.name,
      unit: draft.unit,
      price: Number(draft.price),
      estimatedDays: Number(draft.estimatedDays) || 2,
      isActive: draft.isActive,
    };
    try {
      const response = await fetch(
        editingId ? `/api/services/${editingId}` : "/api/services",
        {
          method: editingId ? "PATCH" : "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify(payload),
        },
      );
      const result = await response.json();
      if (!response.ok) {
        setError(result?.error?.message ?? "Layanan tidak bisa disimpan.");
        return;
      }
      const saved = result.data as Service;
      setItems((list) =>
        editingId
          ? list.map((item) =>
              item.id === editingId
                ? { ...item, ...saved, monthlyOrders: item.monthlyOrders }
                : item,
            )
          : [...list, { ...saved, monthlyOrders: 0 }],
      );
      setOpen(false);
      setNotice(
        editingId
          ? `${draft.name} diperbarui.`
          : `${draft.name} ditambahkan ke daftar layanan.`,
      );
      router.refresh();
    } catch {
      setError("Tidak bisa menghubungi server. Coba lagi.");
    } finally {
      setPending(false);
    }
  }

  return (
    <div>
      <PageHeading
        eyebrow="Layanan & tarif"
        title="Layanan & tarif"
        description="Atur harga per kilo atau per pcs beserta estimasi pengerjaan. Tarif yang nonaktif tidak muncul saat mencatat cucian baru."
        actions={
          <button
            type="button"
            onClick={openAdd}
            className="inline-flex items-center gap-2 rounded-full bg-primary px-5 py-3 text-sm font-bold text-primary-foreground hover:bg-primary-hover"
          >
            <Plus className="size-4" aria-hidden="true" />
            Tambah layanan
          </button>
        }
      />

      <div className="mb-5 flex flex-wrap gap-2 rounded-2xl border bg-secondary px-4 py-3 text-xs text-muted-foreground">
        <span className="inline-flex items-center gap-1.5">
          <Check className="size-3.5 text-success" aria-hidden="true" />
          <strong className="text-foreground">
            {activeCount} layanan aktif
          </strong>
        </span>
        <span aria-hidden="true">·</span>
        <span>
          <strong className="text-foreground">
            {items.length - activeCount} nonaktif
          </strong>{" "}
          · tidak dipakai di pesanan baru
        </span>
        <span aria-hidden="true">·</span>
        <span>{activeOrders} pesanan bulan ini memakai layanan aktif</span>
      </div>

      <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-3">
        {items.map((service) => (
          <article
            key={service.id}
            className={cn(
              "flex flex-col gap-4 rounded-2xl border p-5 transition-colors",
              service.isActive
                ? "bg-card hover:border-primary/40"
                : "bg-secondary/60",
            )}
          >
            <div className="flex items-start justify-between gap-3">
              <span
                className={cn(
                  "grid size-12 place-items-center rounded-xl",
                  service.isActive
                    ? "bg-primary-soft text-primary"
                    : "bg-secondary text-muted-foreground",
                )}
              >
                <ServiceIcon name={service.name} className="size-6" />
              </span>
              <button
                type="button"
                role="switch"
                aria-checked={service.isActive}
                aria-label={`${service.isActive ? "Nonaktifkan" : "Aktifkan"} ${service.name}`}
                onClick={() => toggle(service)}
                disabled={pending}
                className={cn(
                  "relative h-6 w-[42px] shrink-0 rounded-full border transition-colors",
                  service.isActive
                    ? "border-primary bg-primary"
                    : "border-border bg-card",
                )}
              >
                <span
                  className={cn(
                    "absolute top-[3px] left-[3px] size-4 rounded-full bg-card shadow-sm transition-transform",
                    service.isActive && "translate-x-[18px]",
                  )}
                  aria-hidden="true"
                />
              </button>
            </div>

            <div>
              <h2 className="text-lg font-bold">{service.name}</h2>
              <p className="mt-1 text-xs text-muted-foreground">
                Estimasi ± {service.estimatedDays} hari ·{" "}
                {service.unit === "kg"
                  ? "dihitung per kilo"
                  : "dihitung per pcs"}
              </p>
            </div>

            <div className="flex items-baseline gap-2">
              <span className="font-serif text-3xl font-semibold tracking-tight text-primary">
                {formatRupiah(service.price)}
              </span>
              <span className="text-sm text-muted-foreground">
                / {service.unit}
              </span>
            </div>

            <div className="flex flex-wrap gap-2">
              <span
                className={cn(
                  "inline-flex items-center gap-1 rounded-full px-3 py-1 text-xs font-semibold",
                  service.isActive
                    ? "bg-success-soft text-success"
                    : "bg-secondary text-muted-foreground",
                )}
              >
                <Power className="size-3" aria-hidden="true" />
                {service.isActive ? "Aktif" : "Nonaktif"}
              </span>
              <span className="inline-flex items-center gap-1 rounded-full bg-secondary px-3 py-1 text-xs font-semibold text-muted-foreground">
                <Clock3 className="size-3" aria-hidden="true" />
                {service.estimatedDays} hari
              </span>
            </div>

            <div className="mt-auto flex items-center justify-between gap-3 border-t pt-3">
              <span className="text-xs text-muted-foreground">
                <strong className="text-foreground">
                  {service.monthlyOrders}
                </strong>{" "}
                pesanan bulan ini
              </span>
              <button
                type="button"
                onClick={() => openEdit(service)}
                className="inline-flex items-center gap-1 rounded-full border bg-card px-3 py-2 text-xs font-bold text-primary hover:border-primary hover:bg-primary hover:text-primary-foreground"
              >
                <Pencil className="size-3" aria-hidden="true" />
                Edit
              </button>
            </div>
          </article>
        ))}
      </div>

      <p className="mt-5 flex items-start gap-2 text-xs leading-6 text-muted-foreground">
        <Clock3
          className="mt-1 size-4 shrink-0 text-primary"
          aria-hidden="true"
        />
        Perubahan tarif hanya berlaku untuk pesanan baru. Pesanan lama tetap
        memakai harga yang tercatat saat transaksi.
      </p>

      <Toast message={notice} onClose={() => setNotice("")} />

      <Dialog
        open={open}
        onOpenChange={(value) => {
          setOpen(value);
          if (!value) setError("");
        }}
      >
        <DialogContent className="w-[min(540px,calc(100vw-32px))] max-w-[540px] rounded-[24px] border bg-card p-6">
          <div>
            <DialogTitle className="font-serif text-2xl font-semibold tracking-tight">
              {editingId ? "Edit layanan" : "Tambah layanan"}
            </DialogTitle>
            <DialogDescription className="mt-1 text-xs leading-6 text-muted-foreground">
              Nama, satuan, harga, dan estimasi hari bisa diubah kapan saja.
            </DialogDescription>
          </div>
          <form
            onSubmit={onSubmit}
            className="grid gap-3 sm:grid-cols-2"
            noValidate
          >
            <div className="flex flex-col gap-2 sm:col-span-2">
              <label htmlFor={nameId} className="text-sm font-semibold">
                Nama layanan
              </label>
              <input
                id={nameId}
                value={draft.name}
                onChange={(event) =>
                  setDraft((value) => ({ ...value, name: event.target.value }))
                }
                placeholder="Contoh: Cuci Kering Setrika"
                className="h-11 rounded-xl border bg-background px-4 text-sm outline-none focus:border-primary focus:ring-3 focus:ring-primary/15"
              />
            </div>
            <div className="flex flex-col gap-2">
              <label htmlFor="service-unit" className="text-sm font-semibold">
                Satuan
              </label>
              <select
                id="service-unit"
                value={draft.unit}
                onChange={(event) =>
                  setDraft((value) => ({ ...value, unit: event.target.value }))
                }
                className="h-11 rounded-xl border bg-background px-3 text-sm outline-none focus:border-primary focus:ring-3 focus:ring-primary/15"
              >
                <option value="kg">Per kilo (kg)</option>
                <option value="pcs">Per pcs</option>
              </select>
            </div>
            <div className="flex flex-col gap-2">
              <label htmlFor={priceId} className="text-sm font-semibold">
                Harga per satuan
              </label>
              <input
                id={priceId}
                type="number"
                min="500"
                value={draft.price}
                onChange={(event) =>
                  setDraft((value) => ({ ...value, price: event.target.value }))
                }
                placeholder="8000"
                className="h-11 rounded-xl border bg-background px-4 text-sm outline-none focus:border-primary focus:ring-3 focus:ring-primary/15"
              />
            </div>
            <div className="flex flex-col gap-2">
              <label htmlFor={daysId} className="text-sm font-semibold">
                Estimasi pengerjaan
              </label>
              <input
                id={daysId}
                type="number"
                min="1"
                max="14"
                value={draft.estimatedDays}
                onChange={(event) =>
                  setDraft((value) => ({
                    ...value,
                    estimatedDays: event.target.value,
                  }))
                }
                className="h-11 rounded-xl border bg-background px-4 text-sm outline-none focus:border-primary focus:ring-3 focus:ring-primary/15"
              />
            </div>
            <div className="flex items-end">
              <div className="flex w-full items-center justify-between gap-3 rounded-xl bg-secondary px-3 py-3">
                <span className="flex flex-col">
                  <span className="text-sm font-bold">Layanan aktif</span>
                  <span className="text-xs text-muted-foreground">
                    Tampil di form cucian baru.
                  </span>
                </span>
                <button
                  type="button"
                  role="switch"
                  aria-checked={draft.isActive}
                  aria-label="Status layanan aktif"
                  onClick={() =>
                    setDraft((value) => ({
                      ...value,
                      isActive: !value.isActive,
                    }))
                  }
                  className={cn(
                    "relative h-6 w-[42px] shrink-0 rounded-full border transition-colors",
                    draft.isActive
                      ? "border-primary bg-primary"
                      : "border-border bg-card",
                  )}
                >
                  <span
                    className={cn(
                      "absolute top-[3px] left-[3px] size-4 rounded-full bg-card shadow-sm transition-transform",
                      draft.isActive && "translate-x-[18px]",
                    )}
                    aria-hidden="true"
                  />
                </button>
              </div>
            </div>
            {error ? (
              <p
                role="alert"
                className="rounded-xl bg-accent-soft px-3 py-2.5 text-sm text-accent-ink sm:col-span-2"
              >
                {error}
              </p>
            ) : null}
            <div className="flex flex-col gap-2 sm:col-span-2 sm:flex-row">
              <button
                type="submit"
                disabled={pending}
                className="inline-flex h-11 flex-1 items-center justify-center rounded-full bg-primary px-4 text-sm font-bold text-primary-foreground hover:bg-primary-hover disabled:opacity-60"
              >
                {pending
                  ? "Menyimpan…"
                  : editingId
                    ? "Simpan perubahan"
                    : "Tambah layanan"}
              </button>
              <button
                type="button"
                onClick={() => setOpen(false)}
                className="inline-flex h-11 flex-1 items-center justify-center rounded-full border bg-card px-4 text-sm font-bold hover:border-primary hover:text-primary"
              >
                Batal
              </button>
            </div>
          </form>
        </DialogContent>
      </Dialog>
    </div>
  );
}
