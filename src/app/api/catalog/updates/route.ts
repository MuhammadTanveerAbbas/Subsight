import { NextRequest } from "next/server";
import { z } from "zod";

import { clientKey, dbError, jsonError } from "@/lib/catalog/api";
import { checkRateLimit } from "@/lib/rate-limit";
import { createClient } from "@/lib/supabase/server";

export const dynamic = "force-dynamic";

const querySchema = z.object({
  limit: z.coerce.number().int().min(1).max(50).default(20),
});

export async function GET(request: NextRequest) {
  const rate = await checkRateLimit(`catalog:updates:${clientKey(request)}`, 60, 60_000);
  if (!rate.success) return jsonError("Rate limit exceeded", 429);

  const parsed = querySchema.safeParse(Object.fromEntries(request.nextUrl.searchParams));
  if (!parsed.success) return jsonError("Invalid query", 400);

  const supabase = await createClient();
  const { data, error } = await supabase
    .from("catalog_updates")
    .select("id, kind, title, body, source_url, created_at, catalog_software(id, slug, name)")
    .order("created_at", { ascending: false })
    .limit(parsed.data.limit);

  if (error) return dbError(error);
  return Response.json({ items: data ?? [] });
}
