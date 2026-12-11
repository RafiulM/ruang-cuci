"use client";

import { useState } from "react";
import Link from "next/link";
import { Menu, Search, X } from "lucide-react";
import { Brand } from "@/components/brand";
import { ThemeToggle } from "@/components/theme-toggle";

const LINKS = [
  { href: "/#layanan", label: "Layanan" },
  { href: "/#cara-kerja", label: "Cara kerja" },
  { href: "/lacak", label: "Lacak cucian" },
  { href: "/#faq", label: "FAQ" },
];

export function PublicHeader({ active }: { active?: "lacak" }) {
  const [open, setOpen] = useState(false);

  return (
    <header className="sticky top-0 z-40 border-b bg-background/90 backdrop-blur">
      <div className="mx-auto flex w-full max-w-[1180px] items-center gap-3 px-5 py-3 sm:px-8">
        <div className="mr-auto">
          <Brand />
        </div>

        <nav
          className="hidden items-center gap-1 lg:flex"
          aria-label="Navigasi publik"
        >
          {LINKS.map((link) => (
            <Link
              key={link.href}
              href={link.href}
              aria-current={
                active === "lacak" && link.href === "/lacak"
                  ? "page"
                  : undefined
              }
              className="rounded-full px-3 py-2 text-sm font-semibold text-muted-foreground transition-colors hover:bg-primary-soft hover:text-primary aria-[current=page]:bg-primary-soft aria-[current=page]:text-primary"
            >
              {link.label}
            </Link>
          ))}
        </nav>

        <Link
          href="/login"
          className="hidden rounded-full px-3 py-2 text-sm font-semibold text-muted-foreground transition-colors hover:bg-primary-soft hover:text-primary lg:inline-flex"
        >
          Masuk
        </Link>
        <Link
          href="/lacak"
          className="hidden items-center gap-2 rounded-full bg-primary px-5 py-2.5 text-sm font-bold text-primary-foreground transition-colors hover:bg-primary-hover sm:inline-flex"
        >
          <Search className="size-4" aria-hidden="true" />
          Lacak pesanan
        </Link>

        <ThemeToggle className="size-9" />

        <button
          type="button"
          onClick={() => setOpen((value) => !value)}
          aria-label={open ? "Tutup menu" : "Buka menu"}
          aria-expanded={open}
          aria-controls="public-mobile-menu"
          className="grid size-10 place-items-center rounded-full border bg-card text-foreground lg:hidden"
        >
          {open ? (
            <X className="size-5" aria-hidden="true" />
          ) : (
            <Menu className="size-5" aria-hidden="true" />
          )}
        </button>
      </div>

      {open ? (
        <div
          id="public-mobile-menu"
          className="border-t bg-card px-5 py-4 lg:hidden"
        >
          <nav
            className="flex flex-col gap-1"
            aria-label="Navigasi publik mobile"
          >
            {LINKS.map((link) => (
              <Link
                key={link.href}
                href={link.href}
                onClick={() => setOpen(false)}
                className="rounded-lg px-2 py-2.5 text-base font-semibold text-foreground"
              >
                {link.label}
              </Link>
            ))}
            <Link
              href="/login"
              onClick={() => setOpen(false)}
              className="rounded-lg px-2 py-2.5 text-base font-semibold text-foreground"
            >
              Masuk staff
            </Link>
            <Link
              href="/lacak"
              onClick={() => setOpen(false)}
              className="mt-2 inline-flex items-center justify-center gap-2 rounded-full bg-primary px-5 py-3 text-sm font-bold text-primary-foreground"
            >
              <Search className="size-4" aria-hidden="true" />
              Lacak pesanan
            </Link>
          </nav>
        </div>
      ) : null}
    </header>
  );
}
