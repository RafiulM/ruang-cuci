import { readJson, withApiSession } from "@/lib/api";
import { createCustomer, listCustomers } from "@/services/customers.service";
import {
  createCustomerSchema,
  listCustomersSchema,
} from "@/validators/customers";

export const runtime = "nodejs";

export function GET(request: Request) {
  return withApiSession(request, async () => {
    const query = listCustomersSchema.parse(
      Object.fromEntries(new URL(request.url).searchParams),
    );
    return Response.json({ data: await listCustomers(query) });
  });
}

export function POST(request: Request) {
  return withApiSession(request, async () => {
    const input = createCustomerSchema.parse(await readJson(request));
    const customer = await createCustomer(input);
    return Response.json(
      { data: customer },
      { status: 201, headers: { Location: `/api/customers/${customer.id}` } },
    );
  });
}
