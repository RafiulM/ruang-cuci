import { readJson, withApiSession } from "@/lib/api";
import { createService, listServices } from "@/services/services.service";
import { createServiceSchema, listServicesSchema } from "@/validators/services";

export const runtime = "nodejs";

export function GET(request: Request) {
  return withApiSession(request, async () => {
    const query = listServicesSchema.parse(
      Object.fromEntries(new URL(request.url).searchParams),
    );
    return Response.json({
      data: await listServices(query.includeInactive),
    });
  });
}

export function POST(request: Request) {
  return withApiSession(request, async () => {
    const input = createServiceSchema.parse(await readJson(request));
    const service = await createService(input);
    return Response.json(
      { data: service },
      { status: 201, headers: { Location: `/api/services/${service.id}` } },
    );
  });
}
