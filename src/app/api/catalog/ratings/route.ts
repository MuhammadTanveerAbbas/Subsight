import { NextRequest } from "next/server";
import { z } from "zod";

import { getAuthenticatedUser } from "@/lib/api-auth";
import { jsonError, readJson } from "@/lib/catalog/api";
import { checkRateLimit } from "@/lib/rate-limit";

export const dynamic = "force-dynamic";

const bodySchema = z.object({
  softwareId: z.string().uuid(),
  score: z.number().int().min(1).max(5),
  review: z.string().trim().max(1000).optional(),
});

export async function POST(request: NextRequest) {
  const auth = await getAuthenticatedUser({ requireVerified: true });
  if (!auth.user) return Response.json({ error: auth.error }, { status: auth.status });

  const rate = await checkRateLimit(`catalog:rate:${auth.user.id}`, 10, 60_000);
  if (!rate.success) return jsonError("Rate limit exceeded", 429);

  const parsed = bodySchema.safeParse(await readJson(request));
  if (!parsed.success) {
    return jsonError(parsed.error.issues[0]?.message ?? "Invalid rating", 400);
  }

  const { error } = await auth.supabase.from("catalog_ratings").upsert(
    {
      software_id: parsed.data.softwareId,
      user_id: auth.user.id,
      score: parsed.data.score,
      review: parsed.data.review ?? null,
    },
    { onConflict: "software_id,user_id" },
  );

  if (error) return jsonError(error.message, 500);
  return Response.json({ success: true });
}
