-- 0004_referral_growth_system/migration.sql
-- Viral Referral & Referral-Powered Boost System:
--   1. Add REFERRAL_5D to BoostPlan enum & create ReferralStatus enum
--   2. Add referral columns on users & backfill deterministic SX-XXXXXX referral codes
--   3. Create referrals attribution ledger table with anti-self-referral CHECK

-- ============================================================================
-- 1. ENUMS
-- ============================================================================

ALTER TYPE "BoostPlan" ADD VALUE IF NOT EXISTS 'REFERRAL_5D';

DO $$
BEGIN
  IF NOT EXISTS (SELECT 1 FROM pg_type WHERE typname = 'ReferralStatus') THEN
    CREATE TYPE "ReferralStatus" AS ENUM ('PENDING_PHONE', 'QUALIFIED');
  END IF;
END $$;

-- ============================================================================
-- 2. USERS TABLE ADDITIONS & REFERRAL CODE BACKFILL
-- ============================================================================

ALTER TABLE "users"
  ADD COLUMN IF NOT EXISTS "referral_code" TEXT,
  ADD COLUMN IF NOT EXISTS "referred_by_user_id" UUID,
  ADD COLUMN IF NOT EXISTS "monthly_ad_limit_base" INTEGER NOT NULL DEFAULT 20,
  ADD COLUMN IF NOT EXISTS "referral_bonus_ads_per_month" INTEGER NOT NULL DEFAULT 0,
  ADD COLUMN IF NOT EXISTS "referral_bonus_ads_expires_at" TIMESTAMPTZ(6),
  ADD COLUMN IF NOT EXISTS "referral_boost_credits_total" INTEGER NOT NULL DEFAULT 0,
  ADD COLUMN IF NOT EXISTS "referral_boost_credits_used" INTEGER NOT NULL DEFAULT 0;

-- Backfill collision-free SX-XXXXXX codes for all existing users using md5(id::text)
UPDATE "users"
SET "referral_code" = 'SX-' || UPPER(SUBSTRING(md5(CAST("id" AS TEXT)) FROM 1 FOR 6))
WHERE "referral_code" IS NULL;

CREATE UNIQUE INDEX IF NOT EXISTS "users_referral_code_key" ON "users"("referral_code");
CREATE INDEX IF NOT EXISTS "users_referred_by_user_id_idx" ON "users"("referred_by_user_id");

DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM pg_constraint WHERE conname = 'users_referred_by_user_id_fkey'
  ) THEN
    ALTER TABLE "users"
      ADD CONSTRAINT "users_referred_by_user_id_fkey"
      FOREIGN KEY ("referred_by_user_id") REFERENCES "users"("id")
      ON DELETE SET NULL ON UPDATE CASCADE;
  END IF;
END $$;

-- ============================================================================
-- 3. REFERRALS ATTRIBUTION TABLE
-- ============================================================================

CREATE TABLE IF NOT EXISTS "referrals" (
    "id" UUID NOT NULL DEFAULT gen_random_uuid(),
    "referrer_user_id" UUID NOT NULL,
    "invitee_user_id" UUID NOT NULL,
    "referral_code_used" TEXT NOT NULL,
    "status" "ReferralStatus" NOT NULL DEFAULT 'PENDING_PHONE',
    "qualified_at" TIMESTAMPTZ(6),
    "created_at" TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "referrals_pkey" PRIMARY KEY ("id"),
    CONSTRAINT "chk_referrals_no_self_referral" CHECK ("referrer_user_id" <> "invitee_user_id")
);

CREATE UNIQUE INDEX IF NOT EXISTS "referrals_invitee_user_id_key" ON "referrals"("invitee_user_id");
CREATE INDEX IF NOT EXISTS "referrals_referrer_user_id_status_qualified_at_idx" ON "referrals"("referrer_user_id", "status", "qualified_at" DESC);
CREATE INDEX IF NOT EXISTS "referrals_referral_code_used_idx" ON "referrals"("referral_code_used");

DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM pg_constraint WHERE conname = 'referrals_referrer_user_id_fkey'
  ) THEN
    ALTER TABLE "referrals"
      ADD CONSTRAINT "referrals_referrer_user_id_fkey"
      FOREIGN KEY ("referrer_user_id") REFERENCES "users"("id")
      ON DELETE CASCADE ON UPDATE CASCADE;
  END IF;

  IF NOT EXISTS (
    SELECT 1 FROM pg_constraint WHERE conname = 'referrals_invitee_user_id_fkey'
  ) THEN
    ALTER TABLE "referrals"
      ADD CONSTRAINT "referrals_invitee_user_id_fkey"
      FOREIGN KEY ("invitee_user_id") REFERENCES "users"("id")
      ON DELETE CASCADE ON UPDATE CASCADE;
  END IF;
END $$;

