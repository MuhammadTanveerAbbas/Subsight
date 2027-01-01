import { NextRequest } from "next/server";
import { z } from "zod";

import { clientKey, dbError, jsonError, readJson } from "@/lib/catalog/api";
import { CATALOG_SELECT, enrichSoftware, type CatalogSoftware } from "@/lib/catalog/models";
import { compareRows, type CompareItem } from "@/lib/catalog/pricing";
import { checkRateLimit } from "@/lib/rate-limit";
import { createClient } from "@/lib/supabase/server";

export const dynamic = "force-dynamic";

const bodySchema = z.object({
  ids: z.array(z.string().uuid()).min(2).max(3),
});

export async function POST(request: NextRequest) {
  const rate = await checkRateLimit(`catalog:compare:${clientKey(request)}`, 30, 60_000);
  if (!rate.success) return jsonError("Rate limit exceeded", 429);

  const parsed = bodySchema.safeParse(await readJson(request));
  if (!parsed.success) return jsonError("Pick 2 or 3 valid tools", 400);

  const ids = [...new Set(parsed.data.ids)];
  const supabase = await createClient();

  const { data, error } = await supabase
    .from("catalog_software")
    .select(CATALOG_SELECT)
    .in("id", ids);

  if (error) return dbError(error);

  const rows = ((data ?? []) as unknown as CatalogSoftware[])
    .map(enrichSoftware)
    .sort((a, b) => ids.indexOf(a.id) - ids.indexOf(b.id));

  // Signed-in users see their own tracked amount, never anyone else's.
  const { data: authData } = await supabase.auth.getUser();
  const user = authData.user;
  let tracked: Array<{ name: string; amount: number; currency: string | null }> = [];
  if (user) {
    const { data: subs } = await supabase
      .from("subscriptions")
      .select("name, amount, currency")
      .eq("user_id", user.id);
    tracked = (subs ?? []).map((s) => ({
      name: String(s.name).toLowerCase(),
      amount: Number(s.amount),
      currency: s.currency,
    }));
  }

  const items = rows.map((row) => {
    const match = tracked.find((s) => s.name === row.name.toLowerCase());
    return {
      ...row,
      yourAmount: match?.amount ?? null,
      yourCurrency: match?.currency ?? null,
    };
  });

  const compareItems: CompareItem[] = items.map((item) => ({
    id: item.id,
    name: item.name,
    monthly: item.monthly,
    currency: item.currency,
    ratingAvg: item.rating_avg,
    ratingCount: item.rating_count,
    stars: item.stars,
    planCount: item.catalog_plans.length,
  }));

  return Response.json({ items, rows: compareRows(compareItems) });
}
