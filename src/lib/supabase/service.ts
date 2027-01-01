import { createClient } from "@supabase/supabase-js";

/**
 * Server only. The service role bypasses RLS, so callers must be
 * trusted server routes (webhooks, checkout, cron with CRON_SECRET),
 * never a browser request.
 */
export function createServiceClient() {
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const key = process.env.SUPABASE_SERVICE_ROLE_KEY;
  if (!url || !key) return null;
  return createClient(url, key, {
    auth: { persistSession: false, autoRefreshToken: false },
  });
}
