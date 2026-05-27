-- Users
CREATE TABLE IF NOT EXISTS users (
  id SERIAL PRIMARY KEY,
  name TEXT,
  email TEXT UNIQUE NOT NULL,
  password TEXT NOT NULL,
  subscription_status TEXT DEFAULT 'free',
  plan_expiry TIMESTAMP NULL,
  created_at TIMESTAMP DEFAULT NOW()
);

CREATE EXTENSION IF NOT EXISTS pgcrypto;

-- Grants
CREATE TABLE IF NOT EXISTS grants (
  id SERIAL PRIMARY KEY,
  grant_id TEXT UNIQUE NOT NULL DEFAULT ('GNT-' || replace(gen_random_uuid()::text, '-', '')),
  grant_name TEXT NOT NULL,
  organization_type TEXT,
  eligible_for TEXT,
  funding_amount_min NUMERIC(14,2),
  funding_amount_max NUMERIC(14,2),
  funding_amount_fixed NUMERIC(14,2),
  currency TEXT NOT NULL DEFAULT 'USD',
  category TEXT NOT NULL,
  subcategory TEXT,
  keywords_tags JSONB NOT NULL DEFAULT '[]'::jsonb,
  funding_interests JSONB NOT NULL DEFAULT '[]'::jsonb,
  description_short TEXT,
  description_detailed TEXT,
  eligibility_criteria JSONB NOT NULL DEFAULT '[]'::jsonb,
  location_label TEXT,
  location_country TEXT,
  location_state TEXT,
  location_global BOOLEAN NOT NULL DEFAULT FALSE,
  featured BOOLEAN NOT NULL DEFAULT FALSE,
  is_active BOOLEAN NOT NULL DEFAULT TRUE,
  recommendation_boost NUMERIC(5,2) NOT NULL DEFAULT 0,
  application_start_date DATE,
  application_deadline DATE,
  source_link TEXT NOT NULL,
  created_at TIMESTAMP DEFAULT NOW(),
  updated_at TIMESTAMP DEFAULT NOW()
);

-- Backfill / compatibility for older grants tables already created before the schema update
ALTER TABLE IF EXISTS grants ADD COLUMN IF NOT EXISTS grant_id TEXT;
ALTER TABLE IF EXISTS grants ADD COLUMN IF NOT EXISTS grant_name TEXT;
ALTER TABLE IF EXISTS grants ADD COLUMN IF NOT EXISTS organization_type TEXT;
ALTER TABLE IF EXISTS grants ADD COLUMN IF NOT EXISTS eligible_for TEXT;
ALTER TABLE IF EXISTS grants ADD COLUMN IF NOT EXISTS funding_amount_min NUMERIC(14,2);
ALTER TABLE IF EXISTS grants ADD COLUMN IF NOT EXISTS funding_amount_max NUMERIC(14,2);
ALTER TABLE IF EXISTS grants ADD COLUMN IF NOT EXISTS funding_amount_fixed NUMERIC(14,2);
ALTER TABLE IF EXISTS grants ADD COLUMN IF NOT EXISTS currency TEXT;
ALTER TABLE IF EXISTS grants ADD COLUMN IF NOT EXISTS subcategory TEXT;
ALTER TABLE IF EXISTS grants ADD COLUMN IF NOT EXISTS keywords_tags JSONB;
ALTER TABLE IF EXISTS grants ADD COLUMN IF NOT EXISTS funding_interests JSONB;
ALTER TABLE IF EXISTS grants ADD COLUMN IF NOT EXISTS description_short TEXT;
ALTER TABLE IF EXISTS grants ADD COLUMN IF NOT EXISTS description_detailed TEXT;
ALTER TABLE IF EXISTS grants ADD COLUMN IF NOT EXISTS eligibility_criteria JSONB;
ALTER TABLE IF EXISTS grants ADD COLUMN IF NOT EXISTS location_label TEXT;
ALTER TABLE IF EXISTS grants ADD COLUMN IF NOT EXISTS location_country TEXT;
ALTER TABLE IF EXISTS grants ADD COLUMN IF NOT EXISTS location_state TEXT;
ALTER TABLE IF EXISTS grants ADD COLUMN IF NOT EXISTS location_global BOOLEAN;
ALTER TABLE IF EXISTS grants ADD COLUMN IF NOT EXISTS featured BOOLEAN;
ALTER TABLE IF EXISTS grants ADD COLUMN IF NOT EXISTS is_active BOOLEAN;
ALTER TABLE IF EXISTS grants ADD COLUMN IF NOT EXISTS recommendation_boost NUMERIC(5,2);
ALTER TABLE IF EXISTS grants ADD COLUMN IF NOT EXISTS application_start_date DATE;
ALTER TABLE IF EXISTS grants ADD COLUMN IF NOT EXISTS application_deadline DATE;
ALTER TABLE IF EXISTS grants ADD COLUMN IF NOT EXISTS updated_at TIMESTAMP DEFAULT NOW();

ALTER TABLE IF EXISTS grants ALTER COLUMN name DROP NOT NULL;

DO $$
BEGIN
  IF EXISTS (
    SELECT 1
    FROM information_schema.columns
    WHERE table_name = 'grants' AND column_name = 'name'
  ) THEN
    UPDATE grants
    SET grant_name = COALESCE(grant_name, name)
    WHERE grant_name IS NULL;
  END IF;

  IF EXISTS (
    SELECT 1
    FROM information_schema.columns
    WHERE table_name = 'grants' AND column_name = 'amount'
  ) THEN
    UPDATE grants
    SET funding_amount_fixed = COALESCE(funding_amount_fixed, NULLIF(amount, '')::numeric)
    WHERE funding_amount_fixed IS NULL;
  END IF;

  IF EXISTS (
    SELECT 1
    FROM information_schema.columns
    WHERE table_name = 'grants' AND column_name = 'description'
  ) THEN
    UPDATE grants
    SET description_detailed = COALESCE(description_detailed, description)
    WHERE description_detailed IS NULL;
  END IF;

  IF EXISTS (
    SELECT 1
    FROM information_schema.columns
    WHERE table_name = 'grants' AND column_name = 'deadline'
  ) THEN
    UPDATE grants
    SET application_deadline = COALESCE(application_deadline, deadline)
    WHERE application_deadline IS NULL;
  END IF;

  IF EXISTS (
    SELECT 1
    FROM information_schema.columns
    WHERE table_name = 'grants' AND column_name = 'eligibility'
  ) THEN
    UPDATE grants
    SET eligibility_criteria = COALESCE(eligibility_criteria, to_jsonb(string_to_array(COALESCE(eligibility, ''), E'\n')))
    WHERE eligibility_criteria IS NULL;
  END IF;

  IF EXISTS (
    SELECT 1
    FROM information_schema.columns
    WHERE table_name = 'grants' AND column_name = 'location'
  ) THEN
    UPDATE grants
    SET location_country = COALESCE(location_country, location)
    WHERE location_country IS NULL;
  END IF;
END $$;

UPDATE grants
SET grant_id = COALESCE(grant_id, 'GNT-' || replace(gen_random_uuid()::text, '-', ''))
WHERE grant_id IS NULL;

ALTER TABLE IF EXISTS grants ALTER COLUMN grant_id SET DEFAULT ('GNT-' || replace(gen_random_uuid()::text, '-', ''));
ALTER TABLE IF EXISTS grants ALTER COLUMN currency SET DEFAULT 'USD';
ALTER TABLE IF EXISTS grants ALTER COLUMN eligibility_criteria SET DEFAULT '[]'::jsonb;
ALTER TABLE IF EXISTS grants ALTER COLUMN keywords_tags SET DEFAULT '[]'::jsonb;
ALTER TABLE IF EXISTS grants ALTER COLUMN funding_interests SET DEFAULT '[]'::jsonb;
ALTER TABLE IF EXISTS grants ALTER COLUMN location_global SET DEFAULT FALSE;
ALTER TABLE IF EXISTS grants ALTER COLUMN featured SET DEFAULT FALSE;
ALTER TABLE IF EXISTS grants ALTER COLUMN is_active SET DEFAULT TRUE;
ALTER TABLE IF EXISTS grants ALTER COLUMN recommendation_boost SET DEFAULT 0;

-- --------------------------------------------------------
-- NEW: SINGLE ROW CACHE TABLE FOR INSTANT STATS
-- --------------------------------------------------------
CREATE TABLE IF NOT EXISTS grant_stats_cache (
  id INT PRIMARY KEY DEFAULT 1,
  total_grants INT DEFAULT 0,
  median_award NUMERIC(14,2) DEFAULT 0,
  updated_today INT DEFAULT 0,
  categories JSONB DEFAULT '[]'::jsonb,
  closing_soon JSONB DEFAULT '[]'::jsonb,
  last_refreshed TIMESTAMP DEFAULT NOW()
);

-- Ensure there is always exactly one row ready to be overwritten
INSERT INTO grant_stats_cache (id)
SELECT 1 
WHERE NOT EXISTS (SELECT 1 FROM grant_stats_cache WHERE id = 1);

UPDATE grants SET keywords_tags = '[]'::jsonb WHERE keywords_tags IS NULL;
UPDATE grants SET funding_interests = '[]'::jsonb WHERE funding_interests IS NULL;
UPDATE grants SET featured = FALSE WHERE featured IS NULL;
UPDATE grants SET is_active = TRUE WHERE is_active IS NULL;
UPDATE grants SET recommendation_boost = 0 WHERE recommendation_boost IS NULL;

CREATE INDEX IF NOT EXISTS grants_grant_id_idx ON grants (grant_id);
CREATE INDEX IF NOT EXISTS grants_category_idx ON grants (category);
CREATE INDEX IF NOT EXISTS grants_subcategory_idx ON grants (subcategory);
CREATE INDEX IF NOT EXISTS grants_organization_type_idx ON grants (organization_type);
CREATE INDEX IF NOT EXISTS grants_is_active_idx ON grants (is_active);
CREATE INDEX IF NOT EXISTS grants_featured_idx ON grants (featured);
CREATE INDEX IF NOT EXISTS grants_application_deadline_idx ON grants (application_deadline);

-- Payments
CREATE TABLE IF NOT EXISTS payments (
  id SERIAL PRIMARY KEY,
  user_id INTEGER REFERENCES users(id),
  payment_id TEXT,
  status TEXT,
  plan TEXT,
  created_at TIMESTAMP DEFAULT NOW()
);

-- Leads
CREATE TABLE IF NOT EXISTS leads (
  id SERIAL PRIMARY KEY,
  email TEXT,
  created_at TIMESTAMP DEFAULT NOW()
);

-- Password reset tokens
CREATE TABLE IF NOT EXISTS password_reset_tokens (
  id SERIAL PRIMARY KEY,
  user_id INTEGER REFERENCES users(id) ON DELETE CASCADE,
  token_hash TEXT,
  otp_code_hash TEXT,
  reset_session_hash TEXT,
  expires_at TIMESTAMP NOT NULL,
  used_at TIMESTAMP NULL,
  verified_at TIMESTAMP NULL,
  created_at TIMESTAMP DEFAULT NOW()
);


-- Backfill/upgrade for existing password_reset_tokens table
ALTER TABLE IF EXISTS password_reset_tokens ADD COLUMN IF NOT EXISTS otp_code_hash TEXT;
ALTER TABLE IF EXISTS password_reset_tokens ADD COLUMN IF NOT EXISTS reset_session_hash TEXT;
ALTER TABLE IF EXISTS password_reset_tokens ADD COLUMN IF NOT EXISTS verified_at TIMESTAMP NULL;
ALTER TABLE IF EXISTS password_reset_tokens ALTER COLUMN token_hash DROP NOT NULL;

-- Create indexes (after ensuring columns exist)
CREATE INDEX IF NOT EXISTS prt_user_id_idx ON password_reset_tokens (user_id);
CREATE INDEX IF NOT EXISTS prt_token_hash_idx ON password_reset_tokens (token_hash);
CREATE INDEX IF NOT EXISTS prt_otp_code_hash_idx ON password_reset_tokens (otp_code_hash);
CREATE INDEX IF NOT EXISTS prt_reset_session_hash_idx ON password_reset_tokens (reset_session_hash);
CREATE INDEX IF NOT EXISTS prt_expires_at_idx ON password_reset_tokens (expires_at);
