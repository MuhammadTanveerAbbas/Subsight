import type { NextRequest } from "next/server";

/** Best-effort client identity for rate limits. Never trusted for auth. */
export function clientKey(request: NextRequest): string {
  const forwarded = request.headers.get("x-forwarded-for");
  return (
    forwarded?.split(",")[0]?.trim() ||
    request.headers.get("x-real-ip") ||
    "local"
  );
}

export function jsonError(message: string, status: number): Response {
  return Response.json({ error: message }, { status });
}

/** Map a Postgres error to a response a person can act on. */
export function dbError(error: { message: string; code?: string }): Response {
  if (error.code === "42P01" || error.code === "PGRST205") {
    return jsonError("Catalog is not set up yet. Run supabase/schema.sql and supabase/catalog.sql once.", 503);
  }
  return jsonError(error.message, 500);
}

export async function readJson(request: NextRequest): Promise<unknown> {
  try {
    return await request.json();
  } catch {
    return null;
  }
}
