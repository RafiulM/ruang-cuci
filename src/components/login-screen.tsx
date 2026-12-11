"use client";

import { useId, useState, type FormEvent } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  ArrowRight,
  Check,
  Eye,
  EyeOff,
  LoaderCircle,
  LockKeyhole,
  Search,
  ShieldCheck,
} from "lucide-react";
import { authClient } from "@/lib/auth-client";
import { Brand } from "@/components/brand";
import { ThemeToggle } from "@/components/theme-toggle";

export function LoginScreen({
  outletName,
  outletAddress,
  hasStaff,
}: {
  outletName: string;
  outletAddress: string;
  hasStaff: boolean;
}) {
  const router = useRouter();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [remember, setRemember] = useState(true);
  const [pending, setPending] = useState(false);
  const [error, setError] = useState("");
  const emailId = useId();
  const passwordId = useId();

  async function onSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (pending) return;
    if (!email.trim() || !password.trim()) {
      setError("Isi email dan kata sandi dulu ya.");
      return;
    }
    setPending(true);
    setError("");
    try {
      const result = await authClient.signIn.email({
        email: email.trim(),
        password,
        rememberMe: remember,
      });
      if (result.error) {
        setError("Email atau kata sandi tidak cocok. Periksa lagi ya.");
        return;
      }
      router.replace("/dashboard");
      router.refresh();
    } catch {
      setError(
        "Tidak bisa menghubungi server. Periksa koneksi lalu coba lagi.",
      );
    } finally {
      setPending(false);
    }
  }

  return (
    <div className="min-h-svh bg-background">
      <header className="border-b bg-background/90 backdrop-blur">
        <div className="mx-auto flex w-full max-w-[1180px] items-center justify-between gap-4 px-5 py-3 sm:px-8">
          <Brand />
          <div className="flex items-center gap-2">
            <Link
              href="/lacak"
              className="hidden items-center gap-2 rounded-full px-3 py-2 text-sm font-semibold text-muted-foreground transition-colors hover:bg-primary-soft hover:text-primary sm:inline-flex"
            >
              <Search className="size-4" aria-hidden="true" />
              Lacak pesanan
            </Link>
            <ThemeToggle className="size-9" />
          </div>
        </div>
      </header>

      <main
        id="main-content"
        className="mx-auto w-full max-w-[1040px] px-5 py-8 pb-16 sm:px-8 sm:py-12"
      >
        <div className="mx-auto grid max-w-[1040px] gap-8 lg:grid-cols-[1.04fr_0.96fr] lg:gap-10">
          <section className="relative hidden flex-col justify-between gap-10 overflow-hidden rounded-[28px] bg-primary p-10 text-primary-foreground lg:flex">
            <span
              aria-hidden="true"
              className="pointer-events-none absolute -top-28 -right-24 size-80 rounded-full border border-primary-foreground/15"
            />
            <span
              aria-hidden="true"
              className="pointer-events-none absolute -bottom-40 -left-32 size-96 rounded-full bg-primary-foreground/5"
            />
            <div className="relative flex flex-col gap-4">
              <span className="inline-flex items-center gap-2 text-[11px] font-bold tracking-[0.08em] text-primary-foreground/80 uppercase">
                <span
                  className="size-2 rounded-full bg-accent"
                  aria-hidden="true"
                />
                Area staff
              </span>
              <h2 className="font-serif text-4xl font-semibold leading-[1.08] tracking-tight">
                Cucian tertata,
                <br />
                kerja lebih tenang.
              </h2>
              <p className="max-w-md text-base leading-7 text-primary-foreground/75">
                Satu tempat untuk mencatat cucian masuk, memperbarui status, dan
                menerbitkan invoice — tanpa buku catatan yang gampang hilang.
              </p>
            </div>

            <div className="relative flex flex-col gap-3 rounded-2xl border border-primary-foreground/15 bg-primary-foreground/8 p-5">
              <span className="text-[11px] font-bold tracking-[0.08em] text-primary-foreground/70 uppercase">
                Yang bisa dilakukan staff
              </span>
              <div className="flex flex-col gap-2.5">
                {[
                  "Catat pesanan baru dalam satu alur",
                  "Status dan riwayat tercatat otomatis",
                  "Invoice siap dicetak kapan saja",
                ].map((item) => (
                  <span
                    key={item}
                    className="flex items-start gap-2.5 text-sm leading-6 text-primary-foreground/85"
                  >
                    <span className="mt-0.5 grid size-5 shrink-0 place-items-center rounded-full bg-accent text-accent-foreground">
                      <Check className="size-3" aria-hidden="true" />
                    </span>
                    {item}
                  </span>
                ))}
              </div>
            </div>

            <div className="relative grid grid-cols-3 gap-2">
              {[
                { value: "6", label: "tahap status" },
                { value: "1", label: "kode lacak" },
                { value: "Tanpa akun", label: "untuk pelanggan" },
              ].map((item) => (
                <span
                  key={item.label}
                  className="flex flex-col gap-1 rounded-xl border border-primary-foreground/12 bg-primary-foreground/7 px-3 py-3"
                >
                  <strong className="font-serif text-lg font-semibold">
                    {item.value}
                  </strong>
                  <span className="text-[11px] leading-4 text-primary-foreground/70">
                    {item.label}
                  </span>
                </span>
              ))}
            </div>
          </section>

          <section className="flex flex-col gap-5 rounded-[28px] border bg-card p-6 shadow-card sm:p-8">
            <div className="flex flex-col gap-2">
              <span className="inline-flex items-center gap-2 text-[11px] font-bold tracking-[0.08em] text-primary uppercase">
                <span
                  className="size-2 rounded-full bg-accent"
                  aria-hidden="true"
                />
                Masuk dashboard
              </span>
              <h1 className="font-serif text-3xl font-semibold tracking-tight sm:text-4xl">
                Selamat datang kembali.
              </h1>
              <p className="text-sm leading-7 text-muted-foreground">
                Masuk untuk melihat cucian yang masuk hari ini dan mengelola
                pesanan {outletName}.
              </p>
            </div>

            {error ? (
              <p
                role="alert"
                className="flex items-start gap-2 rounded-xl bg-accent-soft px-3 py-2.5 text-sm leading-6 text-accent-ink"
              >
                <span aria-hidden="true">!</span>
                {error}
              </p>
            ) : null}

            <form
              onSubmit={onSubmit}
              className="flex flex-col gap-4"
              noValidate
            >
              <div className="flex flex-col gap-2">
                <label htmlFor={emailId} className="text-sm font-semibold">
                  Email
                </label>
                <input
                  id={emailId}
                  type="email"
                  autoComplete="email"
                  value={email}
                  onChange={(event) => {
                    setEmail(event.target.value);
                    setError("");
                  }}
                  placeholder="nama@ruangcuci.id"
                  className="h-11 w-full rounded-xl border bg-background px-4 text-sm outline-none transition focus:border-primary focus:bg-card focus:ring-3 focus:ring-primary/15"
                />
              </div>

              <div className="flex flex-col gap-2">
                <label htmlFor={passwordId} className="text-sm font-semibold">
                  Kata sandi
                </label>
                <div className="relative">
                  <input
                    id={passwordId}
                    type={showPassword ? "text" : "password"}
                    autoComplete="current-password"
                    value={password}
                    onChange={(event) => {
                      setPassword(event.target.value);
                      setError("");
                    }}
                    placeholder="Masukkan kata sandi"
                    className="h-11 w-full rounded-xl border bg-background px-4 pr-12 text-sm outline-none transition focus:border-primary focus:bg-card focus:ring-3 focus:ring-primary/15"
                  />
                  <button
                    type="button"
                    onClick={() => setShowPassword((value) => !value)}
                    aria-label={
                      showPassword
                        ? "Sembunyikan kata sandi"
                        : "Tampilkan kata sandi"
                    }
                    className="absolute top-1/2 right-2 grid size-8 -translate-y-1/2 place-items-center rounded-full text-muted-foreground hover:bg-secondary hover:text-foreground"
                  >
                    {showPassword ? (
                      <EyeOff className="size-4" aria-hidden="true" />
                    ) : (
                      <Eye className="size-4" aria-hidden="true" />
                    )}
                  </button>
                </div>
              </div>

              <div className="flex flex-wrap items-center justify-between gap-3">
                <label className="inline-flex items-center gap-2 text-sm text-muted-foreground">
                  <input
                    type="checkbox"
                    checked={remember}
                    onChange={(event) => setRemember(event.target.checked)}
                    className="size-4 accent-primary"
                  />
                  Ingat perangkat ini
                </label>
                {hasStaff ? (
                  <span className="text-xs text-muted-foreground">
                    Lupa sandi? Hubungi pemilik outlet.
                  </span>
                ) : (
                  <Link
                    href="/sign-up"
                    className="text-sm font-semibold text-primary hover:underline"
                  >
                    Buat akun staff
                  </Link>
                )}
              </div>

              <button
                type="submit"
                disabled={pending}
                className="mt-1 inline-flex h-12 w-full items-center justify-center gap-2 rounded-full bg-primary px-6 text-base font-bold text-primary-foreground transition-colors hover:bg-primary-hover disabled:opacity-60"
              >
                {pending ? (
                  <LoaderCircle
                    className="size-4 animate-spin motion-reduce:animate-none"
                    aria-hidden="true"
                  />
                ) : null}
                {pending ? "Memproses…" : "Masuk ke dashboard"}
                {!pending ? (
                  <ArrowRight className="size-4" aria-hidden="true" />
                ) : null}
              </button>
            </form>

            <div className="flex items-center gap-3 text-xs text-muted-foreground">
              <span className="h-px flex-1 bg-border" />
              atau
              <span className="h-px flex-1 bg-border" />
            </div>

            <Link
              href="/lacak"
              className="inline-flex h-11 w-full items-center justify-center gap-2 rounded-full border bg-card px-5 text-sm font-bold text-foreground transition-colors hover:border-primary hover:text-primary"
            >
              <Search className="size-4" aria-hidden="true" />
              Buka halaman lacak pelanggan
            </Link>

            {!hasStaff ? (
              <div className="rounded-xl border border-dashed bg-secondary p-3 text-xs leading-6 text-muted-foreground">
                <strong className="text-foreground">
                  Belum ada akun staff.
                </strong>{" "}
                Buat akun pertama untuk mulai mencatat cucian. Setelah itu
                pendaftaran ditutup.
              </div>
            ) : null}

            <p className="flex items-start gap-2 text-xs leading-6 text-muted-foreground">
              <ShieldCheck
                className="mt-1 size-4 shrink-0 text-primary"
                aria-hidden="true"
              />
              Halaman ini hanya untuk staff outlet. Data pelanggan tidak dapat
              diakses tanpa login.
            </p>

            <p className="flex items-center gap-2 border-t pt-4 text-xs text-muted-foreground">
              <LockKeyhole className="size-3.5" aria-hidden="true" />
              {outletAddress}
            </p>
          </section>
        </div>
      </main>

      <footer className="border-t bg-card">
        <div className="mx-auto flex w-full max-w-[1180px] flex-wrap items-center justify-between gap-3 px-5 py-4 text-xs text-muted-foreground sm:px-8">
          <span>© 2026 {outletName}</span>
          <span className="inline-flex items-center gap-2">
            <span
              className="size-2 rounded-full bg-success"
              aria-hidden="true"
            />
            Sistem berjalan normal
          </span>
        </div>
      </footer>
    </div>
  );
}
