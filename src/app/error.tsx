"use client";

import Link from "next/link";
import { RefreshCw } from "lucide-react";

export default function ErrorPage({
  reset,
}: {
  error: Error & { digest?: string };
  reset: () => void;
}) {
  return (
    <main
      id="main-content"
      className="mx-auto grid min-h-svh max-w-lg place-content-center px-6 py-24 text-center"
    >
      <span className="mx-auto mb-4 inline-flex items-center gap-2 rounded-full bg-accent-soft px-3 py-1.5 text-xs font-bold text-accent-ink">
        Ada yang tidak beres
      </span>
      <h1 className="font-serif text-3xl font-semibold tracking-tight">
        Halaman ini gagal dimuat.
      </h1>
      <p className="my-4 text-sm leading-7 text-muted-foreground">
        Coba muat ulang halaman. Kalau masih gagal, periksa koneksi database
        atau log server.
      </p>
      <div className="flex flex-wrap justify-center gap-2">
        <button
          type="button"
          onClick={reset}
          className="inline-flex items-center gap-2 rounded-full bg-primary px-5 py-3 text-sm font-bold text-primary-foreground hover:bg-primary-hover"
        >
          <RefreshCw className="size-4" aria-hidden="true" />
          Coba lagi
        </button>
        <Link
          href="/"
          className="inline-flex items-center rounded-full border bg-card px-5 py-3 text-sm font-bold hover:border-primary hover:text-primary"
        >
          Ke beranda
        </Link>
      </div>
    </main>
  );
}
