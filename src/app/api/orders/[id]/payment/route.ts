import { readJson, withApiSession } from "@/lib/api";
import { markInvoicePaid } from "@/services/orders.service";
import { markPaidSchema, orderIdSchema } from "@/validators/orders";

export const runtime = "nodejs";

export function PATCH(
  request: Request,
  { params }: { params: Promise<{ id: string }> },
) {
  return withApiSession(request, async (session) => {
    const { id } = await params;
    const orderId = orderIdSchema.parse(id);
    const input = markPaidSchema.parse(await readJson(request));
    const result = await markInvoicePaid(session.user.id, orderId, input);
    if (!result.ok) {
      return Response.json(
        { error: { code: result.code, message: result.message } },
        { status: 404 },
      );
    }
    return Response.json({ data: result });
  });
}
