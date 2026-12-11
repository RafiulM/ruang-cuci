import type { Metadata } from "next";
import Link from "next/link";
import {
  ArrowRight,
  ArrowUpRight,
  Calculator,
  Check,
  Clock3,
  FileClock,
  Info,
  MapPin,
  Plus,
  Route,
  Search,
  Smartphone,
  Sparkles,
  Ticket,
  WashingMachine,
} from "lucide-react";
import { PublicHeader } from "@/components/public-header";
import { ServiceIcon } from "@/components/service-icon";
import { formatRupiah } from "@/lib/format";
import { getOutletSettings } from "@/services/outlet.service";
import { listServices } from "@/services/services.service";

export const metadata: Metadata = {
  title: "Ruang Cuci — Laundry kiloan dengan status yang jelas",
};
export const dynamic = "force-dynamic";

const features = [
  {
    icon: Route,
    title: "Status yang selalu jujur",
    body: "Setiap tahap — dari diterima sampai siap diambil — tercatat lengkap dengan waktunya.",
    tag: "6 tahap status",
  },
  {
    icon: Calculator,
    title: "Tagihan dihitung otomatis",
    body: "Harga per kilo atau per pcs langsung jadi total. Tidak ada hitung manual yang bikin ragu.",
    tag: "Transparan",
  },
  {
    icon: Smartphone,
    title: "Lacak tanpa akun",
    body: "Cukup kode pesanan dan nomor HP. Status dan tagihan langsung terbuka di HP.",
    tag: "Tanpa login",
  },
  {
    icon: FileClock,
    title: "Riwayat yang rapi",
    body: "Invoice dan status pembayaran tersimpan, jadi mudah dicek lagi kapan pun dibutuhkan.",
    tag: "Tunai / transfer",
  },
];

const steps = [
  {
    title: "Serahkan cucian",
    body: "Staff menimbang, memilih layanan, dan mencatat pesananmu langsung di outlet.",
  },
  {
    title: "Simpan kodenya",
    body: "Kamu menerima kode pesanan dan estimasi selesai. Invoice dibuat otomatis.",
  },
  {
    title: "Lacak dari HP",
    body: "Masukkan kode + nomor HP di halaman lacak. Status dan tagihan langsung terlihat.",
  },
];

const faqs = [
  {
    q: "Bagaimana cara melacak cucian?",
    a: "Buka halaman Lacak, masukkan kode pesanan yang tertera di nota dan nomor HP yang kamu berikan saat mencuci. Status terbaru, estimasi selesai, dan total tagihan akan langsung muncul.",
  },
  {
    q: "Apakah harus punya akun untuk melacak?",
    a: "Tidak. Halaman lacak bisa dibuka tanpa akun. Kamu hanya perlu kode pesanan dan nomor HP yang terdaftar di pesanan tersebut.",
  },
  {
    q: "Berapa lama pengerjaan normal?",
    a: "Layanan reguler biasanya selesai dalam 2–3 hari. Layanan express sekitar 1 hari, tergantung antrean. Estimasi pasti selalu tercantum di pesananmu.",
  },
  {
    q: "Bisa bayar dengan transfer?",
    a: "Bisa. Pembayaran dilakukan di outlet dengan tunai atau transfer manual. Setelah dibayar, staff akan mengubah status invoice menjadi lunas.",
  },
  {
    q: "Bagaimana kalau cucian belum diambil?",
    a: "Cucian yang sudah siap akan kami simpan dengan aman. Kalau lebih dari 7 hari, outlet akan menghubungi nomor HP yang terdaftar.",
  },
];

export default async function HomePage() {
  const [outlet, activeServices] = await Promise.all([
    getOutletSettings(),
    listServices(false),
  ]);
  const services = activeServices.slice(0, 3);
  const popularService = activeServices.reduce<
    (typeof activeServices)[number] | null
  >(
    (best, service) =>
      !best || service.monthlyOrders > best.monthlyOrders ? service : best,
    null,
  );
  const popularId =
    popularService && popularService.monthlyOrders > 0
      ? popularService.id
      : null;

  return (
    <div className="min-h-screen bg-background">
      <PublicHeader />

      <main id="main-content">
        <section className="hero-glow relative overflow-hidden">
          <div className="mx-auto grid w-full max-w-[1180px] items-center gap-14 px-5 py-12 sm:px-8 pb-20 lg:grid-cols-[1.12fr_0.88fr] lg:gap-16 lg:pt-16 lg:pb-24">
            <div className="flex flex-col items-start gap-5">
              <span className="inline-flex items-center gap-2 rounded-full bg-primary-soft px-4 py-2 text-[11px] font-bold tracking-[0.08em] text-primary uppercase">
                <Sparkles className="size-3.5" aria-hidden="true" />
                Laundry kiloan yang bisa kamu pantau
              </span>

              <h1 className="text-balance font-serif text-3xl font-semibold leading-[1.08] tracking-tight text-foreground sm:text-5xl xl:text-[54px]">
                Cucian bersih,
                <br />
                statusnya <em className="italic text-primary">selalu jelas.</em>
              </h1>

              <p className="max-w-[560px] text-lg leading-8 text-muted-foreground">
                {outlet.name} menimbang, mencuci, dan menyetrika pakaianmu —
                sambil mencatat setiap tahapnya. Kamu cukup memegang satu kode
                pesanan untuk tahu persis kapan cucian siap diambil.
              </p>

              <div className="flex flex-wrap gap-3">
                <Link
                  href="/lacak"
                  className="inline-flex items-center justify-center gap-2 rounded-full bg-primary px-6 py-3.5 text-base font-bold text-primary-foreground transition-colors hover:bg-primary-hover"
                >
                  <Search className="size-4.5" aria-hidden="true" />
                  Lacak cucian sekarang
                </Link>
                <Link
                  href="#layanan"
                  className="inline-flex items-center justify-center gap-2 rounded-full border bg-card px-6 py-3.5 text-base font-bold text-foreground transition-colors hover:border-primary hover:text-primary"
                >
                  Lihat layanan &amp; harga
                  <ArrowRight className="size-4" aria-hidden="true" />
                </Link>
              </div>

              <div className="mt-1 flex flex-wrap gap-x-6 gap-y-3">
                {[
                  "Tanpa unduh aplikasi",
                  "Tanpa perlu telepon",
                  "Bayar di outlet",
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

            <div className="relative mx-auto w-full max-w-[520px]">
              <span
                aria-hidden="true"
                className="absolute top-10 left-1/2 size-[340px] -translate-x-1/2 rounded-full bg-primary-soft sm:size-[420px]"
              />
              <span
                aria-hidden="true"
                className="absolute top-16 left-1/2 size-[300px] -translate-x-1/2 rounded-full border border-dashed border-primary/25 sm:size-[370px]"
              />

              <div className="relative rounded-[28px] border bg-card p-5 shadow-card sm:p-6">
                <div className="flex items-center justify-between gap-3">
                  <span className="inline-flex items-center gap-2 text-xs font-bold tracking-[0.08em] text-muted-foreground uppercase">
                    <Ticket
                      className="size-4 text-primary"
                      aria-hidden="true"
                    />
                    Alur status pesanan
                  </span>
                  <span className="rounded-full bg-primary-soft px-3 py-1 text-xs font-bold text-primary">
                    6 tahap
                  </span>
                </div>

                <div className="mt-4 flex flex-col gap-2 border-b pb-4">
                  {[
                    "Diterima",
                    "Dicuci",
                    "Dikeringkan / disetrika",
                    "Siap diambil",
                    "Sudah diambil",
                  ].map((step, index) => {
                    const current = index === 3;
                    const done = index < 3;
                    return (
                      <div
                        key={step}
                        className={
                          current
                            ? "flex items-center gap-3 rounded-xl border border-accent bg-accent-soft px-3 py-2.5"
                            : "flex items-center gap-3 rounded-xl bg-secondary/70 px-3 py-2.5"
                        }
                      >
                        <span
                          className={
                            current
                              ? "grid size-6 shrink-0 place-items-center rounded-full bg-accent text-accent-foreground"
                              : done
                                ? "grid size-6 shrink-0 place-items-center rounded-full bg-primary text-primary-foreground"
                                : "grid size-6 shrink-0 place-items-center rounded-full border bg-card text-muted-foreground"
                          }
                        >
                          {current ? (
                            <Clock3 className="size-3.5" aria-hidden="true" />
                          ) : done ? (
                            <Check className="size-3.5" aria-hidden="true" />
                          ) : (
                            <span
                              className="size-1.5 rounded-full bg-current"
                              aria-hidden="true"
                            />
                          )}
                        </span>
                        <span className="text-sm font-bold">{step}</span>
                        <span className="ml-auto text-[11px] text-muted-foreground">
                          {done
                            ? "Tercatat"
                            : current
                              ? "Saat ini"
                              : "Menunggu"}
                        </span>
                      </div>
                    );
                  })}
                </div>

                <div className="mt-4 rounded-xl bg-primary p-4 text-primary-foreground">
                  <div className="flex items-center justify-between gap-3">
                    <span className="text-xs font-bold tracking-[0.08em] text-primary-foreground/75 uppercase">
                      Invoice otomatis
                    </span>
                    <Calculator
                      className="size-4 text-accent"
                      aria-hidden="true"
                    />
                  </div>
                  <p className="mt-1 text-sm font-semibold leading-6">
                    Rincian layanan dan total dihitung sekali saat pesanan
                    disimpan.
                  </p>
                </div>

                <div className="mt-3 flex items-start gap-2 text-xs leading-5 text-muted-foreground">
                  <Info
                    className="mt-0.5 size-3.5 shrink-0 text-primary"
                    aria-hidden="true"
                  />
                  Pelanggan melihat alur yang sama di halaman lacak.
                </div>
              </div>

              <span className="absolute -top-4 right-0 hidden items-center gap-2 rounded-full border bg-card px-4 py-2 text-xs font-bold text-foreground shadow-soft sm:inline-flex">
                <Calculator
                  className="size-3.5 text-accent-ink"
                  aria-hidden="true"
                />
                Tagihan otomatis
              </span>
              <span className="absolute -bottom-5 left-0 hidden items-center gap-2 rounded-full border bg-card px-4 py-2 text-xs font-bold text-foreground shadow-soft sm:inline-flex">
                <Smartphone
                  className="size-3.5 text-primary"
                  aria-hidden="true"
                />
                Lacak tanpa akun
              </span>
            </div>
          </div>
        </section>

        <section aria-label="Ringkasan layanan" className="border-y bg-card">
          <div className="mx-auto grid w-full max-w-[1180px] grid-cols-2 gap-y-5 px-5 py-6 sm:px-8 md:grid-cols-4">
            {[
              { value: "6 tahap", label: "status tercatat rapi" },
              {
                value: `${activeServices.length} layanan`,
                label: "aktif saat ini",
              },
              {
                value: `${outlet.openTime.replace(":", ".")}–${outlet.closeTime.replace(":", ".")}`,
                label: "jam buka outlet",
              },
              { value: "Tanpa akun", label: "cukup kode + nomor HP" },
            ].map((stat, index) => (
              <div
                key={stat.label}
                className={
                  index % 2 === 0
                    ? "flex flex-col gap-1 py-1 md:border-l md:border-border md:pl-5 md:first:border-l-0 md:first:pl-0"
                    : "flex flex-col gap-1 border-l py-1 pl-5 md:border-l md:pl-5"
                }
              >
                <span className="font-serif text-2xl font-semibold tracking-tight text-primary">
                  {stat.value}
                </span>
                <span className="text-xs text-muted-foreground">
                  {stat.label}
                </span>
              </div>
            ))}
          </div>
        </section>

        <section className="py-20">
          <div className="mx-auto w-full max-w-[1180px] px-5 sm:px-8">
            <div className="mb-10 grid gap-4 lg:grid-cols-[1.1fr_0.9fr] lg:items-end">
              <div className="flex flex-col gap-3">
                <span className="inline-flex items-center gap-2 text-[11px] font-bold tracking-[0.08em] text-primary uppercase">
                  <span
                    className="size-2 rounded-full bg-accent"
                    aria-hidden="true"
                  />
                  Kenapa Ruang Cuci
                </span>
                <h2 className="font-serif text-3xl font-semibold tracking-tight sm:text-5xl">
                  Semua yang perlu kamu tahu soal cucian, ada di satu tempat.
                </h2>
              </div>
              <p className="text-base leading-7 text-muted-foreground">
                Kami membuat proses laundry jadi terlihat: dari berat dan
                layanan, sampai status terakhir dan total tagihan. Kamu tidak
                perlu menebak-nebak lagi.
              </p>
            </div>

            <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
              {features.map((feature) => {
                const Icon = feature.icon;
                return (
                  <article
                    key={feature.title}
                    className="flex flex-col gap-4 rounded-2xl border bg-card p-6 transition-transform hover:-translate-y-1 hover:border-primary"
                  >
                    <span className="grid size-12 place-items-center rounded-xl bg-primary-soft text-primary">
                      <Icon className="size-6" aria-hidden="true" />
                    </span>
                    <div className="flex flex-col gap-2">
                      <h3 className="text-xl font-bold text-foreground">
                        {feature.title}
                      </h3>
                      <p className="text-sm leading-6 text-muted-foreground">
                        {feature.body}
                      </p>
                    </div>
                    <span className="mt-auto w-fit rounded-full bg-secondary px-3 py-1 text-xs font-bold text-primary">
                      {feature.tag}
                    </span>
                  </article>
                );
              })}
            </div>
          </div>
        </section>

        <section id="layanan" className="scroll-mt-24 bg-secondary py-20">
          <div className="mx-auto w-full max-w-[1180px] px-5 sm:px-8">
            <div className="mb-10 grid gap-4 lg:grid-cols-[1.1fr_0.9fr] lg:items-end">
              <div className="flex flex-col gap-3">
                <span className="inline-flex items-center gap-2 text-[11px] font-bold tracking-[0.08em] text-primary uppercase">
                  <span
                    className="size-2 rounded-full bg-accent"
                    aria-hidden="true"
                  />
                  Layanan &amp; harga
                </span>
                <h2 className="font-serif text-3xl font-semibold tracking-tight sm:text-5xl">
                  Layanan yang pas untuk setiap cucian.
                </h2>
              </div>
              <p className="text-base leading-7 text-muted-foreground">
                Harga jelas sejak awal, estimasi selesai bisa dicek sendiri.
                Semua pembayaran dilakukan di outlet, tunai atau transfer.
              </p>
            </div>

            {services.length === 0 ? (
              <div className="rounded-2xl border border-dashed bg-card px-6 py-10 text-center">
                <p className="font-serif text-2xl font-semibold tracking-tight">
                  Layanan sedang diperbarui.
                </p>
                <p className="mt-2 text-sm text-muted-foreground">
                  Hubungi outlet di {outlet.phone} untuk layanan yang tersedia.
                </p>
              </div>
            ) : (
              <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-3">
                {services.map((service) => {
                  const dark = service.id === popularId;
                  return (
                    <article
                      key={service.id}
                      className={
                        dark
                          ? "flex flex-col gap-5 rounded-2xl border border-primary bg-primary p-6 text-primary-foreground"
                          : "flex flex-col gap-5 rounded-2xl border bg-card p-6"
                      }
                    >
                      <div className="flex items-start justify-between gap-3">
                        <span
                          className={
                            dark
                              ? "grid size-12 place-items-center rounded-xl bg-primary-foreground/12"
                              : "grid size-12 place-items-center rounded-xl bg-primary-soft text-primary"
                          }
                        >
                          <ServiceIcon name={service.name} className="size-6" />
                        </span>
                        {dark ? (
                          <span className="rounded-full bg-accent px-3 py-1 text-xs font-bold text-accent-foreground">
                            Paling sering dipilih
                          </span>
                        ) : (
                          <span className="rounded-full bg-secondary px-3 py-1 text-xs font-semibold text-muted-foreground">
                            ± {service.estimatedDays} hari
                          </span>
                        )}
                      </div>

                      <div className="flex flex-col gap-1">
                        <h3 className="text-xl font-bold">{service.name}</h3>
                        <p
                          className={
                            dark
                              ? "text-sm leading-6 text-primary-foreground/75"
                              : "text-sm leading-6 text-muted-foreground"
                          }
                        >
                          {service.unit === "pcs"
                            ? "Item besar dicuci terpisah dengan penanganan ekstra."
                            : "Pakaian harian kembali bersih, wangi, dan terlipat rapi."}
                        </p>
                      </div>

                      <div className="flex items-baseline gap-2">
                        <span className="font-serif text-4xl font-semibold tracking-tight">
                          {formatRupiah(service.price)}
                        </span>
                        <span
                          className={
                            dark
                              ? "text-sm text-primary-foreground/70"
                              : "text-sm text-muted-foreground"
                          }
                        >
                          / {service.unit}
                        </span>
                      </div>

                      <ul className="flex flex-col gap-2">
                        {(service.unit === "pcs"
                          ? [
                              "Dicuci terpisah",
                              "Pengeringan menyeluruh",
                              "Higienis dan wangi",
                            ]
                          : [
                              "Cuci, kering, dan setrika",
                              "Dilipat rapi",
                              "Cocok untuk cucian rutin",
                            ]
                        ).map((item) => (
                          <li
                            key={item}
                            className={
                              dark
                                ? "flex items-center gap-2 text-sm text-primary-foreground/80"
                                : "flex items-center gap-2 text-sm text-muted-foreground"
                            }
                          >
                            <Check
                              className={
                                dark
                                  ? "size-4 text-accent"
                                  : "size-4 text-success"
                              }
                              aria-hidden="true"
                            />
                            {item}
                          </li>
                        ))}
                      </ul>

                      <div
                        className={
                          dark
                            ? "mt-auto inline-flex items-center gap-2 border-t border-primary-foreground/15 pt-4 text-xs text-primary-foreground/75"
                            : "mt-auto inline-flex items-center gap-2 border-t pt-4 text-xs text-muted-foreground"
                        }
                      >
                        <Clock3 className="size-3.5" aria-hidden="true" />
                        Estimasi ± {service.estimatedDays} hari
                      </div>
                    </article>
                  );
                })}
              </div>
            )}

            <p className="mt-6 flex items-start gap-2 text-sm leading-6 text-muted-foreground">
              <Info
                className="mt-1 size-4 shrink-0 text-primary"
                aria-hidden="true"
              />
              Harga dapat berubah. Layanan express tergantung antrean. Hubungi
              outlet untuk layanan tambahan seperti selimut atau gorden.
            </p>
          </div>
        </section>

        <section id="cara-kerja" className="scroll-mt-24 py-20">
          <div className="mx-auto w-full max-w-[1180px] px-5 sm:px-8">
            <div className="mx-auto mb-10 flex max-w-[760px] flex-col items-center gap-3 text-center">
              <span className="inline-flex items-center gap-2 text-[11px] font-bold tracking-[0.08em] text-primary uppercase">
                <span
                  className="size-2 rounded-full bg-accent"
                  aria-hidden="true"
                />
                Cara kerja
              </span>
              <h2 className="font-serif text-3xl font-semibold tracking-tight sm:text-5xl">
                Tiga langkah, cucian terlacak.
              </h2>
              <p className="text-base leading-7 text-muted-foreground">
                Dari meja outlet sampai HP kamu, semuanya tercatat.
              </p>
            </div>

            <div className="grid gap-4 md:grid-cols-3">
              {steps.map((step, index) => (
                <article
                  key={step.title}
                  className="flex flex-col gap-4 rounded-2xl border bg-card p-6"
                >
                  <span className="grid size-12 place-items-center rounded-full bg-accent-soft font-serif text-xl font-semibold italic text-accent-ink">
                    0{index + 1}
                  </span>
                  <div className="flex flex-col gap-2">
                    <h3 className="text-xl font-bold">{step.title}</h3>
                    <p className="text-sm leading-6 text-muted-foreground">
                      {step.body}
                    </p>
                  </div>
                </article>
              ))}
            </div>

            <div className="mt-8 flex flex-wrap items-center justify-center gap-3 rounded-full border bg-card px-5 py-4">
              <Ticket className="size-4 text-primary" aria-hidden="true" />
              <span className="text-sm text-muted-foreground">
                Format kode pesanan
              </span>
              <span className="rounded-lg bg-secondary px-3 py-1 text-sm font-bold tracking-tight text-primary">
                LDY-YYMMDD-001
              </span>
              <Link
                href="/lacak"
                className="inline-flex items-center gap-1 text-sm font-bold text-primary hover:underline"
              >
                Coba halaman lacak
                <ArrowRight className="size-3.5" aria-hidden="true" />
              </Link>
            </div>
          </div>
        </section>

        <section className="relative overflow-hidden bg-primary py-20 text-primary-foreground">
          <span
            aria-hidden="true"
            className="absolute -top-20 -right-20 size-[420px] rounded-full border border-primary-foreground/15"
          />
          <span
            aria-hidden="true"
            className="absolute -bottom-24 -left-16 size-80 rounded-full bg-primary-foreground/5"
          />
          <div className="relative mx-auto grid w-full max-w-[1180px] items-center gap-10 px-5 sm:px-8 lg:grid-cols-[1fr_0.9fr] lg:gap-16">
            <div className="flex flex-col items-start gap-4">
              <span className="inline-flex items-center gap-2 text-[11px] font-bold tracking-[0.08em] text-primary-foreground/80 uppercase">
                <span
                  className="size-2 rounded-full bg-accent"
                  aria-hidden="true"
                />
                Lacak pesanan
              </span>
              <h2 className="font-serif text-3xl font-semibold tracking-tight sm:text-5xl">
                Cek cucianmu tanpa perlu menelepon.
              </h2>
              <p className="max-w-[520px] text-base leading-7 text-primary-foreground/75">
                Masukkan kode pesanan dan nomor HP. Status terkini, estimasi
                selesai, rincian cucian, dan total tagihan langsung muncul.
              </p>
              <Link
                href="/lacak"
                className="inline-flex items-center gap-2 rounded-full bg-card px-6 py-3.5 text-base font-bold text-primary transition-colors hover:bg-primary-soft"
              >
                <Search className="size-4.5" aria-hidden="true" />
                Buka halaman lacak
              </Link>
            </div>

            <div className="rounded-[28px] border border-primary-foreground/15 bg-primary-foreground/8 p-5">
              <span className="text-xs font-bold tracking-[0.08em] text-primary-foreground/70 uppercase">
                Yang pelanggan lihat
              </span>
              <div className="mt-4 flex flex-col gap-3">
                {[
                  {
                    title: "Status terkini",
                    body: "Sampai tahap mana cucian dikerjakan.",
                  },
                  {
                    title: "Estimasi selesai",
                    body: "Tanggal dan jam yang tercatat di pesanan.",
                  },
                  {
                    title: "Rincian & tagihan",
                    body: "Layanan, berat, total, dan status lunas.",
                  },
                  {
                    title: "Info pengambilan",
                    body: `Alamat dan jam buka ${outlet.name}.`,
                  },
                ].map((item) => (
                  <div key={item.title} className="flex items-start gap-3">
                    <span className="mt-0.5 grid size-5 shrink-0 place-items-center rounded-full bg-accent text-accent-foreground">
                      <Check className="size-3" aria-hidden="true" />
                    </span>
                    <span className="flex flex-col">
                      <span className="text-sm font-bold">{item.title}</span>
                      <span className="text-xs leading-5 text-primary-foreground/75">
                        {item.body}
                      </span>
                    </span>
                  </div>
                ))}
              </div>
              <p className="mt-4 border-t border-primary-foreground/15 pt-4 text-xs leading-6 text-primary-foreground/70">
                Halaman pelanggan tidak memerlukan akun. Data hanya terbuka
                dengan kombinasi kode pesanan dan nomor HP yang cocok.
              </p>
            </div>
          </div>
        </section>

        <section id="faq" className="scroll-mt-24 bg-card py-20">
          <div className="mx-auto grid w-full max-w-[1180px] gap-8 px-5 sm:px-8 lg:grid-cols-[0.82fr_1.18fr] lg:gap-16">
            <div className="flex flex-col gap-3">
              <span className="inline-flex items-center gap-2 text-[11px] font-bold tracking-[0.08em] text-primary uppercase">
                <span
                  className="size-2 rounded-full bg-accent"
                  aria-hidden="true"
                />
                Pertanyaan umum
              </span>
              <h2 className="font-serif text-3xl font-semibold tracking-tight sm:text-5xl">
                Masih ada yang mau ditanyakan?
              </h2>
              <p className="text-base leading-7 text-muted-foreground">
                Kalau jawabannya belum ada di sini, hubungi outlet langsung.
                Staff akan membantu.
              </p>
              <a
                href={`tel:${outlet.phone.replace(/\D/g, "")}`}
                className="mt-2 inline-flex w-fit items-center gap-2 rounded-full border px-5 py-3 text-sm font-bold text-foreground transition-colors hover:border-primary hover:text-primary"
              >
                <MapPin className="size-4" aria-hidden="true" />
                {outlet.phone}
              </a>
            </div>

            <div className="flex flex-col gap-2">
              {faqs.map((faq) => (
                <details
                  key={faq.q}
                  className="group rounded-xl border bg-background px-4 open:border-primary"
                >
                  <summary className="flex cursor-pointer list-none items-center justify-between gap-4 py-4 text-sm font-bold text-foreground [&::-webkit-details-marker]:hidden">
                    {faq.q}
                    <Plus
                      className="size-4 shrink-0 text-primary transition-transform group-open:rotate-45"
                      aria-hidden="true"
                    />
                  </summary>
                  <p className="pb-4 text-sm leading-7 text-muted-foreground">
                    {faq.a}
                  </p>
                </details>
              ))}
            </div>
          </div>
        </section>

        <section className="section-glow py-20">
          <div className="mx-auto w-full max-w-[1180px] px-5 sm:px-8">
            <div className="flex flex-col items-start justify-between gap-6 rounded-[28px] bg-primary p-8 text-primary-foreground sm:p-14 lg:flex-row lg:items-center">
              <div className="flex flex-col gap-3">
                <h2 className="font-serif text-3xl font-semibold tracking-tight sm:text-4xl">
                  Cucian bersih, status jelas.
                </h2>
                <p className="max-w-[560px] text-sm leading-7 text-primary-foreground/75">
                  Serahkan cucianmu di {outlet.name}. Staff akan menimbang,
                  mencatat, dan memberi kode pesanan yang bisa kamu lacak
                  sendiri.
                </p>
              </div>
              <div className="flex flex-wrap gap-2">
                <Link
                  href="/lacak"
                  className="inline-flex items-center gap-2 rounded-full bg-card px-5 py-3 text-sm font-bold text-primary transition-colors hover:bg-primary-soft"
                >
                  Lacak pesanan
                  <ArrowRight className="size-4" aria-hidden="true" />
                </Link>
                <Link
                  href="/login"
                  className="inline-flex items-center gap-2 rounded-full border border-primary-foreground/30 px-5 py-3 text-sm font-bold text-primary-foreground transition-colors hover:bg-primary-foreground/10"
                >
                  Masuk staff
                  <ArrowUpRight className="size-4" aria-hidden="true" />
                </Link>
              </div>
            </div>
          </div>
        </section>
      </main>

      <footer className="bg-primary text-primary-foreground">
        <div className="mx-auto grid w-full max-w-[1180px] gap-8 px-5 py-12 sm:px-8 md:grid-cols-2 xl:grid-cols-[1.5fr_1fr_1fr_1.2fr]">
          <div className="flex flex-col gap-4">
            <span className="inline-flex items-center gap-3">
              <span className="grid size-10 place-items-center rounded-xl bg-primary-foreground/12">
                <WashingMachine className="size-5" aria-hidden="true" />
              </span>
              <span className="font-serif text-2xl font-semibold tracking-tight">
                {outlet.name}
              </span>
            </span>
            <p className="max-w-[300px] text-sm leading-7 text-primary-foreground/70">
              Laundry kiloan rumahan dengan pencatatan status yang rapi. Cucian
              bersih, tagihan jelas, lacak tanpa akun.
            </p>
          </div>

          <div className="flex flex-col gap-3">
            <span className="text-xs font-bold tracking-[0.08em] text-primary-foreground/70 uppercase">
              Layanan
            </span>
            {services.map((service) => (
              <Link
                key={service.id}
                href="#layanan"
                className="text-sm text-primary-foreground/75 hover:text-primary-foreground"
              >
                {service.name}
              </Link>
            ))}
          </div>

          <div className="flex flex-col gap-3">
            <span className="text-xs font-bold tracking-[0.08em] text-primary-foreground/70 uppercase">
              Halaman
            </span>
            <Link
              href="/"
              className="text-sm text-primary-foreground/75 hover:text-primary-foreground"
            >
              Beranda
            </Link>
            <Link
              href="/lacak"
              className="text-sm text-primary-foreground/75 hover:text-primary-foreground"
            >
              Lacak cucian
            </Link>
            <Link
              href="/login"
              className="text-sm text-primary-foreground/75 hover:text-primary-foreground"
            >
              Masuk dashboard
            </Link>
          </div>

          <div className="flex flex-col gap-3">
            <span className="text-xs font-bold tracking-[0.08em] text-primary-foreground/70 uppercase">
              Kunjungi
            </span>
            <span className="flex items-start gap-2 text-sm leading-6 text-primary-foreground/75">
              <MapPin className="mt-1 size-4 shrink-0" aria-hidden="true" />
              {outlet.address}
            </span>
            <span className="flex items-center gap-2 text-sm text-primary-foreground/75">
              <Clock3 className="size-4" aria-hidden="true" />
              {outlet.openTime.replace(":", ".")}–
              {outlet.closeTime.replace(":", ".")} setiap hari
            </span>
            <span className="text-sm text-primary-foreground/75">
              {outlet.phone}
            </span>
          </div>
        </div>
        <div className="border-t border-primary-foreground/15">
          <div className="mx-auto flex w-full max-w-[1180px] flex-wrap items-center justify-between gap-3 px-5 py-5 text-xs text-primary-foreground/70 sm:px-8">
            <span>© 2026 {outlet.name}. Semua hak dilindungi.</span>
            <span>Laundry kiloan · dibuat dengan rapi</span>
          </div>
        </div>
      </footer>
    </div>
  );
}
