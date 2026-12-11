import { getNavigationCounts } from "@/services/navigation.service";
import { getOutletSettings } from "@/services/outlet.service";
import { requireSession } from "@/lib/session";
import { StaffShell } from "@/components/staff-shell";

export const runtime = "nodejs";

export default async function ProtectedLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const session = await requireSession();
  const [outlet, counts] = await Promise.all([
    getOutletSettings(),
    getNavigationCounts(),
  ]);

  return (
    <StaffShell
      user={{ name: session.user.name, email: session.user.email }}
      outlet={{
        name: outlet.name,
        address: outlet.address,
        openTime: outlet.openTime,
        closeTime: outlet.closeTime,
      }}
      counts={counts}
    >
      {children}
    </StaffShell>
  );
}
