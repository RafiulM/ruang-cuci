import { ZodError } from "zod";
import { ApiError, readJson } from "@/lib/api";
import { trackOrder } from "@/services/orders.service";
import { trackOrderSchema } from "@/validators/outlet";

export const runtime = "nodejs";

const attempts = new Map<string, { count: number; resetAt: number }>();
const WINDOW_MS = 10 * 60 * 1000;
const MAX_ATTEMPTS = 30;

function clientKey(request: Request) {
  return (
    request.headers.get("x-forwarded-for")?.split(",")[0]?.trim() ||
    request.headers.get("x-real-ip") ||
    "local"
  );
}

function limited(request: Request) {
  const key = clientKey(request);
  const now = Date.now();
  const entry = attempts.get(key);
  if (!entry || entry.resetAt <= now) {
    attempts.set(key, { count: 1, resetAt: now + WINDOW_MS });
    return false;
  }
  entry.count += 1;
  return entry.count > MAX_ATTEMPTS;
}

function json(body: unknown, status = 200) {
  return Response.json(body, {
    status,
    headers: { "Cache-Control": "private, no-store" },
  });
}

export async function POST(request: Request) {
  if (limited(request)) {
    return json(
      {
        error: {
          code: "TOO_MANY_REQUESTS",
          message: "Terlalu banyak percobaan. Coba lagi beberapa menit lagi.",
        },
      },
      429,
    );
  }

  try {
    const input = trackOrderSchema.parse(await readJson(request));
    const order = await trackOrder(input.code, input.phone);
    if (!order) {
      return json(
        {
          error: {
            code: "NOT_FOUND",
            message:
              "Pesanan tidak ditemukan. Periksa kode pesanan dan nomor HP yang dipakai saat mencuci.",
          },
        },
        404,
      );
    }
    return json({ data: order });
  } catch (error) {
    if (error instanceof ApiError) {
      return json(
        { error: { code: error.code, message: error.message } },
        error.status,
      );
    }
    if (error instanceof ZodError) {
      return json(
        {
          error: {
            code: "VALIDATION_ERROR",
            message: "Periksa kembali kode pesanan dan nomor HP.",
            details: error.issues.map((issue) => ({
              field: issue.path.join("."),
              message: issue.message,
            })),
          },
        },
        422,
      );
    }
    console.error(
      "Unexpected tracking failure:",
      error instanceof Error ? error.name : "UnknownError",
    );
    return json(
      {
        error: {
          code: "INTERNAL_ERROR",
          message: "Terjadi kesalahan. Coba lagi.",
        },
      },
      500,
    );
  }
}
