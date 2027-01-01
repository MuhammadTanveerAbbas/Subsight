-- ============================================================
-- schema.sql | core
-- Last updated: 2026-12-31
-- ============================================================
-- Run this first in the Supabase SQL Editor.
-- Then run catalog.sql and billing.sql (either order).
-- Fresh install only: drops and recreates core app tables.
-- ============================================================

-- Drop app tables, including legacy tables removed from the app.
DROP TABLE IF EXISTS notification_settings CASCADE;
DROP TABLE IF EXISTS export_logs CASCADE;
DROP TABLE IF EXISTS ai_summaries CASCADE;
DROP TABLE IF EXISTS spending_goals CASCADE;
DROP TABLE IF EXISTS categories CASCADE;
DROP TABLE IF EXISTS processed_webhook_events CASCADE;
DROP TABLE IF EXISTS catalog_updates CASCADE;
DROP TABLE IF EXISTS catalog_ratings CASCADE;
DROP TABLE IF EXISTS catalog_plans CASCADE;
DROP TABLE IF EXISTS catalog_software CASCADE;
DROP TABLE IF EXISTS catalog_categories CASCADE;
DROP TABLE IF EXISTS price_history CASCADE;
DROP TABLE IF EXISTS vault_items CASCADE;
DROP TABLE IF EXISTS vault_settings CASCADE;
DROP TABLE IF EXISTS subscriptions CASCADE;
DROP TABLE IF EXISTS profiles CASCADE;

-- ============================================================
-- profiles
-- Billing columns are added by billing.sql.
-- ============================================================
CREATE TABLE profiles (
  id           UUID        PRIMARY KEY REFERENCES auth.users(id) ON DELETE CASCADE,
  full_name    TEXT,
  avatar_url   TEXT,
  preferences  JSONB       NOT NULL DEFAULT '{}'::jsonb
                           CHECK (jsonb_typeof(preferences) = 'object'),
  created_at   TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at   TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- ============================================================
-- subscriptions
-- ============================================================
CREATE TABLE subscriptions (
  id                    UUID        PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id               UUID        NOT NULL REFERENCES profiles(id) ON DELETE CASCADE,
  name                  TEXT        NOT NULL CHECK (char_length(btrim(name)) > 0),
  provider              TEXT,
  category              TEXT,
  icon                  TEXT        NOT NULL DEFAULT 'default',
  start_date            DATE,
  next_renewal_date     DATE,
  billing_cycle         TEXT        NOT NULL
                                    CHECK (billing_cycle IN ('daily','weekly','monthly','quarterly','annually','one-time')),
  amount                NUMERIC(10,2) NOT NULL CHECK (amount >= 0),
  currency              TEXT        NOT NULL DEFAULT 'USD',
  notes                 TEXT,
  status                TEXT        NOT NULL DEFAULT 'active'
                                    CHECK (status IN ('active','inactive','warning','renewal_passed')),
  active_status         BOOLEAN     NOT NULL DEFAULT true,
  auto_renew            BOOLEAN     NOT NULL DEFAULT true,
  usage_count           INTEGER     NOT NULL DEFAULT 0 CHECK (usage_count >= 0),
  last_used             TIMESTAMPTZ,
  reminder_enabled      BOOLEAN     NOT NULL DEFAULT false,
  reminder_days_before  INTEGER     NOT NULL DEFAULT 3
                                    CHECK (reminder_days_before IN (1,3,7,14)),
  last_reminder_sent    TIMESTAMPTZ,
  cancel_by_date        DATE,
  cancel_state          TEXT        NOT NULL DEFAULT 'none'
                                    CHECK (cancel_state IN ('none','planned','canceled')),
  created_at            TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at            TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- ============================================================
-- price_history
-- ============================================================
CREATE TABLE price_history (
  id               UUID        PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id          UUID        NOT NULL REFERENCES profiles(id) ON DELETE CASCADE,
  subscription_id  UUID        NOT NULL REFERENCES subscriptions(id) ON DELETE CASCADE,
  amount           NUMERIC(10,2) NOT NULL CHECK (amount >= 0),
  currency         TEXT        NOT NULL DEFAULT 'USD',
  recorded_at      TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- ============================================================
-- vault_settings
-- ============================================================
CREATE TABLE vault_settings (
  user_id         UUID          PRIMARY KEY REFERENCES profiles(id) ON DELETE CASCADE,
  monthly_budget  NUMERIC(10,2) NOT NULL DEFAULT 0 CHECK (monthly_budget >= 0),
  currency        TEXT          NOT NULL DEFAULT 'USD',
  updated_at      TIMESTAMPTZ   NOT NULL DEFAULT NOW()
);

-- ============================================================
-- vault_items
-- ============================================================
CREATE TABLE vault_items (
  id             UUID          PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id        UUID          NOT NULL REFERENCES profiles(id) ON DELETE CASCADE,
  name           TEXT          NOT NULL CHECK (char_length(btrim(name)) > 0),
  category       TEXT          NOT NULL DEFAULT 'Other',
  amount         NUMERIC(10,2) NOT NULL CHECK (amount >= 0),
  currency       TEXT          NOT NULL DEFAULT 'USD',
  purchase_date  DATE          NOT NULL DEFAULT CURRENT_DATE,
  notes          TEXT,
  created_at     TIMESTAMPTZ   NOT NULL DEFAULT NOW(),
  updated_at     TIMESTAMPTZ   NOT NULL DEFAULT NOW()
);

-- ============================================================
-- Indexes
-- Every foreign key is indexed. Composite indexes match the main queries.
-- ============================================================
CREATE INDEX idx_subscriptions_user_created
  ON subscriptions(user_id, created_at DESC);
CREATE INDEX idx_subscriptions_user_status
  ON subscriptions(user_id, status);
CREATE INDEX idx_subscriptions_category
  ON subscriptions(category);
CREATE INDEX idx_subscriptions_renewal_date
  ON subscriptions(next_renewal_date);
CREATE INDEX idx_subscriptions_reminders
  ON subscriptions(next_renewal_date)
  WHERE reminder_enabled = true AND next_renewal_date IS NOT NULL;
CREATE INDEX idx_subscriptions_cancel_reminders
  ON subscriptions(cancel_by_date)
  WHERE cancel_state = 'planned' AND cancel_by_date IS NOT NULL;

CREATE INDEX idx_price_history_subscription
  ON price_history(subscription_id, recorded_at DESC);
CREATE INDEX idx_price_history_user
  ON price_history(user_id, recorded_at DESC);

CREATE INDEX idx_vault_items_user_purchase
  ON vault_items(user_id, purchase_date DESC, created_at DESC);
CREATE INDEX idx_vault_items_user_category
  ON vault_items(user_id, category);

-- ============================================================
-- Row Level Security
-- Browser clients use the authenticated role and only see their own rows.
-- ============================================================
ALTER TABLE profiles        ENABLE ROW LEVEL SECURITY;
ALTER TABLE subscriptions   ENABLE ROW LEVEL SECURITY;
ALTER TABLE price_history   ENABLE ROW LEVEL SECURITY;
ALTER TABLE vault_settings  ENABLE ROW LEVEL SECURITY;
ALTER TABLE vault_items     ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Users manage own profile"
  ON profiles FOR ALL TO authenticated
  USING ((SELECT auth.uid()) = id)
  WITH CHECK ((SELECT auth.uid()) = id);

CREATE POLICY "Users manage own subscriptions"
  ON subscriptions FOR ALL TO authenticated
  USING ((SELECT auth.uid()) = user_id)
  WITH CHECK ((SELECT auth.uid()) = user_id);

CREATE POLICY "Users manage own price history"
  ON price_history FOR ALL TO authenticated
  USING ((SELECT auth.uid()) = user_id)
  WITH CHECK ((SELECT auth.uid()) = user_id);

CREATE POLICY "Users manage own vault settings"
  ON vault_settings FOR ALL TO authenticated
  USING ((SELECT auth.uid()) = user_id)
  WITH CHECK ((SELECT auth.uid()) = user_id);

CREATE POLICY "Users manage own vault items"
  ON vault_items FOR ALL TO authenticated
  USING ((SELECT auth.uid()) = user_id)
  WITH CHECK ((SELECT auth.uid()) = user_id);

-- ============================================================
-- Functions and triggers
-- ============================================================

-- Keep updated_at current on every row update.
CREATE OR REPLACE FUNCTION public.handle_updated_at()
RETURNS TRIGGER AS $$
BEGIN
  NEW.updated_at = NOW();
  RETURN NEW;
END;
$$ LANGUAGE plpgsql
   SECURITY INVOKER
   SET search_path = public, pg_temp;

REVOKE EXECUTE ON FUNCTION public.handle_updated_at() FROM PUBLIC, anon, authenticated, service_role;

CREATE TRIGGER handle_profiles_updated_at
  BEFORE UPDATE ON profiles
  FOR EACH ROW EXECUTE FUNCTION handle_updated_at();

CREATE TRIGGER handle_subscriptions_updated_at
  BEFORE UPDATE ON subscriptions
  FOR EACH ROW EXECUTE FUNCTION handle_updated_at();

CREATE TRIGGER handle_vault_settings_updated_at
  BEFORE UPDATE ON vault_settings
  FOR EACH ROW EXECUTE FUNCTION handle_updated_at();

CREATE TRIGGER handle_vault_items_updated_at
  BEFORE UPDATE ON vault_items
  FOR EACH ROW EXECUTE FUNCTION handle_updated_at();

-- Accept capitalized billing cycle input defensively.
CREATE OR REPLACE FUNCTION public.normalize_billing_cycle()
RETURNS TRIGGER AS $$
BEGIN
  NEW.billing_cycle = LOWER(NEW.billing_cycle);
  RETURN NEW;
END;
$$ LANGUAGE plpgsql
   SECURITY INVOKER
   SET search_path = public, pg_temp;

REVOKE EXECUTE ON FUNCTION public.normalize_billing_cycle() FROM PUBLIC, anon, authenticated, service_role;

CREATE TRIGGER normalize_subscriptions_billing_cycle
  BEFORE INSERT OR UPDATE ON subscriptions
  FOR EACH ROW EXECUTE FUNCTION normalize_billing_cycle();

-- Create a profile for every new auth user.
-- SECURITY DEFINER is required because the trigger runs from auth.users.
CREATE OR REPLACE FUNCTION public.handle_new_user()
RETURNS TRIGGER AS $$
BEGIN
  INSERT INTO public.profiles (id, full_name, avatar_url)
  VALUES (
    NEW.id,
    COALESCE(NEW.raw_user_meta_data->>'full_name', NEW.raw_user_meta_data->>'name'),
    COALESCE(NEW.raw_user_meta_data->>'avatar_url', NEW.raw_user_meta_data->>'picture')
  )
  ON CONFLICT (id) DO NOTHING;
  RETURN NEW;
END;
$$ LANGUAGE plpgsql
   SECURITY DEFINER
   SET search_path = public, pg_temp;

REVOKE EXECUTE ON FUNCTION public.handle_new_user() FROM PUBLIC, anon, authenticated, service_role;

CREATE OR REPLACE TRIGGER on_auth_user_created
  AFTER INSERT ON auth.users
  FOR EACH ROW EXECUTE FUNCTION public.handle_new_user();
