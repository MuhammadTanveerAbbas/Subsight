import { NextRequest } from "next/server";
import { z } from "zod";

import { clientKey, dbError, jsonError } from "@/lib/catalog/api";
import { CATALOG_SELECT, enrichSoftware, type CatalogSoftware } from "@/lib/catalog/models";
import { checkRateLimit } from "@/lib/rate-limit";
import { createClient } from "@/lib/supabase/server";

export const dynamic = "force-dynamic";

const querySchema = z.object({
  q: z.string().trim().max(80).optional(),
  category: z.string().trim().max(40).optional(),
  sort: z.enum(["name", "stars", "rating"]).default("name"),
  limit: z.coerce.number().int().min(1).max(50).default(24),
  offset: z.coerce.number().int().min(0).max(1000).default(0),
});

export async function GET(request: NextRequest) {
  const rate = await checkRateLimit(`catalog:software:${clientKey(request)}`, 60, 60_000);
  if (!rate.success) return jsonError("Rate limit exceeded", 429);

  const parsed = querySchema.safeParse(Object.fromEntries(request.nextUrl.searchParams));
  if (!parsed.success) {
    return jsonError(parsed.error.issues[0]?.message ?? "Invalid query", 400);
  }
  const { q, category, sort, limit, offset } = parsed.data;

  const supabase = await createClient();

  let categoryId: string | null = null;
  if (category) {
    const { data: found } = await supabase
      .from("catalog_categories")
      .select("id")
      .eq("slug", category)
      .maybeSingle();
    if (!found) return Response.json({ items: [], total: 0, limit, offset });
    categoryId = found.id;
  }

  let query = supabase.from("catalog_software").select(CATALOG_SELECT, { count: "exact" });
  if (q) query = query.ilike("name", `%${q}%`);
  if (categoryId) query = query.eq("category_id", categoryId);

  if (sort === "stars") query = query.order("stars", { ascending: false, nullsFirst: false });
  else if (sort === "rating") query = query.order("rating_avg", { ascending: false, nullsFirst: false });
  else query = query.order("name");

  const { data, error, count } = await query.range(offset, offset + limit - 1);
  if (error) return dbError(error);

  const items = ((data ?? []) as unknown as CatalogSoftware[]).map(enrichSoftware);
  return Response.json({ items, total: count ?? 0, limit, offset });
}
