"use client";

import { useId, useState, type FormEvent } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  ArrowRight,
  Search,
  ShieldCheck,
  UserPlus,
  Users,
  UserRoundPlus,
  UserX,
} from "lucide-react";
import { PageHeading } from "@/components/page-heading";
import { EmptyState } from "@/components/empty-state";
import { Toast } from "@/components/toast";
import { formatDate, initials, phoneForDisplay } from "@/lib/format";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogTitle,
} from "@/components/ui/dialog";

type Customer = {
  id: string;
  name: string;
  phone: string;
  address: string;
  notes: string;
  totalOrders: number;
  lastOrderAt: Date | string | null;
  createdAt: Date | string;
};

export function CustomersClient({
  customers,
  stats,
}: {
  customers: Customer[];
  stats: { totalCustomers: number; newThisMonth: number };
}) {
  const router = useRouter();
  const [items, setItems] = useState(customers);
  const [query, setQuery] = useState("");
  const [sort, setSort] = useState("name-asc");
  const [open, setOpen] = useState(false);
  const [draft, setDraft] = useState({
    name: "",
    phone: "",
    address: "",
    notes: "",
  });
  const [error, setError] = useState("");
  const [pending, setPending] = useState(false);
  const [notice, setNotice] = useState("");
  const nameId = useId();
  const phoneId = useId();
  const addressId = useId();
  const notesId = useId();

  const filtered = items
    .filter((customer) => {
      const needle = query.trim().toLowerCase();
      if (!needle) return true;
      return (
        customer.name.toLowerCase().includes(needle) ||
        customer.phone.includes(needle) ||
        customer.address.toLowerCase().includes(needle)
      );
    })
    .sort((a, b) => {
      if (sort === "orders")
        return b.totalOrders - a.totalOrders || a.name.localeCompare(b.name);
      if (sort === "name-desc") return b.name.localeCompare(a.name);
      return a.name.localeCompare(b.name);
    });

  async function onSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (pending) return;
    if (!draft.name.trim() || !draft.phone.trim()) {
      setError("Nama dan nomor HP wajib diisi.");
      return;
    }
    setPending(true);
    setError("");
    try {
      const response = await fetch("/api/customers", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(draft),
      });
      const payload = await response.json();
      if (!response.ok) {
        setError(payload?.error?.message ?? "Pelanggan tidak bisa disimpan.");
        return;
      }
      setItems((list) => [
        {
          id: payload.data.id,
          name: payload.data.name,
          phone: payload.data.phone,
          address: payload.data.address ?? "",
          notes: payload.data.notes ?? "",
          totalOrders: 0,
          lastOrderAt: null,
          createdAt: payload.data.createdAt,
        },
        ...list,
      ]);
      setOpen(false);
      setDraft({ name: "", phone: "", address: "", notes: "" });
      setNotice(`${payload.data.name} ditambahkan ke daftar pelanggan.`);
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
        eyebrow="Data pelanggan"
        title="Pelanggan"
        description="Simpan nama, nomor HP, dan catatan khusus pelanggan. Data ini dipakai saat mencatat cucian dan verifikasi halaman lacak."
        actions={
          <button
            type="button"
            onClick={() => setOpen(true)}
            className="inline-flex items-center gap-2 rounded-full bg-primary px-5 py-3 text-sm font-bold text-primary-foreground hover:bg-primary-hover"
          >
            <UserPlus className="size-4" aria-hidden="true" />
            Tambah pelanggan
          </button>
        }
      />

      <div className="mb-5 flex flex-wrap gap-2">
        <span className="inline-flex items-center gap-2 rounded-full border bg-card px-3 py-2 text-xs text-muted-foreground">
          <Users className="size-3.5 text-primary" aria-hidden="true" />
          <strong className="text-sm text-foreground">
            {stats.totalCustomers}
          </strong>{" "}
          pelanggan terdaftar
        </span>
        <span className="inline-flex items-center gap-2 rounded-full border bg-card px-3 py-2 text-xs text-muted-foreground">
          <UserRoundPlus className="size-3.5 text-primary" aria-hidden="true" />
          <strong className="text-sm text-foreground">
            {stats.newThisMonth}
          </strong>{" "}
          baru bulan ini
        </span>
        <span className="inline-flex items-center gap-2 rounded-full border bg-card px-3 py-2 text-xs text-muted-foreground">
          <ShieldCheck className="size-3.5 text-primary" aria-hidden="true" />
          Hanya terlihat oleh staff
        </span>
      </div>

      <section className="mb-4 flex flex-col gap-3 rounded-2xl border bg-card p-4 sm:flex-row sm:items-center">
        <div className="relative flex-1">
          <Search
            className="absolute top-1/2 left-3 size-4 -translate-y-1/2 text-muted-foreground"
            aria-hidden="true"
          />
          <input
            type="search"
            value={query}
            onChange={(event) => setQuery(event.target.value)}
            placeholder="Cari nama, nomor HP, atau alamat…"
            aria-label="Cari pelanggan"
            className="h-11 w-full rounded-xl border bg-background pr-4 pl-10 text-sm outline-none focus:border-primary focus:ring-3 focus:ring-primary/15"
          />
        </div>
        <select
          value={sort}
          onChange={(event) => setSort(event.target.value)}
          aria-label="Urutkan pelanggan"
          className="h-11 rounded-xl border bg-background px-3 text-sm font-medium outline-none focus:border-primary focus:ring-3 focus:ring-primary/15"
        >
          <option value="name-asc">Nama A–Z</option>
          <option value="name-desc">Nama Z–A</option>
          <option value="orders">Pesanan terbanyak</option>
        </select>
      </section>

      <p className="mb-3 text-xs text-muted-foreground">
        Menampilkan {filtered.length} dari {items.length} pelanggan.
      </p>

      {filtered.length === 0 ? (
        <EmptyState
          icon={UserX}
          title="Pelanggan tidak ditemukan"
          description="Coba kata kunci lain atau tambahkan pelanggan baru ke daftar outlet."
          action={
            <button
              type="button"
              onClick={() => setQuery("")}
              className="rounded-full border bg-card px-4 py-2.5 text-sm font-bold hover:border-primary hover:text-primary"
            >
              Reset pencarian
            </button>
          }
        />
      ) : (
        <>
          <div className="hidden overflow-hidden rounded-2xl border bg-card lg:block">
            <table className="w-full border-collapse text-sm">
              <thead>
                <tr className="bg-secondary">
                  {["Pelanggan", "Kontak", "Pesanan", "Terakhir cuci", ""].map(
                    (header, index) => (
                      <th
                        key={`${header}-${index}`}
                        scope="col"
                        className="px-3 py-3 text-left text-[11px] font-bold tracking-[0.08em] text-muted-foreground uppercase first:pl-4 last:pr-4"
                      >
                        {header || <span className="sr-only">Aksi</span>}
                      </th>
                    ),
                  )}
                </tr>
              </thead>
              <tbody>
                {filtered.map((customer) => (
                  <tr
                    key={customer.id}
                    className="border-t hover:bg-secondary/60"
                  >
                    <td className="py-3 pl-4">
                      <div className="flex items-center gap-3">
                        <span className="grid size-8 shrink-0 place-items-center rounded-full bg-primary-soft text-xs font-extrabold text-primary">
                          {initials(customer.name)}
                        </span>
                        <span className="flex min-w-0 flex-col">
                          <span className="truncate font-bold">
                            {customer.name}
                          </span>
                          <span className="max-w-[210px] truncate text-xs text-muted-foreground">
                            {customer.notes ||
                              `Pelanggan sejak ${formatDate(customer.createdAt)}`}
                          </span>
                        </span>
                      </div>
                    </td>
                    <td className="px-3 py-3">
                      <span className="block text-sm font-semibold">
                        {phoneForDisplay(customer.phone)}
                      </span>
                      <span className="block text-xs text-muted-foreground">
                        {customer.address || "Alamat belum diisi"}
                      </span>
                    </td>
                    <td className="px-3 py-3">
                      <span className="inline-flex items-center gap-1 font-bold">
                        <Users className="size-3.5" aria-hidden="true" />
                        {customer.totalOrders}×
                      </span>
                    </td>
                    <td className="px-3 py-3 text-xs text-muted-foreground">
                      {customer.lastOrderAt
                        ? formatDate(customer.lastOrderAt)
                        : "Belum pernah"}
                    </td>
                    <td className="py-3 pr-4 text-right">
                      <Link
                        href={`/cucian-baru?customer=${customer.id}`}
                        className="inline-flex items-center gap-1 rounded-full border bg-card px-3 py-2 text-xs font-bold text-primary hover:border-primary hover:bg-primary hover:text-primary-foreground"
                      >
                        Buat pesanan
                        <ArrowRight className="size-3" aria-hidden="true" />
                      </Link>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>

          <div className="flex flex-col gap-3 lg:hidden">
            {filtered.map((customer) => (
              <article
                key={customer.id}
                className="flex flex-col gap-3 rounded-2xl border bg-card p-4"
              >
                <div className="flex items-center gap-3">
                  <span className="grid size-10 shrink-0 place-items-center rounded-full bg-primary-soft text-xs font-extrabold text-primary">
                    {initials(customer.name)}
                  </span>
                  <span className="flex min-w-0 flex-col">
                    <span className="font-bold">{customer.name}</span>
                    <span className="truncate text-xs text-muted-foreground">
                      {customer.notes ||
                        `Pelanggan sejak ${formatDate(customer.createdAt)}`}
                    </span>
                  </span>
                </div>
                <div className="flex flex-col gap-1 text-sm">
                  <span className="font-semibold">
                    {phoneForDisplay(customer.phone)}
                  </span>
                  <span className="text-xs text-muted-foreground">
                    {customer.address || "Alamat belum diisi"}
                  </span>
                </div>
                <div className="flex flex-wrap gap-x-4 gap-y-1 border-t border-dashed pt-3 text-xs text-muted-foreground">
                  <span>
                    <strong className="text-foreground">
                      {customer.totalOrders}×
                    </strong>{" "}
                    pesanan
                  </span>
                  <span>
                    Terakhir:{" "}
                    <strong className="text-foreground">
                      {customer.lastOrderAt
                        ? formatDate(customer.lastOrderAt)
                        : "Belum pernah"}
                    </strong>
                  </span>
                </div>
                <Link
                  href={`/cucian-baru?customer=${customer.id}`}
                  className="inline-flex items-center justify-center gap-1 rounded-full border px-3 py-2 text-xs font-bold text-primary"
                >
                  Buat pesanan
                  <ArrowRight className="size-3" aria-hidden="true" />
                </Link>
              </article>
            ))}
          </div>
        </>
      )}

      <p className="mt-4 flex items-start gap-2 text-xs leading-6 text-muted-foreground">
        <ShieldCheck
          className="mt-1 size-4 shrink-0 text-primary"
          aria-hidden="true"
        />
        Nama, nomor HP, dan alamat pelanggan hanya terlihat oleh staff yang
        login.
      </p>

      <Toast message={notice} onClose={() => setNotice("")} />

      <Dialog
        open={open}
        onOpenChange={(value) => {
          setOpen(value);
          if (!value) setError("");
        }}
      >
        <DialogContent className="w-[min(520px,calc(100vw-32px))] max-w-[520px] rounded-[24px] border bg-card p-6">
          <div>
            <DialogTitle className="font-serif text-2xl font-semibold tracking-tight">
              Tambah pelanggan
            </DialogTitle>
            <DialogDescription className="mt-1 text-xs leading-6 text-muted-foreground">
              Cukup nama dan nomor HP. Alamat dan catatan bisa diisi nanti.
            </DialogDescription>
          </div>
          <form
            onSubmit={onSubmit}
            className="grid gap-3 sm:grid-cols-2"
            noValidate
          >
            <div className="flex flex-col gap-2">
              <label htmlFor={nameId} className="text-sm font-semibold">
                Nama pelanggan
              </label>
              <input
                id={nameId}
                value={draft.name}
                onChange={(event) => {
                  setDraft((value) => ({ ...value, name: event.target.value }));
                  setError("");
                }}
                placeholder="Nama lengkap pelanggan"
                className="h-11 rounded-xl border bg-background px-4 text-sm outline-none focus:border-primary focus:ring-3 focus:ring-primary/15"
              />
            </div>
            <div className="flex flex-col gap-2">
              <label htmlFor={phoneId} className="text-sm font-semibold">
                Nomor HP
              </label>
              <input
                id={phoneId}
                value={draft.phone}
                onChange={(event) => {
                  setDraft((value) => ({
                    ...value,
                    phone: event.target.value,
                  }));
                  setError("");
                }}
                placeholder="08xx-xxxx-xxxx"
                inputMode="tel"
                className="h-11 rounded-xl border bg-background px-4 text-sm outline-none focus:border-primary focus:ring-3 focus:ring-primary/15"
              />
            </div>
            <div className="flex flex-col gap-2 sm:col-span-2">
              <label htmlFor={addressId} className="text-sm font-semibold">
                Alamat{" "}
                <span className="text-xs font-normal text-muted-foreground">
                  (opsional)
                </span>
              </label>
              <input
                id={addressId}
                value={draft.address}
                onChange={(event) =>
                  setDraft((value) => ({
                    ...value,
                    address: event.target.value,
                  }))
                }
                placeholder="Alamat lengkap pelanggan"
                className="h-11 rounded-xl border bg-background px-4 text-sm outline-none focus:border-primary focus:ring-3 focus:ring-primary/15"
              />
            </div>
            <div className="flex flex-col gap-2 sm:col-span-2">
              <label htmlFor={notesId} className="text-sm font-semibold">
                Catatan khusus{" "}
                <span className="text-xs font-normal text-muted-foreground">
                  (opsional)
                </span>
              </label>
              <textarea
                id={notesId}
                value={draft.notes}
                onChange={(event) =>
                  setDraft((value) => ({ ...value, notes: event.target.value }))
                }
                placeholder="Contoh: jangan pakai pewangi, pisahkan baju putih…"
                className="min-h-[76px] rounded-xl border bg-background px-4 py-3 text-sm outline-none focus:border-primary focus:ring-3 focus:ring-primary/15"
              />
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
                className="inline-flex h-11 flex-1 items-center justify-center gap-2 rounded-full bg-primary px-4 text-sm font-bold text-primary-foreground hover:bg-primary-hover disabled:opacity-60"
              >
                {pending ? "Menyimpan…" : "Simpan pelanggan"}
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
