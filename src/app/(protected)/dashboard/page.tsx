import type { Metadata } from "next";
import { requireSession } from "@/lib/session";
import { getDashboardData } from "@/services/orders.service";
import { DashboardClient } from "./dashboard-client";

export const metadata: Metadata = { title: "Dashboard cucian" };
export const runtime = "nodejs";

export default async function DashboardPage() {
  await requireSession();
  const { orders, stats, earnings } = await getDashboardData();
  return <DashboardClient orders={orders} stats={stats} earnings={earnings} />;
}
