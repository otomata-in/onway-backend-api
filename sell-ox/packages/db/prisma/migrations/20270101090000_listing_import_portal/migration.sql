-- 20270101090000_listing_import_portal/migration.sql
-- Staff-only listing import batches, rows and audit log (docs/16_LISTING_IMPORT_PORTAL.md, DEC-002)

-- CreateEnum
CREATE TYPE "ListingImportOrigin" AS ENUM ('FACEBOOK_MARKETPLACE', 'OLX', 'WHATSAPP', 'OWN_WEBSITE', 'OTHER');

-- CreateEnum
CREATE TYPE "ListingImportPermission" AS ENUM ('SELLER_DIRECT', 'DEALER_CATALOG', 'LICENSED_FEED');

-- CreateEnum
CREATE TYPE "ListingImportBatchStatus" AS ENUM ('OPEN', 'UNDONE');

-- CreateEnum
CREATE TYPE "ListingImportItemStatus" AS ENUM ('NEEDS_FIX', 'READY', 'REJECTED', 'APPROVED', 'APPLIED', 'PUBLISHED', 'UNDONE');

-- CreateEnum
CREATE TYPE "ListingImportOperation" AS ENUM ('CREATE', 'UPDATE');

-- CreateTable
CREATE TABLE "listing_import_batches" (
    "id" UUID NOT NULL,
    "name" TEXT NOT NULL,
    "origin" "ListingImportOrigin" NOT NULL,
    "permission" "ListingImportPermission" NOT NULL,
    "permission_note" TEXT NOT NULL,
    "staff_may_publish" BOOLEAN NOT NULL DEFAULT false,
    "status" "ListingImportBatchStatus" NOT NULL DEFAULT 'OPEN',
    "created_by_id" UUID NOT NULL,
    "created_at" TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "listing_import_batches_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "listing_import_items" (
    "id" UUID NOT NULL,
    "batch_id" UUID NOT NULL,
    "row_number" INTEGER NOT NULL,
    "external_ref" TEXT NOT NULL,
    "status" "ListingImportItemStatus" NOT NULL DEFAULT 'NEEDS_FIX',
    "operation" "ListingImportOperation" NOT NULL DEFAULT 'CREATE',
    "row" JSONB NOT NULL,
    "issues" JSONB NOT NULL DEFAULT '[]',
    "seller_id" UUID,
    "seller_phone" TEXT,
    "listing_id" UUID,
    "before_snapshot" JSONB,
    "after_snapshot" JSONB,
    "last_error" TEXT,
    "version" INTEGER NOT NULL DEFAULT 1,
    "created_at" TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "listing_import_items_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "listing_import_events" (
    "id" UUID NOT NULL,
    "batch_id" UUID NOT NULL,
    "actor_id" UUID NOT NULL,
    "action" TEXT NOT NULL,
    "details" JSONB NOT NULL DEFAULT '{}',
    "created_at" TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "listing_import_events_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE INDEX "listing_import_batches_created_at_idx" ON "listing_import_batches"("created_at" DESC);

-- CreateIndex
CREATE INDEX "listing_import_items_seller_id_external_ref_idx" ON "listing_import_items"("seller_id", "external_ref");

-- CreateIndex
CREATE INDEX "listing_import_items_listing_id_idx" ON "listing_import_items"("listing_id");

-- CreateIndex
CREATE UNIQUE INDEX "listing_import_items_batch_id_row_number_key" ON "listing_import_items"("batch_id", "row_number");

-- CreateIndex
CREATE INDEX "listing_import_events_batch_id_created_at_idx" ON "listing_import_events"("batch_id", "created_at" DESC);

-- AddForeignKey
ALTER TABLE "listing_import_items" ADD CONSTRAINT "listing_import_items_batch_id_fkey" FOREIGN KEY ("batch_id") REFERENCES "listing_import_batches"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "listing_import_events" ADD CONSTRAINT "listing_import_events_batch_id_fkey" FOREIGN KEY ("batch_id") REFERENCES "listing_import_batches"("id") ON DELETE CASCADE ON UPDATE CASCADE;

