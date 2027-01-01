import { NextRequest } from "next/server";

import { clientKey, dbError, jsonError } from "@/lib/catalog/api";
import { checkRateLimit } from "@/lib/rate-limit";
import { createClient } from "@/lib/supabase/server";

export const dynamic = "force-dynamic";

export async function GET(request: NextRequest) {
  const rate = await checkRateLimit(`catalog:categories:${clientKey(request)}`, 60, 60_000);
  if (!rate.success) return jsonError("Rate limit exceeded", 429);

  const supabase = await createClient();
  const { data, error } = await supabase
    .from("catalog_categories")
    .select("id, slug, name")
    .order("name");

  if (error) return dbError(error);
  return Response.json({ items: data ?? [] });
}
