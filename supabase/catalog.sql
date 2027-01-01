-- ============================================================
-- catalog.sql | catalog
-- Last updated: 2026-12-31
-- ============================================================
-- Run after schema.sql. Safe to re-run and keeps existing catalog rows.
-- Public read for everyone. Writes come from the service role.
-- Ratings are private to their author.
-- ============================================================

CREATE TABLE IF NOT EXISTS catalog_categories (
  id          UUID        PRIMARY KEY DEFAULT gen_random_uuid(),
  slug        TEXT        NOT NULL UNIQUE,
  name        TEXT        NOT NULL,
  created_at  TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS catalog_software (
  id            UUID        PRIMARY KEY DEFAULT gen_random_uuid(),
  slug          TEXT        NOT NULL UNIQUE,
  name          TEXT        NOT NULL,
  brand         TEXT,
  website       TEXT,
  logo_url      TEXT,
  summary       TEXT,
  category_id   UUID        REFERENCES catalog_categories(id) ON DELETE SET NULL,
  license       TEXT,
  repo_url      TEXT,
  stars         INTEGER     CHECK (stars IS NULL OR stars >= 0),
  source        TEXT        NOT NULL
                            CHECK (source IN ('wikidata','npm','pypi','crates','github','hackernews','curated')),
  source_url    TEXT        NOT NULL,
  fetched_at    TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  rating_avg    NUMERIC(3,2) CHECK (rating_avg IS NULL OR (rating_avg >= 1 AND rating_avg <= 5)),
  rating_count  INTEGER     NOT NULL DEFAULT 0 CHECK (rating_count >= 0),
  created_at    TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at    TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS catalog_plans (
  id              UUID          PRIMARY KEY DEFAULT gen_random_uuid(),
  software_id     UUID          NOT NULL REFERENCES catalog_software(id) ON DELETE CASCADE,
  name            TEXT          NOT NULL,
  price           NUMERIC(10,2) NOT NULL CHECK (price >= 0),
  currency        TEXT          NOT NULL DEFAULT 'USD',
  billing_period  TEXT          NOT NULL
                                CHECK (billing_period IN ('monthly','yearly','one-time','free')),
  source_url      TEXT,
  verified_at     TIMESTAMPTZ,
  created_at      TIMESTAMPTZ   NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS catalog_ratings (
  id           UUID        PRIMARY KEY DEFAULT gen_random_uuid(),
  software_id  UUID        NOT NULL REFERENCES catalog_software(id) ON DELETE CASCADE,
  user_id      UUID        NOT NULL REFERENCES profiles(id) ON DELETE CASCADE,
  score        INTEGER     NOT NULL CHECK (score BETWEEN 1 AND 5),
  review       TEXT        CHECK (review IS NULL OR char_length(review) <= 1000),
  created_at   TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at   TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  UNIQUE (software_id, user_id)
);

CREATE TABLE IF NOT EXISTS catalog_updates (
  id           UUID        PRIMARY KEY DEFAULT gen_random_uuid(),
  software_id  UUID        REFERENCES catalog_software(id) ON DELETE CASCADE,
  kind         TEXT        NOT NULL CHECK (kind IN ('launch','price','spec','link','rating')),
  title        TEXT        NOT NULL,
  body         TEXT,
  source_url   TEXT,
  created_at   TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- ============================================================
-- Indexes
-- ============================================================
CREATE INDEX IF NOT EXISTS idx_catalog_software_category
  ON catalog_software(category_id);
CREATE INDEX IF NOT EXISTS idx_catalog_software_stars
  ON catalog_software(stars DESC NULLS LAST);
CREATE INDEX IF NOT EXISTS idx_catalog_software_rating
  ON catalog_software(rating_avg DESC NULLS LAST);
CREATE INDEX IF NOT EXISTS idx_catalog_plans_software
  ON catalog_plans(software_id);
-- UNIQUE (software_id, user_id) already serves software_id lookups.
CREATE INDEX IF NOT EXISTS idx_catalog_ratings_user
  ON catalog_ratings(user_id);
CREATE INDEX IF NOT EXISTS idx_catalog_updates_software
  ON catalog_updates(software_id);
CREATE INDEX IF NOT EXISTS idx_catalog_updates_created
  ON catalog_updates(created_at DESC);

-- ============================================================
-- Row Level Security
-- ============================================================
ALTER TABLE catalog_categories ENABLE ROW LEVEL SECURITY;
ALTER TABLE catalog_software   ENABLE ROW LEVEL SECURITY;
ALTER TABLE catalog_plans      ENABLE ROW LEVEL SECURITY;
ALTER TABLE catalog_ratings    ENABLE ROW LEVEL SECURITY;
ALTER TABLE catalog_updates    ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "Catalog categories are public" ON catalog_categories;
DROP POLICY IF EXISTS "Catalog software is public"     ON catalog_software;
DROP POLICY IF EXISTS "Catalog plans are public"        ON catalog_plans;
DROP POLICY IF EXISTS "Catalog updates are public"      ON catalog_updates;

-- Public read only. No client write policy exists, so writes use service role.
CREATE POLICY "Catalog categories are public"
  ON catalog_categories FOR SELECT TO anon, authenticated
  USING (true);
CREATE POLICY "Catalog software is public"
  ON catalog_software FOR SELECT TO anon, authenticated
  USING (true);
CREATE POLICY "Catalog plans are public"
  ON catalog_plans FOR SELECT TO anon, authenticated
  USING (true);
CREATE POLICY "Catalog updates are public"
  ON catalog_updates FOR SELECT TO anon, authenticated
  USING (true);

DROP POLICY IF EXISTS "Users read own ratings"   ON catalog_ratings;
DROP POLICY IF EXISTS "Users insert own ratings" ON catalog_ratings;
DROP POLICY IF EXISTS "Users update own ratings" ON catalog_ratings;
DROP POLICY IF EXISTS "Users delete own ratings" ON catalog_ratings;

CREATE POLICY "Users read own ratings"
  ON catalog_ratings FOR SELECT TO authenticated
  USING ((SELECT auth.uid()) = user_id);
CREATE POLICY "Users insert own ratings"
  ON catalog_ratings FOR INSERT TO authenticated
  WITH CHECK ((SELECT auth.uid()) = user_id);
CREATE POLICY "Users update own ratings"
  ON catalog_ratings FOR UPDATE TO authenticated
  USING ((SELECT auth.uid()) = user_id)
  WITH CHECK ((SELECT auth.uid()) = user_id);
CREATE POLICY "Users delete own ratings"
  ON catalog_ratings FOR DELETE TO authenticated
  USING ((SELECT auth.uid()) = user_id);

-- ============================================================
-- Triggers
-- ============================================================
DROP TRIGGER IF EXISTS handle_catalog_software_updated_at ON catalog_software;
CREATE TRIGGER handle_catalog_software_updated_at
  BEFORE UPDATE ON catalog_software
  FOR EACH ROW EXECUTE FUNCTION handle_updated_at();

DROP TRIGGER IF EXISTS handle_catalog_ratings_updated_at ON catalog_ratings;
CREATE TRIGGER handle_catalog_ratings_updated_at
  BEFORE UPDATE ON catalog_ratings
  FOR EACH ROW EXECUTE FUNCTION handle_updated_at();

-- Keep rating_avg and rating_count in sync, including a rating that moves
-- to a different software id.
-- SECURITY DEFINER: raters cannot update catalog_software directly.
CREATE OR REPLACE FUNCTION public.refresh_catalog_rating()
RETURNS TRIGGER AS $$
DECLARE
  old_target UUID;
  new_target UUID;
BEGIN
  IF TG_OP IN ('UPDATE', 'DELETE') THEN
    old_target := OLD.software_id;
  END IF;
  IF TG_OP IN ('INSERT', 'UPDATE') THEN
    new_target := NEW.software_id;
  END IF;

  IF old_target IS NOT NULL THEN
    UPDATE catalog_software
    SET rating_avg = (
          SELECT ROUND(AVG(score)::numeric, 2)
          FROM catalog_ratings
          WHERE software_id = old_target
        ),
        rating_count = (
          SELECT COUNT(*)
          FROM catalog_ratings
          WHERE software_id = old_target
        )
    WHERE id = old_target;
  END IF;

  IF new_target IS NOT NULL AND new_target IS DISTINCT FROM old_target THEN
    UPDATE catalog_software
    SET rating_avg = (
          SELECT ROUND(AVG(score)::numeric, 2)
          FROM catalog_ratings
          WHERE software_id = new_target
        ),
        rating_count = (
          SELECT COUNT(*)
          FROM catalog_ratings
          WHERE software_id = new_target
        )
    WHERE id = new_target;
  END IF;

  RETURN NULL;
END;
$$ LANGUAGE plpgsql
   SECURITY DEFINER
   SET search_path = public, pg_temp;

REVOKE EXECUTE ON FUNCTION public.refresh_catalog_rating() FROM PUBLIC, anon, authenticated, service_role;

DROP TRIGGER IF EXISTS catalog_rating_refresh ON catalog_ratings;
CREATE TRIGGER catalog_rating_refresh
  AFTER INSERT OR UPDATE OR DELETE ON catalog_ratings
  FOR EACH ROW EXECUTE FUNCTION refresh_catalog_rating();

-- ============================================================
-- Seed: catalog categories
-- ============================================================
INSERT INTO catalog_categories (slug, name) VALUES
  ('development',   'Development'),
  ('design',        'Design'),
  ('productivity',  'Productivity'),
  ('ai',            'AI'),
  ('finance',       'Finance'),
  ('communication', 'Communication'),
  ('cloud',         'Cloud & Infrastructure'),
  ('marketing',     'Marketing'),
  ('security',      'Security'),
  ('media',         'Media'),
  ('other',         'Other')
ON CONFLICT (slug) DO NOTHING;
