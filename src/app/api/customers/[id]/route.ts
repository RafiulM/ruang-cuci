import { readJson, withApiSession } from "@/lib/api";
import { updateCustomer } from "@/services/customers.service";
import { customerIdSchema, updateCustomerSchema } from "@/validators/customers";

export const runtime = "nodejs";

export function PATCH(
  request: Request,
  { params }: { params: Promise<{ id: string }> },
) {
  return withApiSession(request, async () => {
    const { id } = await params;
    const customerId = customerIdSchema.parse(id);
    const input = updateCustomerSchema.parse(await readJson(request));
    const customer = await updateCustomer(customerId, input);
    if (!customer) {
      return Response.json(
        { error: { code: "NOT_FOUND", message: "Pelanggan tidak ditemukan." } },
        { status: 404 },
      );
    }
    return Response.json({ data: customer });
  });
}
