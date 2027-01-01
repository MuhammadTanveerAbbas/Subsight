import { NextRequest } from "next/server";

import {
  dedupeBySlug,
  diffSoftware,
  guessCategory,
  isStorable,
  type ExistingSoftware,
} from "@/lib/catalog/import";
import { CATALOG_TARGETS, SYNC_LIMIT } from "@/lib/catalog/config";
import {
  fetchCratesPackage,
  fetchGitHubRepo,
  fetchHackerNewsLaunches,
  fetchNpmPackage,
  fetchPyPIPackage,
  fetchWikidataSoftware,
} from "@/lib/catalog/sources";
import type { ImportedSoftware } from "@/lib/catalog/types";
import { createServiceClient } from "@/lib/supabase/service";

export const dynamic = "force-dynamic";
export const maxDuration = 60;

function authorized(request: NextRequest): boolean {
  const secret = process.env.CRON_SECRET;
  if (!secret) return false;
  return request.headers.get("authorization") === `Bearer ${secret}`;
}

/**
 * Keyless catalog sync. Runs from Vercel Cron (Bearer CRON_SECRET), one
 * source at a time, and never invents a price. Failures are reported, not
 * thrown, so one dead API does not stop the rest.
 */
export async function GET(request: NextRequest) {
  if (!authorized(request)) {
    return Response.json({ error: "Unauthorized" }, { status: 401 });
  }

  const supabase = createServiceClient();
  if (!supabase) {
    return Response.json(
      { error: "Catalog sync needs SUPABASE_SERVICE_ROLE_KEY" },
      { status: 503 },
    );
  }

  const collected: ImportedSoftware[] = [];
  const errors: string[] = [];

  for (const name of CATALOG_TARGETS.npm) {
    const result = await fetchNpmPackage(name);
    if (result?.ok) collected.push(result.data);
    else if (result) errors.push(`npm ${name}: ${result.error}`);
  }
  for (const name of CATALOG_TARGETS.pypi) {
    const result = await fetchPyPIPackage(name);
    if (result?.ok) collected.push(result.data);
    else if (result) errors.push(`pypi ${name}: ${result.error}`);
  }
  for (const name of CATALOG_TARGETS.crates) {
    const result = await fetchCratesPackage(name);
    if (result?.ok) collected.push(result.data);
    else if (result) errors.push(`crates ${name}: ${result.error}`);
  }
  for (const fullName of CATALOG_TARGETS.github) {
    const result = await fetchGitHubRepo(fullName);
    if (result?.ok) collected.push(result.data);
    else if (result) errors.push(`github ${fullName}: ${result.error}`);
  }
  for (const query of CATALOG_TARGETS.wikidata) {
    const result = await fetchWikidataSoftware(query);
    if (result?.ok) collected.push(...result.data);
    else if (result) errors.push(`wikidata ${query}: ${result.error}`);
  }
  for (const query of CATALOG_TARGETS.hackernews) {
    const result = await fetchHackerNewsLaunches(query);
    if (result?.ok) collected.push(...result.data);
    else if (result) errors.push(`hackernews ${query}: ${result.error}`);
  }

  const items = dedupeBySlug(collected.filter(isStorable)).slice(0, SYNC_LIMIT);
  if (items.length === 0) {
    return Response.json({ ok: true, stored: 0, updates: 0, errors: errors.slice(0, 8) });
  }

  const { data: categoryRows, error: categoryError } = await supabase
    .from("catalog_categories")
    .select("id, slug");
  if (categoryError) {
    return Response.json({ error: categoryError.message }, { status: 500 });
  }
  const categoryBySlug = new Map((categoryRows ?? []).map((row) => [row.slug, row.id]));

  const { data: existingRows, error: existingError } = await supabase
    .from("catalog_software")
    .select("id, slug, name, website, summary, license, repo_url, stars")
    .in("slug", items.map((item) => item.slug));
  if (existingError) {
    return Response.json({ error: existingError.message }, { status: 500 });
  }
  const existingBySlug = new Map((existingRows ?? []).map((row) => [row.slug, row]));

  let stored = 0;
  let updates = 0;

  for (const item of items) {
    const existing = existingBySlug.get(item.slug);
    const changed = diffSoftware(
      existing ? (existing as ExistingSoftware) : null,
      item,
    );

    const { data: saved, error: saveError } = await supabase
      .from("catalog_software")
      .upsert(
        {
          slug: item.slug,
          name: item.name,
          brand: item.name,
          website: item.website ?? existing?.website ?? null,
          summary: item.summary ?? existing?.summary ?? null,
          category_id: categoryBySlug.get(guessCategory(item)) ?? null,
          license: item.license ?? existing?.license ?? null,
          repo_url: item.repoUrl ?? existing?.repo_url ?? null,
          stars: item.stars ?? existing?.stars ?? null,
          source: item.source,
          source_url: item.sourceUrl,
          fetched_at: item.fetchedAt,
        },
        { onConflict: "slug" },
      )
      .select("id")
      .single();

    if (saveError) {
      errors.push(`${item.slug}: ${saveError.message}`);
      continue;
    }
    stored += 1;

    if (changed.length > 0 && saved) {
      const launch = changed.includes("launch");
      const { error: updateError } = await supabase.from("catalog_updates").insert({
        software_id: saved.id,
        kind: launch ? "launch" : "spec",
        title: launch ? `${item.name} added to the catalog` : `${item.name} details updated`,
        body: launch ? null : changed.join(", "),
        source_url: item.sourceUrl,
      });
      if (!updateError) updates += 1;
    }
  }

  return Response.json({
    ok: true,
    stored,
    updates,
    errors: errors.slice(0, 8),
  });
}
