-- 0003_p4_platform/migration.sql
-- Phase 4 Platform Additive Schema Extension (P4-DB-01):
--   1. PublicApiKeyTier & PartnerType enums
--   2. public_api_keys (third-party public REST API developer keys & rate tiers)
--   3. partner_bookings (movers, vehicle inspection & property legal check orders)
--   4. reservation_holds (compliance-gated protected reservation / token hold ledger)

-- ============================================================================
-- 1. ENUMS
-- ============================================================================

DO $$
BEGIN
  IF NOT EXISTS (SELECT 1 FROM pg_type WHERE typname = 'PublicApiKeyTier') THEN
    CREATE TYPE "PublicApiKeyTier" AS ENUM ('SANDBOX', 'STARTER', 'PARTNER');
  END IF;
END $$;

DO $$
BEGIN
  IF NOT EXISTS (SELECT 1 FROM pg_type WHERE typname = 'PartnerType') THEN
    CREATE TYPE "PartnerType" AS ENUM ('MOVERS', 'VEHICLE_INSPECTION', 'PROPERTY_LEGAL_CHECK');
  END IF;
END $$;

-- ============================================================================
-- 2. TABLES
-- ============================================================================

CREATE TABLE IF NOT EXISTS "public_api_keys" (
    "id" UUID NOT NULL DEFAULT gen_random_uuid(),
    "owner_user_id" UUID NOT NULL,
    "name" TEXT NOT NULL,
    "key_prefix" TEXT NOT NULL,
    "key_hash" TEXT NOT NULL,
    "tier" "PublicApiKeyTier" NOT NULL DEFAULT 'SANDBOX',
    "rate_limit_per_min" INTEGER NOT NULL DEFAULT 60,
    "scopes" TEXT[] NOT NULL DEFAULT ARRAY['listings:read', 'market:read']::TEXT[],
    "revoked_at" TIMESTAMPTZ(6),
    "last_used_at" TIMESTAMPTZ(6),
    "created_at" TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "public_api_keys_pkey" PRIMARY KEY ("id"),
    CONSTRAINT "chk_public_api_keys_rate_limit_pos" CHECK ("rate_limit_per_min" > 0)
);

CREATE TABLE IF NOT EXISTS "partner_bookings" (
    "id" UUID NOT NULL DEFAULT gen_random_uuid(),
    "listing_id" UUID NOT NULL,
    "requester_user_id" UUID NOT NULL,
    "partner_type" "PartnerType" NOT NULL,
    "provider_code" TEXT NOT NULL,
    "provider_booking_ref" TEXT,
    "status" TEXT NOT NULL DEFAULT 'REQUESTED',
    "quoted_amount_inr" INTEGER,
    "sla_due_at" TIMESTAMPTZ(6),
    "inspection_badge_issued" BOOLEAN NOT NULL DEFAULT false,
    "report_summary_json" JSONB,
    "created_at" TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "partner_bookings_pkey" PRIMARY KEY ("id"),
    CONSTRAINT "chk_partner_bookings_quoted_amount_nonneg" CHECK ("quoted_amount_inr" IS NULL OR "quoted_amount_inr" >= 0)
);

CREATE TABLE IF NOT EXISTS "reservation_holds" (
    "id" UUID NOT NULL DEFAULT gen_random_uuid(),
    "listing_id" UUID NOT NULL,
    "conversation_id" UUID,
    "buyer_id" UUID NOT NULL,
    "seller_id" UUID NOT NULL,
    "amount_inr" INTEGER NOT NULL,
    "status" TEXT NOT NULL DEFAULT 'PENDING',
    "provider_order_id" TEXT,
    "provider_event_id" TEXT,
    "expires_at" TIMESTAMPTZ(6) NOT NULL,
    "released_at" TIMESTAMPTZ(6),
    "refunded_at" TIMESTAMPTZ(6),
    "created_at" TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "reservation_holds_pkey" PRIMARY KEY ("id"),
    CONSTRAINT "chk_reservation_holds_amount_pos" CHECK ("amount_inr" > 0),
    CONSTRAINT "chk_reservation_holds_distinct_parties" CHECK ("buyer_id" <> "seller_id")
);

-- ============================================================================
-- 3. UNIQUE & PERFORMANCE INDEXES
-- ============================================================================

CREATE UNIQUE INDEX IF NOT EXISTS "public_api_keys_key_hash_key" ON "public_api_keys"("key_hash");
CREATE INDEX IF NOT EXISTS "public_api_keys_owner_user_id_revoked_at_idx" ON "public_api_keys"("owner_user_id", "revoked_at");
CREATE INDEX IF NOT EXISTS "public_api_keys_tier_idx" ON "public_api_keys"("tier");

CREATE INDEX IF NOT EXISTS "partner_bookings_listing_id_partner_type_status_idx" ON "partner_bookings"("listing_id", "partner_type", "status");
CREATE INDEX IF NOT EXISTS "partner_bookings_requester_user_id_created_at_idx" ON "partner_bookings"("requester_user_id", "created_at" DESC);
CREATE INDEX IF NOT EXISTS "partner_bookings_provider_code_provider_booking_ref_idx" ON "partner_bookings"("provider_code", "provider_booking_ref");
CREATE INDEX IF NOT EXISTS "partner_bookings_status_sla_due_at_idx" ON "partner_bookings"("status", "sla_due_at");

CREATE UNIQUE INDEX IF NOT EXISTS "reservation_holds_provider_event_id_key" ON "reservation_holds"("provider_event_id");
CREATE INDEX IF NOT EXISTS "reservation_holds_listing_id_status_idx" ON "reservation_holds"("listing_id", "status");
CREATE INDEX IF NOT EXISTS "reservation_holds_conversation_id_idx" ON "reservation_holds"("conversation_id");
CREATE INDEX IF NOT EXISTS "reservation_holds_buyer_id_created_at_idx" ON "reservation_holds"("buyer_id", "created_at" DESC);
CREATE INDEX IF NOT EXISTS "reservation_holds_seller_id_created_at_idx" ON "reservation_holds"("seller_id", "created_at" DESC);
CREATE INDEX IF NOT EXISTS "reservation_holds_status_expires_at_idx" ON "reservation_holds"("status", "expires_at");

-- ============================================================================
-- 4. FOREIGN KEY CONSTRAINTS
-- ============================================================================

ALTER TABLE "public_api_keys"
  ADD CONSTRAINT "public_api_keys_owner_user_id_fkey"
  FOREIGN KEY ("owner_user_id") REFERENCES "users"("id") ON DELETE CASCADE ON UPDATE CASCADE;

ALTER TABLE "partner_bookings"
  ADD CONSTRAINT "partner_bookings_listing_id_fkey"
  FOREIGN KEY ("listing_id") REFERENCES "listings"("id") ON DELETE CASCADE ON UPDATE CASCADE;

ALTER TABLE "partner_bookings"
  ADD CONSTRAINT "partner_bookings_requester_user_id_fkey"
  FOREIGN KEY ("requester_user_id") REFERENCES "users"("id") ON DELETE CASCADE ON UPDATE CASCADE;

ALTER TABLE "reservation_holds"
  ADD CONSTRAINT "reservation_holds_listing_id_fkey"
  FOREIGN KEY ("listing_id") REFERENCES "listings"("id") ON DELETE CASCADE ON UPDATE CASCADE;

ALTER TABLE "reservation_holds"
  ADD CONSTRAINT "reservation_holds_conversation_id_fkey"
  FOREIGN KEY ("conversation_id") REFERENCES "conversations"("id") ON DELETE SET NULL ON UPDATE CASCADE;

ALTER TABLE "reservation_holds"
  ADD CONSTRAINT "reservation_holds_buyer_id_fkey"
  FOREIGN KEY ("buyer_id") REFERENCES "users"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

ALTER TABLE "reservation_holds"
  ADD CONSTRAINT "reservation_holds_seller_id_fkey"
  FOREIGN KEY ("seller_id") REFERENCES "users"("id") ON DELETE RESTRICT ON UPDATE CASCADE;
