import "server-only";
import { count, eq } from "drizzle-orm";
import { db } from "@/db";
import { user } from "@/db/schema";

export async function hasStaffAccount() {
  const [row] = await db.select({ value: count() }).from(user);
  return Number(row?.value ?? 0) > 0;
}

export async function getStaffProfile(userId: string) {
  const [profile] = await db
    .select({ id: user.id, name: user.name, email: user.email })
    .from(user)
    .where(eq(user.id, userId))
    .limit(1);
  return profile;
}
