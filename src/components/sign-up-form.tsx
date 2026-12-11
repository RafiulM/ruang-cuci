"use client";

import { useId, useState, type FormEvent } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { ArrowRight, LoaderCircle, ShieldCheck } from "lucide-react";
import { authClient } from "@/lib/auth-client";
import { Brand } from "@/components/brand";
import { ThemeToggle } from "@/components/theme-toggle";

export function SignUpForm() {
  const router = useRouter();
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [confirm, setConfirm] = useState("");
  const [pending, setPending] = useState(false);
  const [error, setError] = useState("");
  const nameId = useId();
  const emailId = useId();
  const passwordId = useId();
  const confirmId = useId();

  async function onSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (pending) return;
    if (!name.trim() || !email.trim()) {
      setError("Nama dan email wajib diisi.");
      return;
    }
    if (password.length < 8) {
      setError("Kata sandi minimal 8 karakter.");
      return;
    }
    if (password !== confirm) {
      setError("Konfirmasi kata sandi belum sama.");
      return;
    }
    setPending(true);
    setError("");
    try {
      const result = await authClient.signUp.email({
        name: name.trim(),
        email: email.trim(),
        password,
      });
      if (result.error) {
        setError(
          result.error.message ||
            "Akun staff tidak bisa dibuat. Kalau akun sudah ada, silakan masuk.",
        );
        return;
      }
      router.replace("/dashboard");
      router.refresh();
    } catch {
      setError("Tidak bisa menghubungi server. Coba lagi.");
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
              href="/login"
              className="hidden items-center gap-2 rounded-full px-3 py-2 text-sm font-semibold text-muted-foreground transition-colors hover:bg-primary-soft hover:text-primary sm:inline-flex"
            >
              Sudah punya akun? Masuk
            </Link>
            <ThemeToggle className="size-9" />
          </div>
        </div>
      </header>

      <main
        id="main-content"
        className="mx-auto w-full max-w-[560px] px-5 py-10 pb-16 sm:px-8"
      >
        <div className="flex flex-col gap-5 rounded-[28px] border bg-card p-6 shadow-card sm:p-8">
          <div className="flex flex-col gap-2">
            <span className="inline-flex items-center gap-2 text-[11px] font-bold tracking-[0.08em] text-primary uppercase">
              <span
                className="size-2 rounded-full bg-accent"
                aria-hidden="true"
              />
              Akun staff pertama
            </span>
            <h1 className="font-serif text-3xl font-semibold tracking-tight">
              Siapkan akses outlet.
            </h1>
            <p className="text-sm leading-7 text-muted-foreground">
              Akun ini dipakai untuk masuk ke dashboard. Setelah dibuat, halaman
              pendaftaran otomatis ditutup.
            </p>
          </div>

          {error ? (
            <p
              role="alert"
              className="rounded-xl bg-accent-soft px-3 py-2.5 text-sm leading-6 text-accent-ink"
            >
              {error}
            </p>
          ) : null}

          <form onSubmit={onSubmit} className="flex flex-col gap-4" noValidate>
            <div className="flex flex-col gap-2">
              <label htmlFor={nameId} className="text-sm font-semibold">
                Nama staff
              </label>
              <input
                id={nameId}
                value={name}
                onChange={(event) => setName(event.target.value)}
                autoComplete="name"
                placeholder="Rani Nurmalasari"
                className="h-11 w-full rounded-xl border bg-background px-4 text-sm outline-none transition focus:border-primary focus:bg-card focus:ring-3 focus:ring-primary/15"
              />
            </div>
            <div className="flex flex-col gap-2">
              <label htmlFor={emailId} className="text-sm font-semibold">
                Email
              </label>
              <input
                id={emailId}
                type="email"
                value={email}
                onChange={(event) => setEmail(event.target.value)}
                autoComplete="email"
                placeholder="nama@ruangcuci.id"
                className="h-11 w-full rounded-xl border bg-background px-4 text-sm outline-none transition focus:border-primary focus:bg-card focus:ring-3 focus:ring-primary/15"
              />
            </div>
            <div className="grid gap-4 sm:grid-cols-2">
              <div className="flex flex-col gap-2">
                <label htmlFor={passwordId} className="text-sm font-semibold">
                  Kata sandi
                </label>
                <input
                  id={passwordId}
                  type="password"
                  value={password}
                  onChange={(event) => setPassword(event.target.value)}
                  autoComplete="new-password"
                  placeholder="Minimal 8 karakter"
                  className="h-11 w-full rounded-xl border bg-background px-4 text-sm outline-none transition focus:border-primary focus:bg-card focus:ring-3 focus:ring-primary/15"
                />
              </div>
              <div className="flex flex-col gap-2">
                <label htmlFor={confirmId} className="text-sm font-semibold">
                  Ulangi sandi
                </label>
                <input
                  id={confirmId}
                  type="password"
                  value={confirm}
                  onChange={(event) => setConfirm(event.target.value)}
                  autoComplete="new-password"
                  placeholder="Ulangi kata sandi"
                  className="h-11 w-full rounded-xl border bg-background px-4 text-sm outline-none transition focus:border-primary focus:bg-card focus:ring-3 focus:ring-primary/15"
                />
              </div>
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
              {pending ? "Membuat akun…" : "Buat akun & masuk"}
              {!pending ? (
                <ArrowRight className="size-4" aria-hidden="true" />
              ) : null}
            </button>
          </form>

          <p className="flex items-start gap-2 text-xs leading-6 text-muted-foreground">
            <ShieldCheck
              className="mt-1 size-4 shrink-0 text-primary"
              aria-hidden="true"
            />
            Satu outlet memakai satu akun staff. Jangan bagikan kata sandi ke
            pelanggan.
          </p>
        </div>
      </main>
    </div>
  );
}
