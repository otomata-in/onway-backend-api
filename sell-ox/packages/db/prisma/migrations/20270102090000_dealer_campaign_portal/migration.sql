-- 20270102090000_dealer_campaign_portal/migration.sql
-- Dealer invite campaign: statuses, call history, files, sheet imports and team (docs/17_DEALER_CAMPAIGN_PORTAL.md, DEC-003)

-- CreateEnum
CREATE TYPE "DealerCatalogStatus" AS ENUM ('NOT_ASKED', 'ASKED', 'RECEIVED');

-- AlterEnum
ALTER TYPE "DealerLeadSource" ADD VALUE 'SHEET';

-- AlterEnum
-- This migration adds more than one value to an enum.
-- With PostgreSQL versions 11 and earlier, this is not possible
-- in a single migration. This can be worked around by creating
-- multiple migrations, each migration adding only one value to
-- the enum.


ALTER TYPE "DealerLeadStage" ADD VALUE 'NO_ANSWER';
ALTER TYPE "DealerLeadStage" ADD VALUE 'CALLBACK_WAITING';
ALTER TYPE "DealerLeadStage" ADD VALUE 'IN_PROGRESS';
ALTER TYPE "DealerLeadStage" ADD VALUE 'WRONG_NUMBER';

-- AlterTable
ALTER TABLE "dealer_leads" ADD COLUMN     "alt_phones" TEXT[] DEFAULT ARRAY[]::TEXT[],
ADD COLUMN     "assignee_id" UUID,
ADD COLUMN     "callback_at" TIMESTAMPTZ(6),
ADD COLUMN     "catalog_status" "DealerCatalogStatus" NOT NULL DEFAULT 'NOT_ASKED',
ADD COLUMN     "email" TEXT,
ADD COLUMN     "import_id" UUID,
ADD COLUMN     "last_contacted_at" TIMESTAMPTZ(6),
ADD COLUMN     "sheet_data" JSONB,
ADD COLUMN     "version" INTEGER NOT NULL DEFAULT 1,
ADD COLUMN     "whatsapp" TEXT;

-- CreateTable
CREATE TABLE "dealer_team_members" (
    "id" UUID NOT NULL,
    "name" TEXT NOT NULL,
    "phone_e164" TEXT NOT NULL,
    "active" BOOLEAN NOT NULL DEFAULT true,
    "created_at" TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "dealer_team_members_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "dealer_lead_imports" (
    "id" UUID NOT NULL,
    "file_name" TEXT NOT NULL,
    "created_by_id" UUID,
    "created_by_name" TEXT NOT NULL,
    "created_count" INTEGER NOT NULL DEFAULT 0,
    "updated_count" INTEGER NOT NULL DEFAULT 0,
    "skipped_count" INTEGER NOT NULL DEFAULT 0,
    "created_at" TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "undone_at" TIMESTAMPTZ(6),

    CONSTRAINT "dealer_lead_imports_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "dealer_lead_activities" (
    "id" UUID NOT NULL,
    "lead_id" UUID NOT NULL,
    "actor_id" UUID,
    "actor_name" TEXT NOT NULL,
    "kind" TEXT NOT NULL,
    "from_stage" "DealerLeadStage",
    "to_stage" "DealerLeadStage",
    "note" TEXT,
    "created_at" TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "dealer_lead_activities_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "dealer_lead_files" (
    "id" UUID NOT NULL,
    "lead_id" UUID NOT NULL,
    "is_catalog" BOOLEAN NOT NULL,
    "name" TEXT NOT NULL,
    "storage_key" TEXT,
    "link_url" TEXT,
    "content_type" TEXT,
    "size_bytes" INTEGER,
    "added_by_id" UUID,
    "added_by_name" TEXT NOT NULL,
    "ready_at" TIMESTAMPTZ(6),
    "created_at" TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "dealer_lead_files_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE UNIQUE INDEX "dealer_team_members_phone_e164_key" ON "dealer_team_members"("phone_e164");

-- CreateIndex
CREATE INDEX "dealer_lead_imports_created_at_idx" ON "dealer_lead_imports"("created_at" DESC);

-- CreateIndex
CREATE INDEX "dealer_lead_activities_lead_id_created_at_idx" ON "dealer_lead_activities"("lead_id", "created_at" DESC);

-- CreateIndex
CREATE INDEX "dealer_lead_files_lead_id_created_at_idx" ON "dealer_lead_files"("lead_id", "created_at" DESC);

-- CreateIndex
CREATE INDEX "dealer_leads_phone_idx" ON "dealer_leads"("phone");

-- CreateIndex
CREATE INDEX "dealer_leads_callback_at_idx" ON "dealer_leads"("callback_at");

-- CreateIndex
CREATE INDEX "dealer_leads_import_id_idx" ON "dealer_leads"("import_id");

-- AddForeignKey
ALTER TABLE "dealer_leads" ADD CONSTRAINT "dealer_leads_assignee_id_fkey" FOREIGN KEY ("assignee_id") REFERENCES "dealer_team_members"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "dealer_leads" ADD CONSTRAINT "dealer_leads_import_id_fkey" FOREIGN KEY ("import_id") REFERENCES "dealer_lead_imports"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "dealer_lead_activities" ADD CONSTRAINT "dealer_lead_activities_lead_id_fkey" FOREIGN KEY ("lead_id") REFERENCES "dealer_leads"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "dealer_lead_files" ADD CONSTRAINT "dealer_lead_files_lead_id_fkey" FOREIGN KEY ("lead_id") REFERENCES "dealer_leads"("id") ON DELETE CASCADE ON UPDATE CASCADE;

