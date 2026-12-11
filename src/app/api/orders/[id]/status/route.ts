import { readJson, withApiSession } from "@/lib/api";
import { updateOrderStatus } from "@/services/orders.service";
import { orderIdSchema, updateOrderStatusSchema } from "@/validators/orders";

export const runtime = "nodejs";

export function PATCH(
  request: Request,
  { params }: { params: Promise<{ id: string }> },
) {
  return withApiSession(request, async (session) => {
    const { id } = await params;
    const orderId = orderIdSchema.parse(id);
    const input = updateOrderStatusSchema.parse(await readJson(request));
    const result = await updateOrderStatus(session.user.id, orderId, input);
    if (!result.ok) {
      return Response.json(
        { error: { code: result.code, message: result.message } },
        { status: result.code === "NOT_FOUND" ? 404 : 409 },
      );
    }
    return Response.json({ data: { ok: true } });
  });
}
