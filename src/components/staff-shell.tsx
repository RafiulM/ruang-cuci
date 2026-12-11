"use client";

import { useState } from "react";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import {
  ArrowUpRight,
  ChartNoAxesColumnIncreasing,
  LayoutDashboard,
  LogOut,
  Menu,
  Plus,
  ReceiptText,
  Settings,
  Tags,
  Users,
  WashingMachine,
  X,
} from "lucide-react";
import { cn } from "cn";
import { authClient } from "@/lib/auth-client";
import { ThemeToggle } from "@/components/theme-toggle";
import { initials } from "@/lib/format";

type Counts = {
  activeOrders: number;
  readyOrders: number;
  customers: number;
  services: number;
};

type Outlet = {
  name: string;
  address: string;
  openTime: string;
  closeTime: string;
};

const NAV = [
  {
    href: "/dashboard",
    label: "Dashboard",
    icon: LayoutDashboard,
    badge: "active",
  },
  { href: "/pesanan", label: "Pesanan", icon: ReceiptText, badge: "active" },
  { href: "/pelanggan", label: "Pelanggan", icon: Users, badge: "customers" },
  { href: "/layanan", label: "Layanan & Tarif", icon: Tags, badge: "services" },
  {
    href: "/laporan",
    label: "Riwayat & Laporan",
    icon: ChartNoAxesColumnIncreasing,
    badge: null,
  },
  {
    href: "/pengaturan",
    label: "Pengaturan Outlet",
    icon: Settings,
    badge: null,
  },
] as const;

function isActive(pathname: string, href: string) {
  if (href === "/dashboard") return pathname === "/dashboard";
  return pathname === href || pathname.startsWith(`${href}/`);
}

export function StaffShell({
  user,
  outlet,
  counts,
  children,
}: {
  user: { name: string; email: string };
  outlet: Outlet;
  counts: Counts;
  children: React.ReactNode;
}) {
  const pathname = usePathname();
  const router = useRouter();
  const [open, setOpen] = useState(false);
  const [signingOut, setSigningOut] = useState(false);

  async function signOut() {
    setSigningOut(true);
    await authClient.signOut();
    router.replace("/login");
    router.refresh();
  }

  const badgeValue = (key?: "active" | "customers" | "services" | null) => {
    if (key === "active") return counts.activeOrders;
    if (key === "customers") return counts.customers;
    if (key === "services") return counts.services;
    return null;
  };

  const nav = (
    <nav className="flex flex-col gap-1" aria-label="Navigasi staff">
      {NAV.map((item) => {
        const Icon = item.icon;
        const active = isActive(pathname, item.href);
        const badge = badgeValue(item.badge);
        return (
          <Link
            key={item.href}
            href={item.href}
            onClick={() => setOpen(false)}
            aria-current={active ? "page" : undefined}
            className={cn(
              "relative flex items-center gap-3 rounded-xl border border-transparent px-3 py-2.5 text-sm font-semibold text-muted-foreground transition-colors",
              "hover:bg-secondary hover:text-foreground",
              active &&
                "border-primary/20 bg-primary-soft text-primary before:absolute before:top-1/2 before:-left-1 before:h-5 before:w-[3px] before:-translate-y-1/2 before:rounded-full before:bg-accent",
            )}
          >
            <Icon className="size-[18px] shrink-0" aria-hidden="true" />
            <span>{item.label}</span>
            {badge ? (
              <span
                className={cn(
                  "ml-auto min-w-6 rounded-full bg-secondary px-1.5 text-center text-xs font-bold leading-6 text-muted-foreground",
                  active && "bg-primary text-primary-foreground",
                )}
              >
                {badge}
              </span>
            ) : null}
          </Link>
        );
      })}
    </nav>
  );

  return (
    <div className="min-h-screen bg-background">
      <aside className="fixed inset-y-0 left-0 z-30 hidden w-[272px] flex-col justify-between gap-8 overflow-y-auto border-r bg-card px-4 py-6 lg:flex">
        <div>
          <Link
            href="/"
            className="inline-flex items-center gap-3 rounded-xl px-1 py-1 text-foreground"
            aria-label="Ruang Cuci — beranda publik"
          >
            <span className="grid size-10 shrink-0 place-items-center rounded-xl bg-primary text-primary-foreground">
              <WashingMachine className="size-5" aria-hidden="true" />
            </span>
            <span>
              <span className="block font-serif text-2xl font-semibold tracking-tight">
                Ruang Cuci
              </span>
              <span className="block text-[11px] font-semibold tracking-[0.08em] text-muted-foreground uppercase">
                Laundry kiloan
              </span>
            </span>
          </Link>

          <Link
            href="/cucian-baru"
            className="mt-5 inline-flex w-full items-center justify-center gap-2 rounded-full border border-primary bg-primary px-4 py-3 text-sm font-bold text-primary-foreground transition-colors hover:bg-primary-hover"
          >
            <Plus className="size-4" aria-hidden="true" />
            Cucian Baru
          </Link>

          <span className="mt-6 mb-2 block px-3 text-[11px] font-bold tracking-[0.08em] text-muted-foreground uppercase">
            Menu outlet
          </span>
          {nav}
        </div>

        <div>
          <div className="flex flex-col gap-2 rounded-2xl border bg-secondary p-4">
            <div className="flex items-center justify-between gap-2">
              <span className="text-sm font-bold text-foreground">
                {outlet.name}
              </span>
              <span
                className="size-2 rounded-full bg-success ring-4 ring-success/15"
                aria-hidden="true"
              />
            </div>
            <span className="text-xs leading-6 text-muted-foreground">
              Buka hari ini · {outlet.openTime.replace(":", ".")}–
              {outlet.closeTime.replace(":", ".")}
              <br />
              {outlet.address}
            </span>
            <Link
              href="/lacak"
              className="inline-flex items-center gap-1 text-xs font-bold text-primary hover:underline"
            >
              Lihat halaman lacak
              <ArrowUpRight className="size-3" aria-hidden="true" />
            </Link>
          </div>

          <div className="mt-4 flex items-center gap-3 border-t pt-4">
            <span className="grid size-10 shrink-0 place-items-center rounded-full bg-accent-soft text-sm font-extrabold text-accent-ink">
              {initials(user.name)}
            </span>
            <span className="flex min-w-0 flex-col">
              <span className="truncate text-sm font-bold text-foreground">
                {user.name}
              </span>
              <span className="text-xs text-muted-foreground">
                Staff outlet
              </span>
            </span>
            <ThemeToggle className="ml-auto size-8" />
            <button
              type="button"
              onClick={signOut}
              disabled={signingOut}
              aria-label="Keluar dari dashboard"
              className="grid size-8 shrink-0 place-items-center rounded-full border bg-card text-muted-foreground transition-colors hover:border-accent hover:bg-accent-soft hover:text-accent-ink disabled:opacity-50"
            >
              <LogOut className="size-4" aria-hidden="true" />
            </button>
          </div>
        </div>
      </aside>

      <div className="lg:pl-[272px]">
        <div className="sticky top-0 z-40 flex items-center justify-between gap-3 border-b bg-background/90 px-4 py-3 backdrop-blur lg:hidden">
          <Link
            href="/dashboard"
            className="flex min-w-0 flex-1 items-center gap-2 text-foreground"
          >
            <span className="grid size-8 shrink-0 place-items-center rounded-lg bg-primary text-primary-foreground">
              <WashingMachine className="size-4" aria-hidden="true" />
            </span>
            <span className="truncate text-sm font-bold">
              {pathname === "/cucian-baru"
                ? "Catat Cucian Baru"
                : (NAV.find((item) => isActive(pathname, item.href))?.label ??
                  "Ruang Cuci")}
            </span>
          </Link>
          <ThemeToggle className="size-10" />
          <button
            type="button"
            onClick={() => setOpen((value) => !value)}
            aria-label={open ? "Tutup menu" : "Buka menu"}
            aria-expanded={open}
            aria-controls="staff-drawer"
            className="grid size-10 shrink-0 place-items-center rounded-full border bg-card text-foreground"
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
            id="staff-drawer"
            className="border-b bg-card px-4 py-4 lg:hidden"
          >
            <Link
              href="/cucian-baru"
              onClick={() => setOpen(false)}
              className="mb-3 inline-flex w-full items-center justify-center gap-2 rounded-full bg-primary px-4 py-3 text-sm font-bold text-primary-foreground"
            >
              <Plus className="size-4" aria-hidden="true" />
              Cucian Baru
            </Link>
            {nav}
            <button
              type="button"
              onClick={signOut}
              className="mt-2 flex w-full items-center gap-3 rounded-xl px-3 py-2.5 text-sm font-semibold text-muted-foreground hover:bg-secondary hover:text-foreground"
            >
              <LogOut className="size-[18px]" aria-hidden="true" />
              Keluar
            </button>
          </div>
        ) : null}

        <main
          id="main-content"
          className="mx-auto w-full max-w-[1180px] px-4 py-6 pb-16 sm:px-8 lg:py-10"
        >
          {children}
        </main>
      </div>
    </div>
  );
}
