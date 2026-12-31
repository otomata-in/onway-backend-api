-- 20261231090000_app_feedback/migration.sql
-- App feedback submission & admin listing table (idempotent)

CREATE TABLE IF NOT EXISTS "app_feedback" (
    "id" UUID NOT NULL DEFAULT gen_random_uuid(),
    "user_id" UUID,
    "category" TEXT NOT NULL,
    "rating" INTEGER,
    "message" TEXT NOT NULL,
    "app_version" TEXT,
    "platform" TEXT,
    "locale" TEXT,
    "created_at" TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "app_feedback_pkey" PRIMARY KEY ("id")
);

CREATE INDEX IF NOT EXISTS "app_feedback_created_at_idx"
  ON "app_feedback"("created_at");
