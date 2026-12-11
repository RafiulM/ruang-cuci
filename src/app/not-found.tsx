import Link from "next/link";
import { Search, WashingMachine } from "lucide-react";

export default function NotFound() {
  return (
    <main
      id="main-content"
      className="mx-auto grid min-h-svh max-w-lg place-content-center px-6 py-24 text-center"
    >
      <span className="mx-auto grid size-12 place-items-center rounded-2xl bg-primary text-primary-foreground">
        <WashingMachine className="size-6" aria-hidden="true" />
      </span>
      <p className="mt-5 text-xs font-bold tracking-[0.08em] text-primary uppercase">
        404
      </p>
      <h1 className="mt-2 font-serif text-3xl font-semibold tracking-tight">
        Halaman tidak ditemukan.
      </h1>
      <p className="my-4 text-sm leading-7 text-muted-foreground">
        Link mungkin salah atau halaman sudah dipindahkan. Kembali ke dashboard
        atau lacak pesanan.
      </p>
      <div className="flex flex-wrap justify-center gap-2">
        <Link
          href="/dashboard"
          className="inline-flex items-center rounded-full bg-primary px-5 py-3 text-sm font-bold text-primary-foreground hover:bg-primary-hover"
        >
          Ke dashboard
        </Link>
        <Link
          href="/lacak"
          className="inline-flex items-center gap-2 rounded-full border bg-card px-5 py-3 text-sm font-bold hover:border-primary hover:text-primary"
        >
          <Search className="size-4" aria-hidden="true" />
          Lacak pesanan
        </Link>
      </div>
    </main>
  );
}
