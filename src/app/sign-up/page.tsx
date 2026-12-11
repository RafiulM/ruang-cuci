import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { SignUpForm } from "@/components/sign-up-form";
import { hasStaffAccount } from "@/services/staff.service";
import { getSession } from "@/lib/session";

export const metadata: Metadata = { title: "Buat akun staff" };
export const runtime = "nodejs";

export default async function SignUpPage() {
  if (await getSession()) redirect("/dashboard");
  if (await hasStaffAccount()) redirect("/login");
  return <SignUpForm />;
}
