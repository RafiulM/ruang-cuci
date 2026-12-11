import { readJson, withApiSession } from "@/lib/api";
import { createOrder, listOrders } from "@/services/orders.service";
import { createOrderSchema, listOrdersSchema } from "@/validators/orders";

export const runtime = "nodejs";

export function GET(request: Request) {
  return withApiSession(request, async () => {
    const query = listOrdersSchema.parse(
      Object.fromEntries(new URL(request.url).searchParams),
    );
    return Response.json({ data: await listOrders(query) });
  });
}

export function POST(request: Request) {
  return withApiSession(request, async (session) => {
    const input = createOrderSchema.parse(await readJson(request));
    const result = await createOrder(session.user.id, input);
    if (!result.ok) {
      return Response.json(
        { error: { code: result.code, message: result.message } },
        { status: 422 },
      );
    }
    return Response.json(
      { data: result },
      { status: 201, headers: { Location: `/pesanan/${result.id}` } },
    );
  });
}
