-- 20261229121500_moderation_suspension_strikes/migration.sql
-- Inappropriate Ad Suspension (Single vs. Multi-Reporter), Per-User Hidden Listings,
-- User Strikes Ledger, and System Auto-Quarantine ModerationActions.

-- ============================================================================
-- 1. LISTINGS QUARANTINE METADATA
-- ============================================================================

ALTER TABLE "listings"
  ADD COLUMN IF NOT EXISTS "quarantined_at" TIMESTAMPTZ(6),
  ADD COLUMN IF NOT EXISTS "quarantine_reason" TEXT;

-- ============================================================================
-- 2. MODERATION ACTIONS: ALLOW NULL MODERATOR FOR SYSTEM AUTO-QUARANTINE
-- ============================================================================

ALTER TABLE "moderation_actions"
  ALTER COLUMN "moderator_id" DROP NOT NULL;

-- ============================================================================
-- 3. HIDDEN LISTINGS (PER-REPORTER IMMEDIATE HIDE)
-- ============================================================================

CREATE TABLE IF NOT EXISTS "hidden_listings" (
    "user_id" UUID NOT NULL,
    "listing_id" UUID NOT NULL,
    "reason" TEXT,
    "created_at" TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "hidden_listings_pkey" PRIMARY KEY ("user_id", "listing_id")
);

CREATE INDEX IF NOT EXISTS "hidden_listings_listing_id_idx"
  ON "hidden_listings"("listing_id");

DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM pg_constraint WHERE conname = 'hidden_listings_user_id_fkey'
  ) THEN
    ALTER TABLE "hidden_listings"
      ADD CONSTRAINT "hidden_listings_user_id_fkey"
      FOREIGN KEY ("user_id") REFERENCES "users"("id")
      ON DELETE CASCADE ON UPDATE CASCADE;
  END IF;

  IF NOT EXISTS (
    SELECT 1 FROM pg_constraint WHERE conname = 'hidden_listings_listing_id_fkey'
  ) THEN
    ALTER TABLE "hidden_listings"
      ADD CONSTRAINT "hidden_listings_listing_id_fkey"
      FOREIGN KEY ("listing_id") REFERENCES "listings"("id")
      ON DELETE CASCADE ON UPDATE CASCADE;
  END IF;
END $$;

-- ============================================================================
-- 4. USER STRIKES (60-DAY ROLLING POLICY STRIKE LEDGER)
-- ============================================================================

CREATE TABLE IF NOT EXISTS "user_strikes" (
    "id" UUID NOT NULL DEFAULT gen_random_uuid(),
    "user_id" UUID NOT NULL,
    "listing_id" UUID,
    "moderation_action_id" UUID,
    "reason_code" TEXT NOT NULL,
    "severity" TEXT NOT NULL DEFAULT 'STANDARD',
    "expires_at" TIMESTAMPTZ(6) NOT NULL,
    "created_at" TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "user_strikes_pkey" PRIMARY KEY ("id")
);

CREATE INDEX IF NOT EXISTS "user_strikes_user_id_expires_at_idx"
  ON "user_strikes"("user_id", "expires_at");

DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM pg_constraint WHERE conname = 'user_strikes_user_id_fkey'
  ) THEN
    ALTER TABLE "user_strikes"
      ADD CONSTRAINT "user_strikes_user_id_fkey"
      FOREIGN KEY ("user_id") REFERENCES "users"("id")
      ON DELETE CASCADE ON UPDATE CASCADE;
  END IF;
END $$;
