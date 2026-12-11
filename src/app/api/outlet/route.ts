import { readJson, withApiSession } from "@/lib/api";
import {
  getOutletSettings,
  updateOutletSettings,
} from "@/services/outlet.service";
import { updateOutletSchema } from "@/validators/outlet";

export const runtime = "nodejs";

export function GET(request: Request) {
  return withApiSession(request, async () => {
    return Response.json({ data: await getOutletSettings() });
  });
}

export function PATCH(request: Request) {
  return withApiSession(request, async () => {
    const input = updateOutletSchema.parse(await readJson(request));
    return Response.json({ data: await updateOutletSettings(input) });
  });
}
