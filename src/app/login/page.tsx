import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { LoginScreen } from "@/components/login-screen";
import { getOutletSettings } from "@/services/outlet.service";
import { hasStaffAccount } from "@/services/staff.service";
import { getSession } from "@/lib/session";

export const metadata: Metadata = { title: "Masuk staff" };
export const runtime = "nodejs";

export default async function LoginPage() {
  if (await getSession()) redirect("/dashboard");
  const [outlet, hasStaff] = await Promise.all([
    getOutletSettings(),
    hasStaffAccount(),
  ]);

  return (
    <LoginScreen
      outletName={outlet.name}
      outletAddress={outlet.address}
      hasStaff={hasStaff}
    />
  );
}
