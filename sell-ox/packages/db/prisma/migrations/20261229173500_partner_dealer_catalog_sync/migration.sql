-- 20261229173500_partner_dealer_catalog_sync/migration.sql
-- Legal Dealer Discovery & Authorized Catalog Sync Portal:
--   1. Create DealerLeadSource, DealerLeadStage, and DealerCatalogSourceType enums
--   2. Create dealer_leads, dealer_catalog_sources, and dealer_catalog_item_maps tables
--   3. Create indexes and foreign key constraints idempotently

-- ============================================================================
-- 1. ENUMS
-- ============================================================================

DO $$
BEGIN
  CREATE TYPE "DealerLeadSource" AS ENUM ('OSM', 'GOOGLE_PLACES', 'MANUAL');
EXCEPTION
  WHEN duplicate_object THEN NULL;
END $$;

DO $$
BEGIN
  CREATE TYPE "DealerLeadStage" AS ENUM ('DISCOVERED', 'CONTACTED', 'CONSENTED', 'LIVE_SYNCING', 'REJECTED');
EXCEPTION
  WHEN duplicate_object THEN NULL;
END $$;

DO $$
BEGIN
  CREATE TYPE "DealerCatalogSourceType" AS ENUM ('GOOGLE_SHEET', 'CSV', 'WHATSAPP_BATCH', 'OWN_WEBSITE_FEED', 'API_PUSH');
EXCEPTION
  WHEN duplicate_object THEN NULL;
END $$;

-- ============================================================================
-- 2. DEALER LEADS
-- ============================================================================

CREATE TABLE IF NOT EXISTS "dealer_leads" (
    "id" UUID NOT NULL DEFAULT gen_random_uuid(),
    "district" TEXT NOT NULL,
    "state" TEXT NOT NULL DEFAULT 'Kerala',
    "name" TEXT NOT NULL,
    "locality" TEXT,
    "address" TEXT,
    "lat" DOUBLE PRECISION,
    "lng" DOUBLE PRECISION,
    "phone" TEXT,
    "website_url" TEXT,
    "source" "DealerLeadSource" NOT NULL DEFAULT 'OSM',
    "external_ref" TEXT NOT NULL,
    "stage" "DealerLeadStage" NOT NULL DEFAULT 'DISCOVERED',
    "linked_user_id" UUID,
    "notes" TEXT,
    "created_at" TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "dealer_leads_pkey" PRIMARY KEY ("id")
);

CREATE UNIQUE INDEX IF NOT EXISTS "dealer_leads_external_ref_key"
  ON "dealer_leads"("external_ref");

CREATE INDEX IF NOT EXISTS "dealer_leads_district_stage_idx"
  ON "dealer_leads"("district", "stage");

-- ============================================================================
-- 3. DEALER CATALOG SOURCES
-- ============================================================================

CREATE TABLE IF NOT EXISTS "dealer_catalog_sources" (
    "id" UUID NOT NULL DEFAULT gen_random_uuid(),
    "dealer_user_id" UUID NOT NULL,
    "dealer_lead_id" UUID,
    "name" TEXT NOT NULL,
    "source_type" "DealerCatalogSourceType" NOT NULL,
    "source_url" TEXT,
    "consent_accepted_at" TIMESTAMPTZ(6) NOT NULL,
    "consent_ip" TEXT,
    "sync_interval_hours" INTEGER NOT NULL DEFAULT 24,
    "last_synced_at" TIMESTAMPTZ(6),
    "last_sync_status" TEXT,
    "last_sync_summary" JSONB,
    "active_cars_count" INTEGER NOT NULL DEFAULT 0,
    "enabled" BOOLEAN NOT NULL DEFAULT true,
    "created_at" TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "dealer_catalog_sources_pkey" PRIMARY KEY ("id")
);

CREATE INDEX IF NOT EXISTS "dealer_catalog_sources_dealer_user_id_idx"
  ON "dealer_catalog_sources"("dealer_user_id");

-- ============================================================================
-- 4. DEALER CATALOG ITEM MAPS
-- ============================================================================

CREATE TABLE IF NOT EXISTS "dealer_catalog_item_maps" (
    "id" UUID NOT NULL DEFAULT gen_random_uuid(),
    "source_id" UUID NOT NULL,
    "external_sku" TEXT NOT NULL,
    "listing_id" UUID NOT NULL,
    "last_hash" TEXT NOT NULL,
    "status" TEXT NOT NULL DEFAULT 'ACTIVE',
    "created_at" TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "dealer_catalog_item_maps_pkey" PRIMARY KEY ("id")
);

CREATE UNIQUE INDEX IF NOT EXISTS "dealer_catalog_item_maps_source_id_external_sku_key"
  ON "dealer_catalog_item_maps"("source_id", "external_sku");

CREATE INDEX IF NOT EXISTS "dealer_catalog_item_maps_listing_id_idx"
  ON "dealer_catalog_item_maps"("listing_id");

DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM pg_constraint WHERE conname = 'dealer_catalog_item_maps_source_id_fkey'
  ) THEN
    ALTER TABLE "dealer_catalog_item_maps"
      ADD CONSTRAINT "dealer_catalog_item_maps_source_id_fkey"
      FOREIGN KEY ("source_id") REFERENCES "dealer_catalog_sources"("id")
      ON DELETE CASCADE ON UPDATE CASCADE;
  END IF;
END $$;
