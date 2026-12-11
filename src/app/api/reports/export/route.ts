import { withApiSession } from "@/lib/api";
import { formatDateInput } from "@/lib/format";
import { getReport, reportCsv } from "@/services/reports.service";
import { reportPeriodSchema } from "@/validators/orders";

export const runtime = "nodejs";

export function GET(request: Request) {
  return withApiSession(request, async () => {
    const query = reportPeriodSchema.parse(
      Object.fromEntries(new URL(request.url).searchParams),
    );
    const report = await getReport(query.periode);
    return new Response(reportCsv(report), {
      headers: {
        "Content-Type": "text/csv; charset=utf-8",
        "Content-Disposition": `attachment; filename="ruang-cuci-${query.periode}-${formatDateInput(new Date())}.csv"`,
      },
    });
  });
}
