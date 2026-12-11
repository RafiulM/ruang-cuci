import { readJson, withApiSession } from "@/lib/api";
import { updateService } from "@/services/services.service";
import { serviceIdSchema, updateServiceSchema } from "@/validators/services";

export const runtime = "nodejs";

export function PATCH(
  request: Request,
  { params }: { params: Promise<{ id: string }> },
) {
  return withApiSession(request, async () => {
    const { id } = await params;
    const serviceId = serviceIdSchema.parse(id);
    const input = updateServiceSchema.parse(await readJson(request));
    const service = await updateService(serviceId, input);
    if (!service) {
      return Response.json(
        { error: { code: "NOT_FOUND", message: "Layanan tidak ditemukan." } },
        { status: 404 },
      );
    }
    return Response.json({ data: service });
  });
}
