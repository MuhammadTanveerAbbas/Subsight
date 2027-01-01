-- ============================================================
-- billing.sql | billing
-- Last updated: 2026-12-31
-- ============================================================
-- Run after schema.sql. Safe to re-run.
-- Stripe owns billing state. Only the service role may write it.
-- ============================================================

-- Billing columns on profiles. Defaults apply to existing and new rows.
ALTER TABLE profiles
  ADD COLUMN IF NOT EXISTS subscription_tier      TEXT        NOT NULL DEFAULT 'free',
  ADD COLUMN IF NOT EXISTS subscription_status    TEXT        NOT NULL DEFAULT 'inactive',
  ADD COLUMN IF NOT EXISTS stripe_customer_id     TEXT,
  ADD COLUMN IF NOT EXISTS stripe_subscription_id TEXT,
  ADD COLUMN IF NOT EXISTS current_period_end     TIMESTAMPTZ;

ALTER TABLE profiles DROP CONSTRAINT IF EXISTS profiles_subscription_tier_check;
ALTER TABLE profiles ADD CONSTRAINT profiles_subscription_tier_check
  CHECK (subscription_tier IN ('free', 'pro'));

ALTER TABLE profiles DROP CONSTRAINT IF EXISTS profiles_subscription_status_check;
ALTER TABLE profiles ADD CONSTRAINT profiles_subscription_status_check
  CHECK (subscription_status IN (
    'active', 'inactive', 'trialing', 'past_due', 'canceled',
    'unpaid', 'incomplete', 'incomplete_expired', 'paused'
  ));

CREATE UNIQUE INDEX IF NOT EXISTS profiles_stripe_customer_id_key
  ON profiles(stripe_customer_id);
CREATE UNIQUE INDEX IF NOT EXISTS profiles_stripe_subscription_id_key
  ON profiles(stripe_subscription_id);

-- ============================================================
-- Protect billing fields from browser clients
-- ============================================================
CREATE OR REPLACE FUNCTION public.protect_profile_billing_fields()
RETURNS TRIGGER AS $$
BEGIN
  IF current_user IN ('anon', 'authenticated') THEN
    IF TG_OP = 'INSERT' THEN
      NEW.subscription_tier := 'free';
      NEW.subscription_status := 'inactive';
      NEW.stripe_customer_id := NULL;
      NEW.stripe_subscription_id := NULL;
      NEW.current_period_end := NULL;
    ELSE
      NEW.subscription_tier := OLD.subscription_tier;
      NEW.subscription_status := OLD.subscription_status;
      NEW.stripe_customer_id := OLD.stripe_customer_id;
      NEW.stripe_subscription_id := OLD.stripe_subscription_id;
      NEW.current_period_end := OLD.current_period_end;
    END IF;
  END IF;
  RETURN NEW;
END;
$$ LANGUAGE plpgsql
   SECURITY INVOKER
   SET search_path = public, pg_temp;

REVOKE EXECUTE ON FUNCTION public.protect_profile_billing_fields()
  FROM PUBLIC, anon, authenticated, service_role;

DROP TRIGGER IF EXISTS protect_profiles_billing_fields ON profiles;
CREATE TRIGGER protect_profiles_billing_fields
  BEFORE INSERT OR UPDATE ON profiles
  FOR EACH ROW EXECUTE FUNCTION protect_profile_billing_fields();

-- ============================================================
-- Webhook idempotency
-- Service role only. Browser roles have no access.
-- ============================================================
CREATE TABLE IF NOT EXISTS processed_webhook_events (
  id            TEXT        PRIMARY KEY,
  processed_at  TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

ALTER TABLE processed_webhook_events ENABLE ROW LEVEL SECURITY;
REVOKE ALL ON processed_webhook_events FROM PUBLIC, anon, authenticated;

DROP POLICY IF EXISTS "No direct access" ON processed_webhook_events;
CREATE POLICY "No direct access"
  ON processed_webhook_events
  AS RESTRICTIVE
  FOR ALL
  TO anon, authenticated
  USING (false)
  WITH CHECK (false);
