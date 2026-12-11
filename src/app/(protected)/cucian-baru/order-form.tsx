"use client";

import { useId, useMemo, useState, type FormEvent } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  CalendarClock,
  Check,
  CircleAlert,
  Minus,
  Plus,
  ReceiptText,
  Save,
  Search,
  Shirt,
  Trash2,
  UserRound,
  UserRoundPlus,
} from "lucide-react";
import { cn } from "cn";
import { PageHeading } from "@/components/page-heading";
import { ServiceIcon } from "@/components/service-icon";
import { Toast } from "@/components/toast";
import {
  addDays,
  formatDateInput,
  formatQty,
  formatRupiah,
  initials,
  phoneForDisplay,
} from "@/lib/format";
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
};

type Service = {
  id: string;
  name: string;
  unit: string;
  price: number;
  estimatedDays: number;
};

type AddedItem = { rowId: string; serviceId: string; qty: number };

type CreatedOrder = {
  id: string;
  orderCode: string;
  invoiceNumber: string;
  totalAmount: number;
};

const NOTE_PRESETS = [
  "Pewangi lembut",
  "Jangan pakai pewangi",
  "Pisahkan baju putih",
  "Lipat rapi",
];

export function OrderForm({
  customers: initialCustomers,
  services,
  initialCustomerId,
}: {
  customers: Customer[];
  services: Service[];
  initialCustomerId?: string;
}) {
  const router = useRouter();
  const [customers, setCustomers] = useState(initialCustomers);
  const [customerMode, setCustomerMode] = useState<"existing" | "new">(
    initialCustomers.length ? "existing" : "new",
  );
  const [query, setQuery] = useState("");
  const [selectedId, setSelectedId] = useState(
    initialCustomers.find((customer) => customer.id === initialCustomerId)
      ?.id ??
      initialCustomers[0]?.id ??
      "",
  );
  const [newCustomer, setNewCustomer] = useState({
    name: "",
    phone: "",
    address: "",
    notes: "",
  });
  const [addingCustomer, setAddingCustomer] = useState(false);
  const [items, setItems] = useState<AddedItem[]>(() =>
    services[0]
      ? [
          {
            rowId: `row-${services[0].id}`,
            serviceId: services[0].id,
            qty: services[0].unit === "kg" ? 3.5 : 1,
          },
        ]
      : [],
  );
  const [estimateDate, setEstimateDate] = useState(
    formatDateInput(addDays(new Date(), 2)),
  );
  const [estimateTime, setEstimateTime] = useState("17:00");
  const [notes, setNotes] = useState("Pewangi lembut, lipat rapi");
  const [paymentStatus, setPaymentStatus] = useState<"belum_lunas" | "lunas">(
    "belum_lunas",
  );
  const [paymentMethod, setPaymentMethod] = useState<"tunai" | "transfer">(
    "tunai",
  );
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");
  const [pending, setPending] = useState(false);
  const [created, setCreated] = useState<CreatedOrder | null>(null);
  const nameId = useId();
  const phoneId = useId();
  const addressId = useId();
  const customerNotesId = useId();
  const notesId = useId();

  const selectedCustomer = customers.find(
    (customer) => customer.id === selectedId,
  );
  const filteredCustomers = customers.filter((customer) => {
    const needle = query.trim().toLowerCase();
    if (!needle) return true;
    return (
      customer.name.toLowerCase().includes(needle) ||
      customer.phone.includes(needle) ||
      customer.address.toLowerCase().includes(needle)
    );
  });

  const rows = useMemo(
    () =>
      items
        .map((item) => {
          const service = services.find((entry) => entry.id === item.serviceId);
          return service
            ? {
                ...item,
                service,
                subtotal: Math.round(item.qty * service.price),
              }
            : null;
        })
        .filter((row): row is NonNullable<typeof row> => Boolean(row)),
    [items, services],
  );
  const total = rows.reduce((sum, row) => sum + row.subtotal, 0);
  const canSubmit = Boolean(selectedCustomer) && rows.length > 0;

  function addService(service: Service) {
    setItems((list) => {
      if (list.some((item) => item.serviceId === service.id)) return list;
      return [
        ...list,
        {
          rowId: `row-${service.id}`,
          serviceId: service.id,
          qty: service.unit === "kg" ? 3.5 : 1,
        },
      ];
    });
    setError("");
  }

  function changeQty(rowId: string, direction: 1 | -1) {
    setItems((list) =>
      list.map((item) => {
        if (item.rowId !== rowId) return item;
        const service = services.find((entry) => entry.id === item.serviceId);
        if (!service) return item;
        const step = service.unit === "kg" ? 0.5 : 1;
        const min = service.unit === "kg" ? 0.5 : 1;
        const next = Math.min(
          100,
          Math.max(min, Number((item.qty + direction * step).toFixed(2))),
        );
        return { ...item, qty: next };
      }),
    );
  }

  async function addNewCustomer() {
    if (addingCustomer) return;
    if (!newCustomer.name.trim() || !newCustomer.phone.trim()) {
      setError("Nama dan nomor HP pelanggan baru wajib diisi.");
      return;
    }
    setAddingCustomer(true);
    setError("");
    try {
      const response = await fetch("/api/customers", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(newCustomer),
      });
      const payload = await response.json();
      if (!response.ok) {
        setError(
          payload?.error?.message ?? "Pelanggan tidak bisa ditambahkan.",
        );
        return;
      }
      const customer: Customer = {
        id: payload.data.id,
        name: payload.data.name,
        phone: payload.data.phone,
        address: payload.data.address ?? "",
        notes: payload.data.notes ?? "",
      };
      setCustomers((list) => [customer, ...list]);
      setSelectedId(customer.id);
      setCustomerMode("existing");
      setNewCustomer({ name: "", phone: "", address: "", notes: "" });
      setNotice(`${customer.name} ditambahkan dan dipilih.`);
      router.refresh();
    } catch {
      setError("Tidak bisa menghubungi server. Coba lagi.");
    } finally {
      setAddingCustomer(false);
    }
  }

  async function onSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (pending) return;
    if (!selectedCustomer) {
      setError("Pilih pelanggan dulu, atau tambahkan pelanggan baru.");
      return;
    }
    if (rows.length === 0) {
      setError("Tambahkan minimal satu layanan.");
      return;
    }
    const estimatedDone = new Date(`${estimateDate}T${estimateTime}:00+07:00`);
    if (Number.isNaN(estimatedDone.getTime())) {
      setError("Tanggal atau jam estimasi tidak valid.");
      return;
    }
    setPending(true);
    setError("");
    try {
      const response = await fetch("/api/orders", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          customerId: selectedCustomer.id,
          items: rows.map((row) => ({
            serviceId: row.service.id,
            qty: row.qty,
          })),
          estimatedDone: estimatedDone.toISOString(),
          notes,
          paymentStatus,
          paymentMethod: paymentStatus === "lunas" ? paymentMethod : undefined,
        }),
      });
      const payload = await response.json();
      if (!response.ok) {
        setError(payload?.error?.message ?? "Pesanan tidak bisa disimpan.");
        return;
      }
      setCreated(payload.data as CreatedOrder);
      router.refresh();
    } catch {
      setError(
        "Tidak bisa menghubungi server. Periksa koneksi lalu coba lagi.",
      );
    } finally {
      setPending(false);
    }
  }

  function resetForm() {
    setCreated(null);
    setItems(
      services[0]
        ? [
            {
              rowId: `row-${services[0].id}`,
              serviceId: services[0].id,
              qty: services[0].unit === "kg" ? 3.5 : 1,
            },
          ]
        : [],
    );
    setNotes("Pewangi lembut, lipat rapi");
    setPaymentStatus("belum_lunas");
    setPaymentMethod("tunai");
    setEstimateDate(formatDateInput(addDays(new Date(), 2)));
    setEstimateTime("17:00");
  }

  return (
    <div>
      <PageHeading
        back={{ href: "/dashboard", label: "Kembali ke dashboard" }}
        eyebrow="Pesanan baru"
        title="Catat cucian baru"
        description="Pilih pelanggan, tambahkan layanan, lalu tentukan estimasi selesai. Total dan invoice dihitung otomatis saat pesanan disimpan."
        actions={
          <div className="flex flex-wrap gap-2">
            {[
              { label: "Pelanggan", done: Boolean(selectedCustomer) },
              { label: "Layanan & jumlah", done: rows.length > 0 },
              { label: "Estimasi & bayar", done: true },
            ].map((step, index) => (
              <span
                key={step.label}
                className={cn(
                  "inline-flex items-center gap-2 rounded-full border px-3 py-1.5 text-xs font-semibold",
                  step.done
                    ? "border-primary/25 bg-primary-soft text-primary"
                    : "bg-card text-muted-foreground",
                )}
              >
                <span
                  className={cn(
                    "grid size-5 place-items-center rounded-full text-[11px] font-bold",
                    step.done
                      ? "bg-primary text-primary-foreground"
                      : "bg-secondary text-muted-foreground",
                  )}
                >
                  {index + 1}
                </span>
                {step.label}
              </span>
            ))}
          </div>
        }
      />

      <form
        onSubmit={onSubmit}
        className="grid items-start gap-5 xl:grid-cols-[minmax(0,1fr)_350px]"
        noValidate
      >
        <div className="flex min-w-0 flex-col gap-4">
          <section
            className="flex flex-col gap-4 rounded-2xl border bg-card p-5"
            aria-labelledby="customer-heading"
          >
            <div className="flex items-start gap-3">
              <span className="grid size-10 shrink-0 place-items-center rounded-xl bg-primary-soft text-primary">
                <UserRound className="size-5" aria-hidden="true" />
              </span>
              <div>
                <h2 id="customer-heading" className="text-lg font-bold">
                  1. Pelanggan
                </h2>
                <p className="text-xs leading-6 text-muted-foreground">
                  Pilih pelanggan lama atau tambahkan pelanggan baru.
                </p>
              </div>
            </div>

            <div className="grid grid-cols-2 gap-1 rounded-full border bg-secondary p-1">
              {[
                { id: "existing" as const, label: "Pelanggan lama" },
                { id: "new" as const, label: "Pelanggan baru" },
              ].map((mode) => (
                <button
                  key={mode.id}
                  type="button"
                  aria-pressed={customerMode === mode.id}
                  onClick={() => setCustomerMode(mode.id)}
                  className={cn(
                    "rounded-full px-3 py-2 text-xs font-bold transition-colors",
                    customerMode === mode.id
                      ? "bg-card text-primary shadow-sm"
                      : "text-muted-foreground",
                  )}
                >
                  {mode.label}
                </button>
              ))}
            </div>

            {customerMode === "existing" ? (
              <div className="flex flex-col gap-3">
                <div className="relative">
                  <Search
                    className="absolute top-1/2 left-3 size-4 -translate-y-1/2 text-muted-foreground"
                    aria-hidden="true"
                  />
                  <input
                    type="search"
                    value={query}
                    onChange={(event) => setQuery(event.target.value)}
                    placeholder="Cari nama atau nomor HP…"
                    aria-label="Cari pelanggan"
                    className="h-11 w-full rounded-xl border bg-background pr-4 pl-10 text-sm outline-none focus:border-primary focus:ring-3 focus:ring-primary/15"
                  />
                </div>
                <div
                  className="flex max-h-[340px] flex-col gap-2 overflow-y-auto pr-1"
                  role="group"
                  aria-label="Daftar pelanggan"
                >
                  {filteredCustomers.map((customer) => {
                    const selected = selectedId === customer.id;
                    return (
                      <button
                        key={customer.id}
                        type="button"
                        aria-pressed={selected}
                        onClick={() => {
                          setSelectedId(customer.id);
                          setError("");
                        }}
                        className={cn(
                          "flex w-full items-start gap-3 rounded-xl border bg-card p-3 text-left transition-colors",
                          selected
                            ? "border-primary bg-primary-soft"
                            : "hover:border-primary/40",
                        )}
                      >
                        <span
                          className={cn(
                            "grid size-10 shrink-0 place-items-center rounded-full text-xs font-extrabold",
                            selected
                              ? "bg-primary text-primary-foreground"
                              : "bg-secondary text-primary",
                          )}
                        >
                          {initials(customer.name)}
                        </span>
                        <span className="flex min-w-0 flex-1 flex-col gap-0.5">
                          <span className="text-sm font-bold">
                            {customer.name}
                          </span>
                          <span className="flex flex-wrap gap-x-3 text-xs text-muted-foreground">
                            <span>{phoneForDisplay(customer.phone)}</span>
                            <span>{customer.address}</span>
                          </span>
                          {customer.notes ? (
                            <span className="text-xs text-accent-ink">
                              Catatan: {customer.notes}
                            </span>
                          ) : null}
                        </span>
                        <span
                          className={cn(
                            "grid size-5 shrink-0 place-items-center rounded-full border",
                            selected
                              ? "border-primary bg-primary text-primary-foreground"
                              : "text-transparent",
                          )}
                        >
                          <Check className="size-3" aria-hidden="true" />
                        </span>
                      </button>
                    );
                  })}
                  {filteredCustomers.length === 0 ? (
                    <p className="rounded-xl border border-dashed bg-background px-4 py-4 text-sm text-muted-foreground">
                      Pelanggan tidak ditemukan. Tambahkan sebagai pelanggan
                      baru.
                    </p>
                  ) : null}
                </div>
              </div>
            ) : (
              <div className="grid gap-3 sm:grid-cols-2">
                <div className="flex flex-col gap-2">
                  <label htmlFor={nameId} className="text-sm font-semibold">
                    Nama pelanggan
                  </label>
                  <input
                    id={nameId}
                    value={newCustomer.name}
                    onChange={(event) =>
                      setNewCustomer((value) => ({
                        ...value,
                        name: event.target.value,
                      }))
                    }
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
                    value={newCustomer.phone}
                    onChange={(event) =>
                      setNewCustomer((value) => ({
                        ...value,
                        phone: event.target.value,
                      }))
                    }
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
                    value={newCustomer.address}
                    onChange={(event) =>
                      setNewCustomer((value) => ({
                        ...value,
                        address: event.target.value,
                      }))
                    }
                    placeholder="Alamat lengkap pelanggan"
                    className="h-11 rounded-xl border bg-background px-4 text-sm outline-none focus:border-primary focus:ring-3 focus:ring-primary/15"
                  />
                </div>
                <div className="flex flex-col gap-2 sm:col-span-2">
                  <label
                    htmlFor={customerNotesId}
                    className="text-sm font-semibold"
                  >
                    Catatan pelanggan{" "}
                    <span className="text-xs font-normal text-muted-foreground">
                      (opsional)
                    </span>
                  </label>
                  <input
                    id={customerNotesId}
                    value={newCustomer.notes}
                    onChange={(event) =>
                      setNewCustomer((value) => ({
                        ...value,
                        notes: event.target.value,
                      }))
                    }
                    placeholder="Contoh catatan: jangan pakai pewangi"
                    className="h-11 rounded-xl border bg-background px-4 text-sm outline-none focus:border-primary focus:ring-3 focus:ring-primary/15"
                  />
                </div>
                <div className="sm:col-span-2">
                  <button
                    type="button"
                    onClick={addNewCustomer}
                    disabled={addingCustomer}
                    className="inline-flex items-center gap-2 rounded-full border border-primary bg-card px-4 py-2.5 text-xs font-bold text-primary hover:bg-primary-soft disabled:opacity-60"
                  >
                    <UserRoundPlus className="size-4" aria-hidden="true" />
                    {addingCustomer
                      ? "Menyimpan…"
                      : "Tambahkan & pilih pelanggan ini"}
                  </button>
                </div>
              </div>
            )}
          </section>

          <section
            className="flex flex-col gap-4 rounded-2xl border bg-card p-5"
            aria-labelledby="services-heading"
          >
            <div className="flex items-start gap-3">
              <span className="grid size-10 shrink-0 place-items-center rounded-xl bg-primary-soft text-primary">
                <Shirt className="size-5" aria-hidden="true" />
              </span>
              <div>
                <h2 id="services-heading" className="text-lg font-bold">
                  2. Layanan &amp; jumlah
                </h2>
                <p className="text-xs leading-6 text-muted-foreground">
                  Tambahkan satu atau beberapa layanan ke pesanan ini.
                </p>
              </div>
            </div>

            {services.length === 0 ? (
              <p className="rounded-xl border border-dashed bg-background px-4 py-5 text-sm text-muted-foreground">
                Belum ada layanan aktif.{" "}
                <Link
                  href="/layanan"
                  className="font-bold text-primary underline"
                >
                  Tambahkan layanan
                </Link>{" "}
                dulu.
              </p>
            ) : (
              <div className="grid gap-2 sm:grid-cols-2">
                {services.map((service) => {
                  const added = items.some(
                    (item) => item.serviceId === service.id,
                  );
                  return (
                    <div
                      key={service.id}
                      className="flex items-center gap-3 rounded-xl border bg-card p-3"
                    >
                      <span className="grid size-8 shrink-0 place-items-center rounded-lg bg-accent-soft text-accent-ink">
                        <ServiceIcon name={service.name} className="size-4" />
                      </span>
                      <span className="flex min-w-0 flex-col">
                        <span className="text-sm font-bold">
                          {service.name}
                        </span>
                        <span className="text-xs text-muted-foreground">
                          {formatRupiah(service.price)} / {service.unit} · ±{" "}
                          {service.estimatedDays} hari
                        </span>
                      </span>
                      <button
                        type="button"
                        onClick={() => addService(service)}
                        disabled={added}
                        aria-label={`Tambahkan ${service.name}`}
                        className={cn(
                          "ml-auto inline-flex shrink-0 items-center gap-1 rounded-full border px-2.5 py-1.5 text-xs font-bold",
                          added
                            ? "text-muted-foreground opacity-50"
                            : "text-primary hover:bg-primary hover:text-primary-foreground",
                        )}
                      >
                        {added ? (
                          <Check className="size-3" aria-hidden="true" />
                        ) : (
                          <Plus className="size-3" aria-hidden="true" />
                        )}
                        {added ? "Ditambah" : "Tambah"}
                      </button>
                    </div>
                  );
                })}
              </div>
            )}

            <div className="flex flex-col gap-2">
              {rows.length === 0 ? (
                <p className="flex items-center gap-3 rounded-xl border border-dashed bg-background px-4 py-4 text-sm text-muted-foreground">
                  Belum ada layanan dipilih. Pilih dari daftar di atas.
                </p>
              ) : (
                rows.map((row) => (
                  <div
                    key={row.rowId}
                    className="flex flex-col gap-3 rounded-xl border bg-card p-3 sm:flex-row sm:items-center"
                  >
                    <div className="flex min-w-0 flex-1 flex-col">
                      <span className="text-sm font-bold">
                        {row.service.name}
                      </span>
                      <span className="mt-0.5 text-xs text-muted-foreground">
                        {formatRupiah(row.service.price)} / {row.service.unit} ·{" "}
                        {formatQty(row.qty, row.service.unit)}
                      </span>
                    </div>
                    <div className="flex items-center justify-between gap-3 sm:justify-end">
                      <div className="inline-flex items-center overflow-hidden rounded-full border">
                        <button
                          type="button"
                          onClick={() => changeQty(row.rowId, -1)}
                          disabled={
                            row.qty <= (row.service.unit === "kg" ? 0.5 : 1)
                          }
                          aria-label="Kurangi jumlah"
                          className="grid size-8 place-items-center bg-secondary hover:bg-primary-soft disabled:opacity-40"
                        >
                          <Minus className="size-3.5" aria-hidden="true" />
                        </button>
                        <span className="min-w-[68px] px-2 text-center text-sm font-bold">
                          {formatQty(row.qty, row.service.unit)}
                        </span>
                        <button
                          type="button"
                          onClick={() => changeQty(row.rowId, 1)}
                          aria-label="Tambah jumlah"
                          className="grid size-8 place-items-center bg-secondary hover:bg-primary-soft"
                        >
                          <Plus className="size-3.5" aria-hidden="true" />
                        </button>
                      </div>
                      <span className="text-sm font-bold whitespace-nowrap">
                        {formatRupiah(row.subtotal)}
                      </span>
                      <button
                        type="button"
                        onClick={() =>
                          setItems((list) =>
                            list.filter((item) => item.rowId !== row.rowId),
                          )
                        }
                        aria-label={`Hapus ${row.service.name}`}
                        className="grid size-7 place-items-center rounded-full text-muted-foreground hover:bg-accent-soft hover:text-accent-ink"
                      >
                        <Trash2 className="size-3.5" aria-hidden="true" />
                      </button>
                    </div>
                  </div>
                ))
              )}
            </div>
          </section>

          <section
            className="flex flex-col gap-4 rounded-2xl border bg-card p-5"
            aria-labelledby="details-heading"
          >
            <div className="flex items-start gap-3">
              <span className="grid size-10 shrink-0 place-items-center rounded-xl bg-primary-soft text-primary">
                <CalendarClock className="size-5" aria-hidden="true" />
              </span>
              <div>
                <h2 id="details-heading" className="text-lg font-bold">
                  3. Estimasi &amp; pembayaran
                </h2>
                <p className="text-xs leading-6 text-muted-foreground">
                  Tentukan kapan cucian selesai dan status pembayaran awal.
                </p>
              </div>
            </div>

            <div className="grid gap-3 sm:grid-cols-2">
              <div className="flex flex-col gap-2">
                <label
                  htmlFor="estimate-date"
                  className="text-sm font-semibold"
                >
                  Estimasi selesai
                </label>
                <input
                  id="estimate-date"
                  type="date"
                  value={estimateDate}
                  onChange={(event) => setEstimateDate(event.target.value)}
                  className="h-11 rounded-xl border bg-background px-4 text-sm outline-none focus:border-primary focus:ring-3 focus:ring-primary/15"
                />
              </div>
              <div className="flex flex-col gap-2">
                <label
                  htmlFor="estimate-time"
                  className="text-sm font-semibold"
                >
                  Jam
                </label>
                <select
                  id="estimate-time"
                  value={estimateTime}
                  onChange={(event) => setEstimateTime(event.target.value)}
                  className="h-11 rounded-xl border bg-background px-3 text-sm outline-none focus:border-primary focus:ring-3 focus:ring-primary/15"
                >
                  {["10:00", "12:00", "15:00", "17:00", "19:00"].map((time) => (
                    <option key={time} value={time}>
                      {time.replace(":", ".")}
                    </option>
                  ))}
                </select>
              </div>
            </div>

            <div className="flex flex-col gap-2">
              <label htmlFor={notesId} className="text-sm font-semibold">
                Catatan pesanan
              </label>
              <div className="flex flex-wrap gap-2">
                {NOTE_PRESETS.map((preset) => (
                  <button
                    key={preset}
                    type="button"
                    onClick={() =>
                      setNotes((current) => {
                        if (!current.trim()) return preset;
                        if (current.includes(preset)) return current;
                        return `${current.trim()}. ${preset}`;
                      })
                    }
                    className="rounded-full border bg-card px-3 py-1.5 text-xs font-semibold text-muted-foreground hover:border-primary hover:text-primary"
                  >
                    {preset}
                  </button>
                ))}
              </div>
              <textarea
                id={notesId}
                value={notes}
                onChange={(event) => setNotes(event.target.value)}
                placeholder="Contoh: pisahkan baju putih, lipat rapi…"
                className="min-h-[88px] rounded-xl border bg-background px-4 py-3 text-sm outline-none focus:border-primary focus:ring-3 focus:ring-primary/15"
              />
            </div>

            <div className="flex flex-col gap-2">
              <span className="text-sm font-semibold">Pembayaran saat ini</span>
              <div className="grid gap-2 sm:grid-cols-2">
                {[
                  {
                    id: "belum_lunas" as const,
                    title: "Belum lunas",
                    body: "Ditagih saat pelanggan mengambil cucian.",
                  },
                  {
                    id: "lunas" as const,
                    title: "Lunas sekarang",
                    body: "Pelanggan sudah membayar di outlet.",
                  },
                ].map((option) => (
                  <button
                    key={option.id}
                    type="button"
                    aria-pressed={paymentStatus === option.id}
                    onClick={() => setPaymentStatus(option.id)}
                    className={cn(
                      "flex items-start gap-2 rounded-xl border p-3 text-left transition-colors",
                      paymentStatus === option.id
                        ? "border-primary bg-primary-soft"
                        : "bg-card hover:border-primary/40",
                    )}
                  >
                    <span
                      className={cn(
                        "mt-0.5 grid size-4 shrink-0 place-items-center rounded-full border-2",
                        paymentStatus === option.id
                          ? "border-primary bg-primary shadow-[inset_0_0_0_3px_var(--color-surface)]"
                          : "border-border bg-card",
                      )}
                      aria-hidden="true"
                    />
                    <span className="flex flex-col gap-0.5">
                      <span className="text-sm font-bold">{option.title}</span>
                      <span className="text-xs leading-5 text-muted-foreground">
                        {option.body}
                      </span>
                    </span>
                  </button>
                ))}
              </div>
            </div>

            {paymentStatus === "lunas" ? (
              <div className="flex flex-col gap-2">
                <label
                  htmlFor="payment-method"
                  className="text-sm font-semibold"
                >
                  Metode pembayaran
                </label>
                <select
                  id="payment-method"
                  value={paymentMethod}
                  onChange={(event) =>
                    setPaymentMethod(event.target.value as "tunai" | "transfer")
                  }
                  className="h-11 rounded-xl border bg-background px-3 text-sm outline-none focus:border-primary focus:ring-3 focus:ring-primary/15"
                >
                  <option value="tunai">Tunai</option>
                  <option value="transfer">Transfer manual</option>
                </select>
              </div>
            ) : null}

            {error ? (
              <p
                role="alert"
                className="flex items-start gap-2 rounded-xl bg-accent-soft px-3 py-2.5 text-sm leading-6 text-accent-ink"
              >
                <CircleAlert
                  className="mt-0.5 size-4 shrink-0"
                  aria-hidden="true"
                />
                {error}
              </p>
            ) : null}
          </section>
        </div>

        <aside
          className="flex flex-col gap-4 rounded-2xl bg-primary p-5 text-primary-foreground xl:sticky xl:top-6"
          aria-label="Ringkasan pesanan"
        >
          <span className="inline-flex items-center gap-2 text-[11px] font-bold tracking-[0.08em] text-primary-foreground/70 uppercase">
            <ReceiptText className="size-3.5" aria-hidden="true" />
            Ringkasan pesanan
          </span>
          <h2 className="font-serif text-2xl font-semibold tracking-tight">
            Siap disimpan?
          </h2>
          <p className="rounded-xl border border-dashed border-primary-foreground/20 bg-primary-foreground/8 px-3 py-3 text-xs leading-6 text-primary-foreground/75">
            Kode pesanan dan nomor invoice dibuat otomatis saat kamu menyimpan
            pesanan ini.
          </p>

          <div>
            <span className="text-xs text-primary-foreground/70">
              Pelanggan
            </span>
            <div className="mt-1 text-sm font-bold">
              {selectedCustomer?.name ?? "Belum dipilih"}
            </div>
            <div className="mt-0.5 text-xs text-primary-foreground/70">
              {selectedCustomer
                ? phoneForDisplay(selectedCustomer.phone)
                : "Pilih pelanggan dulu"}
            </div>
          </div>

          <div className="flex flex-col gap-2">
            <span className="text-xs text-primary-foreground/70">Layanan</span>
            {rows.length === 0 ? (
              <span className="text-xs text-primary-foreground/70">
                Belum ada layanan
              </span>
            ) : (
              rows.map((row) => (
                <div
                  key={row.rowId}
                  className="flex items-start justify-between gap-3 text-xs"
                >
                  <span>
                    {row.service.name} · {formatQty(row.qty, row.service.unit)}
                  </span>
                  <span className="font-bold whitespace-nowrap">
                    {formatRupiah(row.subtotal)}
                  </span>
                </div>
              ))
            )}
          </div>

          <div className="flex items-center justify-between gap-3 border-t border-primary-foreground/20 pt-3">
            <span className="text-xs text-primary-foreground/70">
              Estimasi selesai
            </span>
            <span className="text-sm font-bold">
              {estimateDate.split("-").reverse().join("/")} ·{" "}
              {estimateTime.replace(":", ".")}
            </span>
          </div>
          <div className="flex items-center justify-between gap-3 border-t border-primary-foreground/20 pt-3">
            <span className="text-xs text-primary-foreground/70">
              Pembayaran
            </span>
            <span className="text-sm font-bold">
              {paymentStatus === "lunas"
                ? `Lunas · ${paymentMethod === "tunai" ? "Tunai" : "Transfer"}`
                : "Belum lunas"}
            </span>
          </div>

          <div className="flex items-baseline justify-between gap-3 border-t border-primary-foreground/25 pt-3">
            <span className="text-sm text-primary-foreground/75">Total</span>
            <span className="font-serif text-3xl font-semibold tracking-tight">
              {formatRupiah(total)}
            </span>
          </div>

          <button
            type="submit"
            disabled={!canSubmit || pending}
            className="inline-flex h-12 w-full items-center justify-center gap-2 rounded-full bg-accent px-5 text-base font-extrabold text-accent-foreground transition-colors hover:bg-accent-hover disabled:opacity-50"
          >
            <Save className="size-4" aria-hidden="true" />
            {pending ? "Menyimpan…" : "Simpan & buat invoice"}
          </button>
          <p className="text-center text-xs leading-6 text-primary-foreground/70">
            Invoice bisa dicetak atau dibagikan ke pelanggan setelah tersimpan.
          </p>
        </aside>
      </form>

      <Toast message={notice} onClose={() => setNotice("")} />

      <Dialog
        open={Boolean(created)}
        onOpenChange={(open) => {
          if (!open) setCreated(null);
        }}
      >
        <DialogContent className="w-[min(520px,calc(100vw-32px))] max-w-[520px] gap-0 rounded-[28px] border bg-card p-0">
          {created ? (
            <div className="flex flex-col gap-4 p-6">
              <span className="grid size-12 place-items-center rounded-full bg-success-soft text-success">
                <Check className="size-6" aria-hidden="true" />
              </span>
              <div className="flex flex-col gap-1">
                <DialogTitle className="font-serif text-2xl font-semibold tracking-tight">
                  Pesanan berhasil dicatat
                </DialogTitle>
                <DialogDescription className="text-sm leading-6 text-muted-foreground">
                  {selectedCustomer?.name} · {formatRupiah(created.totalAmount)}
                  . Berikan kode pesanan ini ke pelanggan supaya mereka bisa
                  melacak cucian.
                </DialogDescription>
              </div>
              <div className="grid gap-2 sm:grid-cols-2">
                <div className="flex flex-col gap-1 rounded-xl border bg-secondary p-3">
                  <span className="text-xs text-muted-foreground">
                    Kode pesanan
                  </span>
                  <span className="text-base font-extrabold tracking-tight text-primary">
                    {created.orderCode}
                  </span>
                </div>
                <div className="flex flex-col gap-1 rounded-xl border bg-secondary p-3">
                  <span className="text-xs text-muted-foreground">
                    Nomor invoice
                  </span>
                  <span className="text-base font-extrabold tracking-tight text-primary">
                    {created.invoiceNumber}
                  </span>
                </div>
              </div>
              <Link
                href={`/pesanan/${created.id}`}
                className="inline-flex h-11 items-center justify-center gap-2 rounded-full bg-primary px-5 text-sm font-bold text-primary-foreground hover:bg-primary-hover"
              >
                Lihat detail pesanan
              </Link>
              <div className="grid gap-2 sm:grid-cols-2">
                <button
                  type="button"
                  onClick={resetForm}
                  className="inline-flex h-11 items-center justify-center gap-2 rounded-full border bg-card px-4 text-sm font-bold hover:border-primary hover:text-primary"
                >
                  <Plus className="size-4" aria-hidden="true" />
                  Catat pesanan lain
                </button>
                <button
                  type="button"
                  onClick={() => setCreated(null)}
                  className="inline-flex h-11 items-center justify-center rounded-full border bg-card px-4 text-sm font-bold hover:border-primary hover:text-primary"
                >
                  Tutup
                </button>
              </div>
            </div>
          ) : null}
        </DialogContent>
      </Dialog>
    </div>
  );
}
