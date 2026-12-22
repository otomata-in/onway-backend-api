-- 0001_initial_schema/migration.sql
-- Canonical Sell-Ox Initial Schema DDL matching packages/db/prisma/schema.prisma 100%
-- Covers all 39 canonical + DEC-001 enums and all 47 canonical + DEC-001 tables.

-- ============================================================================
-- 1. ENUMS
-- ============================================================================

CREATE TYPE "UserRole" AS ENUM ('USER', 'MODERATOR', 'ADMIN');

CREATE TYPE "UserStatus" AS ENUM ('ACTIVE', 'SUSPENDED', 'DELETED');

CREATE TYPE "AuthProvider" AS ENUM ('PHONE', 'GOOGLE');

CREATE TYPE "VerificationType" AS ENUM ('PHONE', 'EMAIL', 'GOVT_ID', 'DEALER_GST');

CREATE TYPE "VerificationStatus" AS ENUM ('PENDING', 'VERIFIED', 'REJECTED');

CREATE TYPE "Language" AS ENUM ('en', 'ml');

CREATE TYPE "ListingType" AS ENUM ('SALE', 'RENT', 'GIVEAWAY');

CREATE TYPE "ListingStatus" AS ENUM ('DRAFT', 'PENDING_REVIEW', 'ACTIVE', 'PAUSED', 'RESERVED', 'SOLD', 'EXPIRED', 'REMOVED', 'REJECTED');

CREATE TYPE "ItemCondition" AS ENUM ('NEW', 'LIKE_NEW', 'GOOD', 'FAIR', 'FOR_PARTS');

CREATE TYPE "LocationPrecision" AS ENUM ('EXACT', 'APPROXIMATE');

CREATE TYPE "MediaType" AS ENUM ('IMAGE', 'VIDEO');

CREATE TYPE "MediaStatus" AS ENUM ('UPLOADING', 'PROCESSING', 'READY', 'FAILED', 'REJECTED');

CREATE TYPE "PriceVerdict" AS ENUM ('GOOD', 'FAIR', 'HIGH', 'UNKNOWN');

CREATE TYPE "ConversationStatus" AS ENUM ('OPEN', 'ARCHIVED', 'BLOCKED');

CREATE TYPE "DealStage" AS ENUM ('ENQUIRY', 'NEGOTIATING', 'AGREED', 'VISIT_SCHEDULED', 'COMPLETED', 'CANCELLED');

CREATE TYPE "MessageType" AS ENUM ('TEXT', 'IMAGE', 'OFFER', 'VISIT', 'SYSTEM');

CREATE TYPE "OfferStatus" AS ENUM ('PENDING', 'COUNTERED', 'ACCEPTED', 'DECLINED', 'WITHDRAWN', 'EXPIRED');

CREATE TYPE "VisitStatus" AS ENUM ('PROPOSED', 'CONFIRMED', 'RESCHEDULED', 'CANCELLED', 'COMPLETED', 'NO_SHOW');

CREATE TYPE "AlertFrequency" AS ENUM ('INSTANT', 'DAILY', 'WEEKLY', 'OFF');

CREATE TYPE "NotificationType" AS ENUM ('NEW_MATCH', 'PRICE_DROP', 'NEW_MESSAGE', 'OFFER_RECEIVED', 'OFFER_UPDATED', 'VISIT_REQUESTED', 'VISIT_UPDATED', 'VISIT_REMINDER', 'LISTING_EXPIRING', 'LISTING_EXPIRED', 'LISTING_APPROVED', 'LISTING_REJECTED', 'LISTING_SOLD_WATCHED', 'AGENT_ACTION_PENDING', 'AGENT_ACTION_RESULT', 'REVIEW_RECEIVED', 'SAFETY_ALERT', 'SYSTEM');

CREATE TYPE "ReportTargetType" AS ENUM ('LISTING', 'USER', 'MESSAGE');

CREATE TYPE "ReportReason" AS ENUM ('SCAM', 'PROHIBITED_ITEM', 'WRONG_CATEGORY', 'DUPLICATE', 'MISLEADING', 'OFFENSIVE', 'ALREADY_SOLD', 'OTHER');

CREATE TYPE "ReportStatus" AS ENUM ('OPEN', 'IN_REVIEW', 'ACTIONED', 'DISMISSED');

CREATE TYPE "RiskSignalType" AS ENUM ('DUPLICATE_PHOTO', 'PRICE_ANOMALY', 'NEW_ACCOUNT', 'RELIST_SPAM', 'PROHIBITED_CONTENT', 'CHAT_ADVANCE_PAYMENT', 'CHAT_PAYMENT_QR', 'CHAT_OFF_PLATFORM_LINK', 'CHAT_OTP_REQUEST', 'MASS_MESSAGING', 'SUSPICIOUS_MCP_SCRAPING', 'HIGH_REPORT_VELOCITY', 'COORDINATED_ABUSE');

CREATE TYPE "RiskLevel" AS ENUM ('LOW', 'MEDIUM', 'HIGH');

CREATE TYPE "ModerationActionType" AS ENUM ('APPROVE', 'REJECT', 'REMOVE', 'RESTORE', 'WARN_USER', 'SUSPEND_USER', 'UNSUSPEND_USER');

CREATE TYPE "AppealStatus" AS ENUM ('SUBMITTED', 'IN_REVIEW', 'UPHELD', 'OVERTURNED');

CREATE TYPE "McpScope" AS ENUM ('listings:read', 'market:read', 'account:read', 'listings:write', 'alerts:write', 'offers:write', 'chats:read', 'chats:write');

CREATE TYPE "AgentActionStatus" AS ENUM ('PENDING', 'APPROVED', 'REJECTED', 'EXECUTING', 'EXECUTED', 'FAILED', 'EXPIRED');

CREATE TYPE "AgentActionKind" AS ENUM ('PUBLISH_LISTING', 'UPDATE_LISTING', 'MARK_SOLD', 'RENEW_LISTING', 'SEND_OFFER', 'ASK_QUESTION', 'SEND_MESSAGE');

CREATE TYPE "TokenKind" AS ENUM ('PAT', 'OAUTH_ACCESS');

CREATE TYPE "AiJobType" AS ENUM ('LISTING_DRAFT', 'NL_QUERY_PARSE', 'IMAGE_EMBED', 'TEXT_EMBED');

CREATE TYPE "AiJobStatus" AS ENUM ('QUEUED', 'RUNNING', 'SUCCEEDED', 'FAILED');

CREATE TYPE "BoostPlan" AS ENUM ('BOOST_3D', 'BOOST_7D', 'TOP_7D');

CREATE TYPE "DevicePlatform" AS ENUM ('ANDROID', 'IOS', 'WEB');

CREATE TYPE "QuotaTier" AS ENUM ('FREE', 'PRO');

CREATE TYPE "BoostStatus" AS ENUM ('PENDING_PAYMENT', 'ACTIVE', 'EXPIRED', 'CANCELLED', 'REFUNDED');

CREATE TYPE "PaymentStatus" AS ENUM ('PENDING', 'PAID', 'FAILED', 'REFUNDED', 'EXPIRED');

CREATE TYPE "IdempotencyStatus" AS ENUM ('IN_PROGRESS', 'COMPLETED', 'FAILED');

-- ============================================================================
-- 2. TABLES & PRIMARY KEYS
-- ============================================================================

-- Table 1: users
CREATE TABLE "users" (
    "id" UUID NOT NULL DEFAULT gen_random_uuid(),
    "phone_e164" TEXT,
    "email" CITEXT,
    "display_name" TEXT NOT NULL,
    "bio" TEXT,
    "avatar_url" TEXT,
    "role" "UserRole" NOT NULL DEFAULT 'USER',
    "status" "UserStatus" NOT NULL DEFAULT 'ACTIVE',
    "language" "Language" NOT NULL DEFAULT 'en',
    "preferred_mode_key" TEXT NOT NULL DEFAULT 'all',
    "home_locality_id" UUID,
    "is_dealer" BOOLEAN NOT NULL DEFAULT false,
    "quota_tier" "QuotaTier" NOT NULL DEFAULT 'FREE',
    "phone_verified" BOOLEAN NOT NULL DEFAULT false,
    "email_verified" BOOLEAN NOT NULL DEFAULT false,
    "govt_id_verified" BOOLEAN NOT NULL DEFAULT false,
    "rating_avg" DOUBLE PRECISION NOT NULL DEFAULT 0,
    "rating_count" INTEGER NOT NULL DEFAULT 0,
    "sold_count" INTEGER NOT NULL DEFAULT 0,
    "response_time_median_s" INTEGER,
    "response_rate_pct" INTEGER,
    "trust_score" INTEGER NOT NULL DEFAULT 50,
    "alert_prefs" JSONB NOT NULL DEFAULT '{"pushEnabled":true,"priceDropEnabled":true,"digestHourIst":8}',
    "privacy_prefs" JSONB NOT NULL DEFAULT '{"defaultPrecision":"APPROXIMATE","showPhoneOnListing":false,"darkMapMode":"AUTO","lowDataMode":false}',
    "quiet_hours" JSONB,
    "last_active_at" TIMESTAMPTZ(6),
    "suspended_until" TIMESTAMPTZ(6),
    "suspended_reason" TEXT,
    "deleted_at" TIMESTAMPTZ(6),
    "version" INTEGER NOT NULL DEFAULT 1,
    "created_at" TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "users_pkey" PRIMARY KEY ("id")
);

-- Table 2: auth_identities
CREATE TABLE "auth_identities" (
    "id" UUID NOT NULL DEFAULT gen_random_uuid(),
    "user_id" UUID NOT NULL,
    "provider" "AuthProvider" NOT NULL,
    "provider_sub" TEXT NOT NULL,
    "identifier" CITEXT NOT NULL,
    "verified_at" TIMESTAMPTZ(6),
    "created_at" TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "auth_identities_pkey" PRIMARY KEY ("id")
);

-- Table 3: otp_challenges
CREATE TABLE "otp_challenges" (
    "id" UUID NOT NULL DEFAULT gen_random_uuid(),
    "user_id" UUID,
    "phone_e164" TEXT NOT NULL,
    "code_hash" TEXT NOT NULL,
    "purpose" TEXT NOT NULL DEFAULT 'LOGIN',
    "attempts" INTEGER NOT NULL DEFAULT 0,
    "max_attempts" INTEGER NOT NULL DEFAULT 5,
    "request_ip" TEXT,
    "expires_at" TIMESTAMPTZ(6) NOT NULL,
    "consumed_at" TIMESTAMPTZ(6),
    "created_at" TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "otp_challenges_pkey" PRIMARY KEY ("id")
);

-- Table 4: refresh_tokens
CREATE TABLE "refresh_tokens" (
    "id" UUID NOT NULL DEFAULT gen_random_uuid(),
    "user_id" UUID NOT NULL,
    "family_id" UUID NOT NULL,
    "token_hash" TEXT NOT NULL,
    "replaced_by_id" UUID,
    "device_id" UUID,
    "ip_address" TEXT,
    "user_agent" TEXT,
    "expires_at" TIMESTAMPTZ(6) NOT NULL,
    "revoked_at" TIMESTAMPTZ(6),
    "revoke_reason" TEXT,
    "created_at" TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "refresh_tokens_pkey" PRIMARY KEY ("id")
);

-- Table 5: devices
CREATE TABLE "devices" (
    "id" UUID NOT NULL DEFAULT gen_random_uuid(),
    "user_id" UUID NOT NULL,
    "platform" "DevicePlatform" NOT NULL,
    "push_token" TEXT NOT NULL,
    "device_key" TEXT,
    "device_model" TEXT,
    "app_version" TEXT,
    "locale" "Language" NOT NULL DEFAULT 'en',
    "push_enabled" BOOLEAN NOT NULL DEFAULT true,
    "last_seen_at" TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "revoked_at" TIMESTAMPTZ(6),
    "created_at" TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "devices_pkey" PRIMARY KEY ("id")
);

-- Table 6: verifications
CREATE TABLE "verifications" (
    "id" UUID NOT NULL DEFAULT gen_random_uuid(),
    "user_id" UUID NOT NULL,
    "type" "VerificationType" NOT NULL,
    "status" "VerificationStatus" NOT NULL DEFAULT 'PENDING',
    "provider_ref" TEXT,
    "masked_target" TEXT,
    "metadata" JSONB NOT NULL DEFAULT '{}',
    "verified_at" TIMESTAMPTZ(6),
    "rejected_reason" TEXT,
    "expires_at" TIMESTAMPTZ(6),
    "version" INTEGER NOT NULL DEFAULT 1,
    "created_at" TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "verifications_pkey" PRIMARY KEY ("id")
);

-- Table 7: user_consents
CREATE TABLE "user_consents" (
    "id" UUID NOT NULL DEFAULT gen_random_uuid(),
    "user_id" UUID NOT NULL,
    "purpose" TEXT NOT NULL,
    "policy_version" TEXT NOT NULL,
    "granted" BOOLEAN NOT NULL,
    "locale" "Language" NOT NULL DEFAULT 'en',
    "ip_address" TEXT,
    "user_agent" TEXT,
    "created_at" TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "user_consents_pkey" PRIMARY KEY ("id")
);

-- Table 8: modes
CREATE TABLE "modes" (
    "key" TEXT NOT NULL,
    "name_en" TEXT NOT NULL,
    "name_ml" TEXT NOT NULL,
    "theme_primary_hex" TEXT NOT NULL,
    "icon_key" TEXT NOT NULL,
    "default_radius_km" INTEGER NOT NULL DEFAULT 5,
    "sort_order" INTEGER NOT NULL DEFAULT 0,
    "is_virtual" BOOLEAN NOT NULL DEFAULT false,
    "enabled" BOOLEAN NOT NULL DEFAULT true,
    "launch_phase" INTEGER NOT NULL DEFAULT 1,
    "created_at" TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "modes_pkey" PRIMARY KEY ("key")
);

-- Table 9: categories
CREATE TABLE "categories" (
    "id" UUID NOT NULL DEFAULT gen_random_uuid(),
    "key" TEXT NOT NULL,
    "mode_key" TEXT NOT NULL,
    "parent_id" UUID,
    "name_en" TEXT NOT NULL,
    "name_ml" TEXT NOT NULL,
    "icon_key" TEXT NOT NULL,
    "sort_order" INTEGER NOT NULL DEFAULT 0,
    "enabled" BOOLEAN NOT NULL DEFAULT true,
    "allows_sale" BOOLEAN NOT NULL DEFAULT true,
    "allows_rent" BOOLEAN NOT NULL DEFAULT false,
    "allows_giveaway" BOOLEAN NOT NULL DEFAULT true,
    "listing_validity_days" INTEGER NOT NULL DEFAULT 30,
    "schema_version" INTEGER NOT NULL DEFAULT 1,
    "schema_json" JSONB NOT NULL,
    "version" INTEGER NOT NULL DEFAULT 1,
    "created_at" TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "categories_pkey" PRIMARY KEY ("id")
);

-- Table 10: localities
CREATE TABLE "localities" (
    "id" UUID NOT NULL DEFAULT gen_random_uuid(),
    "slug" TEXT NOT NULL,
    "name_en" TEXT NOT NULL,
    "name_ml" TEXT NOT NULL,
    "aliases" TEXT[] NOT NULL DEFAULT ARRAY[]::TEXT[],
    "district" TEXT NOT NULL,
    "state" TEXT NOT NULL DEFAULT 'Kerala',
    "pincode" TEXT,
    "parent_id" UUID,
    "lat" DOUBLE PRECISION NOT NULL,
    "lng" DOUBLE PRECISION NOT NULL,
    "default_radius_m" INTEGER NOT NULL DEFAULT 3000,
    "centroid" geography(Point, 4326) NOT NULL,
    "polygon" geography(Polygon, 4326),
    "is_service_active" BOOLEAN NOT NULL DEFAULT true,
    "launch_phase" INTEGER NOT NULL DEFAULT 1,
    "popularity_rank" INTEGER NOT NULL DEFAULT 100,
    "created_at" TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "localities_pkey" PRIMARY KEY ("id")
);

-- Table 11: listings
CREATE TABLE "listings" (
    "id" UUID NOT NULL DEFAULT gen_random_uuid(),
    "public_code" TEXT NOT NULL,
    "seller_id" UUID NOT NULL,
    "mode_key" TEXT NOT NULL,
    "category_id" UUID NOT NULL,
    "category_key" TEXT NOT NULL,
    "locality_id" UUID,
    "locality_name" TEXT NOT NULL,
    "district" TEXT NOT NULL,
    "listing_type" "ListingType" NOT NULL DEFAULT 'SALE',
    "status" "ListingStatus" NOT NULL DEFAULT 'DRAFT',
    "title" TEXT NOT NULL,
    "description" TEXT NOT NULL,
    "language" "Language" NOT NULL DEFAULT 'en',
    "price_inr" INTEGER NOT NULL,
    "negotiable" BOOLEAN NOT NULL DEFAULT true,
    "open_to_exchange" BOOLEAN NOT NULL DEFAULT false,
    "condition" "ItemCondition",
    "attributes" JSONB NOT NULL DEFAULT '{}',
    "location" geography(Point, 4326) NOT NULL,
    "public_location" geography(Point, 4326) NOT NULL,
    "location_precision" "LocationPrecision" NOT NULL DEFAULT 'APPROXIMATE',
    "public_lat" DOUBLE PRECISION NOT NULL,
    "public_lng" DOUBLE PRECISION NOT NULL,
    "fuzz_epoch" INTEGER NOT NULL DEFAULT 0,
    "boundary" geography(Polygon, 4326),
    "boundary_area_cent" DOUBLE PRECISION,
    "search_tsv" tsvector,
    "price_verdict" "PriceVerdict" NOT NULL DEFAULT 'UNKNOWN',
    "risk_score" INTEGER NOT NULL DEFAULT 0,
    "risk_level" "RiskLevel" NOT NULL DEFAULT 'LOW',
    "views_count" INTEGER NOT NULL DEFAULT 0,
    "saves_count" INTEGER NOT NULL DEFAULT 0,
    "chats_count" INTEGER NOT NULL DEFAULT 0,
    "boosted_until" TIMESTAMPTZ(6),
    "boost_plan" "BoostPlan",
    "reserved_offer_id" UUID,
    "reserved_until" TIMESTAMPTZ(6),
    "relist_count" INTEGER NOT NULL DEFAULT 0,
    "previous_listing_id" UUID,
    "published_at" TIMESTAMPTZ(6),
    "expires_at" TIMESTAMPTZ(6),
    "sold_at" TIMESTAMPTZ(6),
    "deleted_at" TIMESTAMPTZ(6),
    "version" INTEGER NOT NULL DEFAULT 1,
    "created_at" TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "listings_pkey" PRIMARY KEY ("id")
);

-- Table 12: listing_media
CREATE TABLE "listing_media" (
    "id" UUID NOT NULL DEFAULT gen_random_uuid(),
    "listing_id" UUID NOT NULL,
    "type" "MediaType" NOT NULL DEFAULT 'IMAGE',
    "status" "MediaStatus" NOT NULL DEFAULT 'UPLOADING',
    "sort_order" INTEGER NOT NULL DEFAULT 0,
    "object_key_raw" TEXT NOT NULL,
    "url_thumb" TEXT,
    "url_card" TEXT,
    "url_full" TEXT,
    "mime_type" TEXT NOT NULL,
    "size_bytes" INTEGER NOT NULL,
    "width" INTEGER,
    "height" INTEGER,
    "duration_s" INTEGER,
    "phash" BIGINT,
    "phash_band0" SMALLINT,
    "phash_band1" SMALLINT,
    "phash_band2" SMALLINT,
    "phash_band3" SMALLINT,
    "taken_in_app" BOOLEAN NOT NULL DEFAULT false,
    "captured_at" TIMESTAMPTZ(6),
    "blurhash" TEXT,
    "rejection_reason" TEXT,
    "created_at" TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "listing_media_pkey" PRIMARY KEY ("id")
);

-- Table 13: listing_embeddings
CREATE TABLE "listing_embeddings" (
    "listing_id" UUID NOT NULL,
    "model_name" TEXT NOT NULL DEFAULT 'text-embedding-004',
    "text_vec" vector(768),
    "image_vec" vector(768),
    "text_hash" TEXT,
    "updated_at" TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "listing_embeddings_pkey" PRIMARY KEY ("listing_id")
);

-- Table 14: listing_price_history
CREATE TABLE "listing_price_history" (
    "id" UUID NOT NULL DEFAULT gen_random_uuid(),
    "listing_id" UUID NOT NULL,
    "old_price_inr" INTEGER NOT NULL,
    "new_price_inr" INTEGER NOT NULL,
    "changed_by_id" UUID,
    "source" TEXT NOT NULL DEFAULT 'SELLER',
    "changed_at" TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "listing_price_history_pkey" PRIMARY KEY ("id")
);

-- Table 15: listing_stats_daily
CREATE TABLE "listing_stats_daily" (
    "listing_id" UUID NOT NULL,
    "day" DATE NOT NULL,
    "views_count" INTEGER NOT NULL DEFAULT 0,
    "saves_count" INTEGER NOT NULL DEFAULT 0,
    "chats_count" INTEGER NOT NULL DEFAULT 0,
    "calls_count" INTEGER NOT NULL DEFAULT 0,

    CONSTRAINT "listing_stats_daily_pkey" PRIMARY KEY ("listing_id", "day")
);

-- Table 16: listing_questions
CREATE TABLE "listing_questions" (
    "id" UUID NOT NULL DEFAULT gen_random_uuid(),
    "listing_id" UUID NOT NULL,
    "asker_id" UUID NOT NULL,
    "question" TEXT NOT NULL,
    "answer" TEXT,
    "answered_by_id" UUID,
    "answered_at" TIMESTAMPTZ(6),
    "is_answered_by_ai" BOOLEAN NOT NULL DEFAULT false,
    "is_public" BOOLEAN NOT NULL DEFAULT true,
    "is_hidden" BOOLEAN NOT NULL DEFAULT false,
    "version" INTEGER NOT NULL DEFAULT 1,
    "created_at" TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "listing_questions_pkey" PRIMARY KEY ("id")
);

-- Table 17: watches
CREATE TABLE "watches" (
    "user_id" UUID NOT NULL,
    "listing_id" UUID NOT NULL,
    "price_at_watch_inr" INTEGER NOT NULL,
    "notify_on_price_drop" BOOLEAN NOT NULL DEFAULT true,
    "created_at" TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "watches_pkey" PRIMARY KEY ("user_id", "listing_id")
);

-- Table 18: saved_searches
CREATE TABLE "saved_searches" (
    "id" UUID NOT NULL DEFAULT gen_random_uuid(),
    "user_id" UUID NOT NULL,
    "name" TEXT NOT NULL,
    "mode_key" TEXT NOT NULL DEFAULT 'all',
    "category_id" UUID,
    "query_text" TEXT,
    "filters_json" JSONB NOT NULL DEFAULT '{}',
    "center" geography(Point, 4326),
    "radius_m" INTEGER,
    "polygon" geography(Polygon, 4326),
    "alert_frequency" "AlertFrequency" NOT NULL DEFAULT 'INSTANT',
    "last_matched_at" TIMESTAMPTZ(6),
    "last_digest_at" TIMESTAMPTZ(6),
    "is_paused" BOOLEAN NOT NULL DEFAULT false,
    "deleted_at" TIMESTAMPTZ(6),
    "version" INTEGER NOT NULL DEFAULT 1,
    "created_at" TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "saved_searches_pkey" PRIMARY KEY ("id")
);

-- Table 19: saved_search_matches
CREATE TABLE "saved_search_matches" (
    "saved_search_id" UUID NOT NULL,
    "listing_id" UUID NOT NULL,
    "match_reason" TEXT NOT NULL DEFAULT 'NEW_MATCH',
    "notified_at" TIMESTAMPTZ(6),
    "created_at" TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "saved_search_matches_pkey" PRIMARY KEY ("saved_search_id", "listing_id")
);

-- Table 20: conversations
CREATE TABLE "conversations" (
    "id" UUID NOT NULL DEFAULT gen_random_uuid(),
    "listing_id" UUID NOT NULL,
    "buyer_id" UUID NOT NULL,
    "seller_id" UUID NOT NULL,
    "status" "ConversationStatus" NOT NULL DEFAULT 'OPEN',
    "deal_stage" "DealStage" NOT NULL DEFAULT 'ENQUIRY',
    "buyer_archived" BOOLEAN NOT NULL DEFAULT false,
    "seller_archived" BOOLEAN NOT NULL DEFAULT false,
    "buyer_muted" BOOLEAN NOT NULL DEFAULT false,
    "seller_muted" BOOLEAN NOT NULL DEFAULT false,
    "phone_revealed_to_buyer" BOOLEAN NOT NULL DEFAULT false,
    "exact_location_revealed_to_buyer" BOOLEAN NOT NULL DEFAULT false,
    "last_message_id" UUID,
    "last_message_at" TIMESTAMPTZ(6),
    "buyer_last_read_at" TIMESTAMPTZ(6),
    "seller_last_read_at" TIMESTAMPTZ(6),
    "buyer_unread_count" INTEGER NOT NULL DEFAULT 0,
    "seller_unread_count" INTEGER NOT NULL DEFAULT 0,
    "version" INTEGER NOT NULL DEFAULT 1,
    "created_at" TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "conversations_pkey" PRIMARY KEY ("id")
);

-- Table 21: messages
CREATE TABLE "messages" (
    "id" UUID NOT NULL DEFAULT gen_random_uuid(),
    "conversation_id" UUID NOT NULL,
    "sender_id" UUID,
    "type" "MessageType" NOT NULL DEFAULT 'TEXT',
    "body" TEXT,
    "media_url" TEXT,
    "payload_json" JSONB,
    "risk_flags" TEXT[] NOT NULL DEFAULT ARRAY[]::TEXT[],
    "client_msg_id" TEXT,
    "deleted_at" TIMESTAMPTZ(6),
    "created_at" TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "messages_pkey" PRIMARY KEY ("id")
);

-- Table 22: offers
CREATE TABLE "offers" (
    "id" UUID NOT NULL DEFAULT gen_random_uuid(),
    "conversation_id" UUID NOT NULL,
    "listing_id" UUID,
    "sender_id" UUID NOT NULL,
    "amount_inr" INTEGER NOT NULL,
    "note" TEXT,
    "exchange_text" TEXT,
    "status" "OfferStatus" NOT NULL DEFAULT 'PENDING',
    "counter_of_id" UUID,
    "expires_at" TIMESTAMPTZ(6) NOT NULL,
    "responded_at" TIMESTAMPTZ(6),
    "version" INTEGER NOT NULL DEFAULT 1,
    "created_at" TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "offers_pkey" PRIMARY KEY ("id")
);

-- Table 23: visits
CREATE TABLE "visits" (
    "id" UUID NOT NULL DEFAULT gen_random_uuid(),
    "conversation_id" UUID NOT NULL,
    "proposer_id" UUID NOT NULL,
    "safe_meet_spot_id" UUID,
    "custom_place" TEXT,
    "scheduled_at" TIMESTAMPTZ(6) NOT NULL,
    "status" "VisitStatus" NOT NULL DEFAULT 'PROPOSED',
    "notes" TEXT,
    "exact_location_revealed" BOOLEAN NOT NULL DEFAULT false,
    "confirmed_at" TIMESTAMPTZ(6),
    "completed_at" TIMESTAMPTZ(6),
    "cancelled_at" TIMESTAMPTZ(6),
    "version" INTEGER NOT NULL DEFAULT 1,
    "created_at" TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "visits_pkey" PRIMARY KEY ("id")
);

-- Table 24: safe_meet_spots
CREATE TABLE "safe_meet_spots" (
    "id" UUID NOT NULL DEFAULT gen_random_uuid(),
    "locality_id" UUID,
    "name_en" TEXT NOT NULL,
    "name_ml" TEXT NOT NULL,
    "spot_type" TEXT NOT NULL,
    "address" TEXT NOT NULL,
    "lat" DOUBLE PRECISION NOT NULL,
    "lng" DOUBLE PRECISION NOT NULL,
    "location" geography(Point, 4326) NOT NULL,
    "has_cctv" BOOLEAN NOT NULL DEFAULT true,
    "is_24_hours" BOOLEAN NOT NULL DEFAULT false,
    "enabled" BOOLEAN NOT NULL DEFAULT true,
    "created_at" TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "safe_meet_spots_pkey" PRIMARY KEY ("id")
);

-- Table 25: reviews
CREATE TABLE "reviews" (
    "id" UUID NOT NULL DEFAULT gen_random_uuid(),
    "conversation_id" UUID NOT NULL,
    "reviewer_id" UUID NOT NULL,
    "reviewee_id" UUID NOT NULL,
    "rating" INTEGER NOT NULL,
    "comment" TEXT,
    "tags" TEXT[] NOT NULL DEFAULT ARRAY[]::TEXT[],
    "edited_at" TIMESTAMPTZ(6),
    "edit_count" INTEGER NOT NULL DEFAULT 0,
    "is_hidden" BOOLEAN NOT NULL DEFAULT false,
    "created_at" TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "reviews_pkey" PRIMARY KEY ("id")
);

-- Table 26: blocks
CREATE TABLE "blocks" (
    "blocker_id" UUID NOT NULL,
    "blocked_id" UUID NOT NULL,
    "reason" TEXT,
    "created_at" TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "blocks_pkey" PRIMARY KEY ("blocker_id", "blocked_id")
);

-- Table 27: reports
CREATE TABLE "reports" (
    "id" UUID NOT NULL DEFAULT gen_random_uuid(),
    "reporter_id" UUID NOT NULL,
    "target_type" "ReportTargetType" NOT NULL,
    "target_id" UUID NOT NULL,
    "target_listing_id" UUID,
    "target_user_id" UUID,
    "target_message_id" UUID,
    "reason" "ReportReason" NOT NULL,
    "details" TEXT,
    "status" "ReportStatus" NOT NULL DEFAULT 'OPEN',
    "assigned_to_id" UUID,
    "resolved_at" TIMESTAMPTZ(6),
    "version" INTEGER NOT NULL DEFAULT 1,
    "created_at" TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "reports_pkey" PRIMARY KEY ("id")
);

-- Table 28: risk_signals
CREATE TABLE "risk_signals" (
    "id" UUID NOT NULL DEFAULT gen_random_uuid(),
    "target_type" "ReportTargetType" NOT NULL,
    "target_id" UUID NOT NULL,
    "listing_id" UUID,
    "user_id" UUID,
    "message_id" UUID,
    "signal_type" "RiskSignalType" NOT NULL,
    "risk_level" "RiskLevel" NOT NULL,
    "score" INTEGER NOT NULL,
    "details" JSONB NOT NULL DEFAULT '{}',
    "resolved_at" TIMESTAMPTZ(6),
    "created_at" TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "risk_signals_pkey" PRIMARY KEY ("id")
);

-- Table 29: moderation_actions
CREATE TABLE "moderation_actions" (
    "id" UUID NOT NULL DEFAULT gen_random_uuid(),
    "moderator_id" UUID NOT NULL,
    "report_id" UUID,
    "target_type" "ReportTargetType" NOT NULL,
    "target_id" UUID NOT NULL,
    "target_listing_id" UUID,
    "target_user_id" UUID,
    "target_message_id" UUID,
    "action_type" "ModerationActionType" NOT NULL,
    "reason_code" TEXT NOT NULL,
    "notes" TEXT,
    "created_at" TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "moderation_actions_pkey" PRIMARY KEY ("id")
);

-- Table 30: moderation_appeals
CREATE TABLE "moderation_appeals" (
    "id" UUID NOT NULL DEFAULT gen_random_uuid(),
    "moderation_action_id" UUID NOT NULL,
    "appellant_id" UUID NOT NULL,
    "reviewer_id" UUID,
    "status" "AppealStatus" NOT NULL DEFAULT 'SUBMITTED',
    "reason_text" TEXT NOT NULL,
    "evidence_media_ids" UUID[] NOT NULL DEFAULT ARRAY[]::UUID[],
    "decision_note" TEXT,
    "decided_at" TIMESTAMPTZ(6),
    "version" INTEGER NOT NULL DEFAULT 1,
    "created_at" TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "moderation_appeals_pkey" PRIMARY KEY ("id")
);

-- Table 31: banned_identity_hashes
CREATE TABLE "banned_identity_hashes" (
    "id" UUID NOT NULL DEFAULT gen_random_uuid(),
    "hash_type" TEXT NOT NULL,
    "identity_hash" TEXT NOT NULL,
    "moderation_action_id" UUID,
    "reason_code" TEXT NOT NULL,
    "expires_at" TIMESTAMPTZ(6),
    "created_at" TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "banned_identity_hashes_pkey" PRIMARY KEY ("id")
);

-- Table 32: grievance_tickets
CREATE TABLE "grievance_tickets" (
    "id" UUID NOT NULL DEFAULT gen_random_uuid(),
    "ticket_code" TEXT NOT NULL,
    "user_id" UUID,
    "contact_name" TEXT NOT NULL,
    "contact_email" CITEXT NOT NULL,
    "contact_phone" TEXT,
    "category" TEXT NOT NULL,
    "subject" TEXT NOT NULL,
    "description" TEXT NOT NULL,
    "target_listing_id" UUID,
    "status" TEXT NOT NULL DEFAULT 'OPEN',
    "is_statutory" BOOLEAN NOT NULL DEFAULT false,
    "assigned_to_id" UUID,
    "acknowledged_at" TIMESTAMPTZ(6),
    "sla_due_at" TIMESTAMPTZ(6) NOT NULL,
    "resolution_notes" TEXT,
    "resolved_at" TIMESTAMPTZ(6),
    "version" INTEGER NOT NULL DEFAULT 1,
    "created_at" TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "grievance_tickets_pkey" PRIMARY KEY ("id")
);

-- Table 33: notifications
CREATE TABLE "notifications" (
    "id" UUID NOT NULL DEFAULT gen_random_uuid(),
    "user_id" UUID NOT NULL,
    "type" "NotificationType" NOT NULL,
    "title_en" TEXT NOT NULL,
    "title_ml" TEXT NOT NULL,
    "body_en" TEXT NOT NULL,
    "body_ml" TEXT NOT NULL,
    "deep_link" TEXT,
    "data_json" JSONB NOT NULL DEFAULT '{}',
    "dedup_key" TEXT,
    "read_at" TIMESTAMPTZ(6),
    "push_sent_at" TIMESTAMPTZ(6),
    "created_at" TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "notifications_pkey" PRIMARY KEY ("id")
);

-- Table 34: mcp_clients
CREATE TABLE "mcp_clients" (
    "id" UUID NOT NULL DEFAULT gen_random_uuid(),
    "client_id" TEXT NOT NULL,
    "client_secret_hash" TEXT,
    "name" TEXT NOT NULL,
    "description" TEXT,
    "owner_user_id" UUID,
    "redirect_uris" TEXT[] NOT NULL DEFAULT ARRAY[]::TEXT[],
    "allowed_scopes" "McpScope"[] NOT NULL DEFAULT ARRAY['listings:read', 'market:read']::"McpScope"[],
    "is_dynamic" BOOLEAN NOT NULL DEFAULT false,
    "is_first_party" BOOLEAN NOT NULL DEFAULT false,
    "revoked_at" TIMESTAMPTZ(6),
    "created_at" TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "mcp_clients_pkey" PRIMARY KEY ("id")
);

-- Table 35: api_tokens
CREATE TABLE "api_tokens" (
    "id" UUID NOT NULL DEFAULT gen_random_uuid(),
    "user_id" UUID NOT NULL,
    "client_id" UUID,
    "kind" "TokenKind" NOT NULL DEFAULT 'PAT',
    "name" TEXT NOT NULL,
    "token_prefix" TEXT NOT NULL,
    "token_hash" TEXT NOT NULL,
    "scopes" "McpScope"[] NOT NULL,
    "quota_tier" "QuotaTier" NOT NULL DEFAULT 'FREE',
    "last_used_at" TIMESTAMPTZ(6),
    "expires_at" TIMESTAMPTZ(6),
    "revoked_at" TIMESTAMPTZ(6),
    "created_at" TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "api_tokens_pkey" PRIMARY KEY ("id")
);

-- Table 36: oauth_authorization_codes
CREATE TABLE "oauth_authorization_codes" (
    "id" UUID NOT NULL DEFAULT gen_random_uuid(),
    "code_hash" TEXT NOT NULL,
    "client_id" UUID NOT NULL,
    "user_id" UUID NOT NULL,
    "redirect_uri" TEXT NOT NULL,
    "scopes" "McpScope"[] NOT NULL,
    "code_challenge" TEXT NOT NULL,
    "code_challenge_method" TEXT NOT NULL DEFAULT 'S256',
    "expires_at" TIMESTAMPTZ(6) NOT NULL,
    "consumed_at" TIMESTAMPTZ(6),
    "created_at" TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "oauth_authorization_codes_pkey" PRIMARY KEY ("id")
);

-- Table 37: oauth_refresh_tokens
CREATE TABLE "oauth_refresh_tokens" (
    "id" UUID NOT NULL DEFAULT gen_random_uuid(),
    "family_id" UUID NOT NULL,
    "token_hash" TEXT NOT NULL,
    "client_id" UUID NOT NULL,
    "user_id" UUID NOT NULL,
    "scopes" "McpScope"[] NOT NULL,
    "expires_at" TIMESTAMPTZ(6) NOT NULL,
    "revoked_at" TIMESTAMPTZ(6),
    "created_at" TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "oauth_refresh_tokens_pkey" PRIMARY KEY ("id")
);

-- Table 38: oauth_consents
CREATE TABLE "oauth_consents" (
    "id" UUID NOT NULL DEFAULT gen_random_uuid(),
    "user_id" UUID NOT NULL,
    "client_id" UUID NOT NULL,
    "granted_scopes" "McpScope"[] NOT NULL,
    "auto_allow_kinds" TEXT[] NOT NULL DEFAULT ARRAY[]::TEXT[],
    "revoked_at" TIMESTAMPTZ(6),
    "created_at" TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "oauth_consents_pkey" PRIMARY KEY ("id")
);

-- Table 39: agent_actions
CREATE TABLE "agent_actions" (
    "id" UUID NOT NULL DEFAULT gen_random_uuid(),
    "user_id" UUID NOT NULL,
    "client_id" UUID,
    "listing_id" UUID,
    "kind" "AgentActionKind" NOT NULL,
    "status" "AgentActionStatus" NOT NULL DEFAULT 'PENDING',
    "summary_en" TEXT NOT NULL,
    "summary_ml" TEXT NOT NULL,
    "payload_json" JSONB NOT NULL,
    "payload_digest" TEXT NOT NULL,
    "target_version" INTEGER,
    "result_json" JSONB,
    "error_text" TEXT,
    "expires_at" TIMESTAMPTZ(6) NOT NULL,
    "decided_at" TIMESTAMPTZ(6),
    "executed_at" TIMESTAMPTZ(6),
    "version" INTEGER NOT NULL DEFAULT 1,
    "created_at" TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "agent_actions_pkey" PRIMARY KEY ("id")
);

-- Table 40: mcp_audit_logs
CREATE TABLE "mcp_audit_logs" (
    "id" UUID NOT NULL DEFAULT gen_random_uuid(),
    "user_id" UUID,
    "client_id" UUID,
    "api_token_id" UUID,
    "tool_name" TEXT NOT NULL,
    "scopes_used" "McpScope"[] NOT NULL DEFAULT ARRAY[]::"McpScope"[],
    "request_ip" TEXT,
    "duration_ms" INTEGER NOT NULL,
    "result_count" INTEGER,
    "status_code" TEXT NOT NULL DEFAULT 'OK',
    "error_code" TEXT,
    "created_at" TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "mcp_audit_logs_pkey" PRIMARY KEY ("id")
);

-- Table 41: ai_jobs
CREATE TABLE "ai_jobs" (
    "id" UUID NOT NULL DEFAULT gen_random_uuid(),
    "user_id" UUID,
    "listing_id" UUID,
    "applied_listing_id" UUID,
    "type" "AiJobType" NOT NULL,
    "status" "AiJobStatus" NOT NULL DEFAULT 'QUEUED',
    "draft_resolution" TEXT,
    "provider" TEXT NOT NULL DEFAULT 'gemini',
    "input_json" JSONB NOT NULL,
    "output_json" JSONB,
    "error_text" TEXT,
    "tokens_used" INTEGER,
    "latency_ms" INTEGER,
    "started_at" TIMESTAMPTZ(6),
    "completed_at" TIMESTAMPTZ(6),
    "version" INTEGER NOT NULL DEFAULT 1,
    "created_at" TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "ai_jobs_pkey" PRIMARY KEY ("id")
);

-- Table 42: price_valuations
CREATE TABLE "price_valuations" (
    "listing_id" UUID NOT NULL,
    "verdict" "PriceVerdict" NOT NULL,
    "p25_inr" INTEGER,
    "median_inr" INTEGER,
    "p75_inr" INTEGER,
    "sample_size" INTEGER NOT NULL DEFAULT 0,
    "radius_used_m" INTEGER,
    "peer_listing_ids" UUID[] NOT NULL DEFAULT ARRAY[]::UUID[],
    "explanation_en" TEXT NOT NULL,
    "explanation_ml" TEXT NOT NULL,
    "method_version" TEXT NOT NULL DEFAULT 'iqr_v1',
    "computed_at" TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "price_valuations_pkey" PRIMARY KEY ("listing_id")
);

-- Table 43: market_segment_stats
CREATE TABLE "market_segment_stats" (
    "id" UUID NOT NULL DEFAULT gen_random_uuid(),
    "bucket_date" DATE NOT NULL,
    "category_key" TEXT NOT NULL,
    "district" TEXT NOT NULL,
    "locality_slug" TEXT,
    "active_count" INTEGER NOT NULL,
    "sold_count_30d" INTEGER NOT NULL,
    "p25_inr" INTEGER,
    "median_inr" INTEGER,
    "p75_inr" INTEGER,
    "median_per_cent" INTEGER,
    "median_dom_days" DOUBLE PRECISION,
    "created_at" TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "market_segment_stats_pkey" PRIMARY KEY ("id")
);

-- Table 44: boosts
CREATE TABLE "boosts" (
    "id" UUID NOT NULL DEFAULT gen_random_uuid(),
    "listing_id" UUID NOT NULL,
    "user_id" UUID NOT NULL,
    "plan" "BoostPlan" NOT NULL,
    "status" "BoostStatus" NOT NULL DEFAULT 'PENDING_PAYMENT',
    "payment_status" "PaymentStatus" NOT NULL DEFAULT 'PENDING',
    "amount_inr" INTEGER NOT NULL,
    "provider" TEXT,
    "provider_order_id" TEXT,
    "provider_payment_id" TEXT,
    "starts_at" TIMESTAMPTZ(6),
    "ends_at" TIMESTAMPTZ(6),
    "version" INTEGER NOT NULL DEFAULT 1,
    "created_at" TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "boosts_pkey" PRIMARY KEY ("id")
);

-- Table 45: payment_webhook_events
CREATE TABLE "payment_webhook_events" (
    "event_id" TEXT NOT NULL,
    "provider" TEXT NOT NULL DEFAULT 'razorpay',
    "event_type" TEXT NOT NULL,
    "boost_id" UUID,
    "payment_status" "PaymentStatus" NOT NULL DEFAULT 'PENDING',
    "payload_json" JSONB NOT NULL,
    "processed_at" TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "created_at" TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "payment_webhook_events_pkey" PRIMARY KEY ("event_id")
);

-- Table 46: idempotency_keys
CREATE TABLE "idempotency_keys" (
    "key" TEXT NOT NULL,
    "request_hash" TEXT NOT NULL,
    "status" "IdempotencyStatus" NOT NULL DEFAULT 'IN_PROGRESS',
    "status_code" INTEGER,
    "response_json" JSONB,
    "expires_at" TIMESTAMPTZ(6) NOT NULL,
    "created_at" TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "idempotency_keys_pkey" PRIMARY KEY ("key")
);

-- Table 47: analytics_events
CREATE TABLE "analytics_events" (
    "id" UUID NOT NULL DEFAULT gen_random_uuid(),
    "event_name" TEXT NOT NULL,
    "user_id" UUID,
    "anonymous_id" TEXT,
    "session_id" TEXT,
    "mode_key" TEXT,
    "locale" "Language",
    "platform" "DevicePlatform",
    "app_version" TEXT,
    "properties" JSONB NOT NULL DEFAULT '{}',
    "occurred_at" TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "created_at" TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "analytics_events_pkey" PRIMARY KEY ("id")
);

-- ============================================================================
-- 3. UNIQUE & STANDARD B-TREE INDEXES (Prisma @unique, @@unique, @@index)
-- ============================================================================

-- users
CREATE UNIQUE INDEX "users_phone_e164_key" ON "users"("phone_e164");
CREATE UNIQUE INDEX "users_email_key" ON "users"("email");
CREATE INDEX "users_status_deleted_at_idx" ON "users"("status", "deleted_at");
CREATE INDEX "users_home_locality_id_idx" ON "users"("home_locality_id");
CREATE INDEX "users_last_active_at_idx" ON "users"("last_active_at" DESC);

-- auth_identities
CREATE UNIQUE INDEX "auth_identities_provider_provider_sub_key" ON "auth_identities"("provider", "provider_sub");
CREATE INDEX "auth_identities_user_id_idx" ON "auth_identities"("user_id");

-- otp_challenges
CREATE INDEX "otp_challenges_phone_e164_created_at_idx" ON "otp_challenges"("phone_e164", "created_at" DESC);
CREATE INDEX "otp_challenges_expires_at_idx" ON "otp_challenges"("expires_at");

-- refresh_tokens
CREATE UNIQUE INDEX "refresh_tokens_token_hash_key" ON "refresh_tokens"("token_hash");
CREATE INDEX "refresh_tokens_user_id_revoked_at_idx" ON "refresh_tokens"("user_id", "revoked_at");
CREATE INDEX "refresh_tokens_family_id_idx" ON "refresh_tokens"("family_id");
CREATE INDEX "refresh_tokens_expires_at_idx" ON "refresh_tokens"("expires_at");

-- devices
CREATE UNIQUE INDEX "devices_push_token_key" ON "devices"("push_token");
CREATE INDEX "devices_user_id_revoked_at_idx" ON "devices"("user_id", "revoked_at");

-- verifications
CREATE INDEX "verifications_user_id_type_status_idx" ON "verifications"("user_id", "type", "status");

-- user_consents
CREATE INDEX "user_consents_user_id_purpose_created_at_idx" ON "user_consents"("user_id", "purpose", "created_at" DESC);

-- modes
CREATE INDEX "modes_enabled_sort_order_idx" ON "modes"("enabled", "sort_order");

-- categories
CREATE UNIQUE INDEX "categories_key_key" ON "categories"("key");
CREATE INDEX "categories_mode_key_enabled_sort_order_idx" ON "categories"("mode_key", "enabled", "sort_order");
CREATE INDEX "categories_parent_id_idx" ON "categories"("parent_id");

-- localities
CREATE UNIQUE INDEX "localities_slug_key" ON "localities"("slug");
CREATE INDEX "localities_district_is_service_active_idx" ON "localities"("district", "is_service_active");
CREATE INDEX "localities_popularity_rank_idx" ON "localities"("popularity_rank");

-- listings
CREATE UNIQUE INDEX "listings_public_code_key" ON "listings"("public_code");
CREATE INDEX "listings_seller_id_status_updated_at_idx" ON "listings"("seller_id", "status", "updated_at" DESC);
CREATE INDEX "listings_mode_key_category_id_status_idx" ON "listings"("mode_key", "category_id", "status");
CREATE INDEX "listings_category_key_status_price_inr_idx" ON "listings"("category_key", "status", "price_inr");
CREATE INDEX "listings_expires_at_idx" ON "listings"("expires_at");
CREATE INDEX "listings_created_at_idx" ON "listings"("created_at" DESC);

-- listing_media
CREATE INDEX "listing_media_listing_id_sort_order_idx" ON "listing_media"("listing_id", "sort_order");
CREATE INDEX "listing_media_status_idx" ON "listing_media"("status");
CREATE INDEX "listing_media_phash_band0_idx" ON "listing_media"("phash_band0");
CREATE INDEX "listing_media_phash_band1_idx" ON "listing_media"("phash_band1");
CREATE INDEX "listing_media_phash_band2_idx" ON "listing_media"("phash_band2");
CREATE INDEX "listing_media_phash_band3_idx" ON "listing_media"("phash_band3");

-- listing_price_history
CREATE INDEX "listing_price_history_listing_id_changed_at_idx" ON "listing_price_history"("listing_id", "changed_at" DESC);

-- listing_stats_daily
CREATE INDEX "listing_stats_daily_day_idx" ON "listing_stats_daily"("day");

-- listing_questions
CREATE INDEX "listing_questions_listing_id_is_public_is_hidden_created_at_idx" ON "listing_questions"("listing_id", "is_public", "is_hidden", "created_at" DESC);
CREATE INDEX "listing_questions_asker_id_idx" ON "listing_questions"("asker_id");

-- watches
CREATE INDEX "watches_listing_id_idx" ON "watches"("listing_id");
CREATE INDEX "watches_user_id_created_at_idx" ON "watches"("user_id", "created_at" DESC);

-- saved_searches
CREATE INDEX "saved_searches_user_id_deleted_at_is_paused_idx" ON "saved_searches"("user_id", "deleted_at", "is_paused");
CREATE INDEX "saved_searches_mode_key_alert_frequency_is_paused_idx" ON "saved_searches"("mode_key", "alert_frequency", "is_paused");

-- saved_search_matches
CREATE INDEX "saved_search_matches_notified_at_idx" ON "saved_search_matches"("notified_at");

-- conversations
CREATE UNIQUE INDEX "conversations_last_message_id_key" ON "conversations"("last_message_id");
CREATE UNIQUE INDEX "conversations_listing_id_buyer_id_key" ON "conversations"("listing_id", "buyer_id");
CREATE INDEX "conversations_buyer_id_buyer_archived_last_message_at_idx" ON "conversations"("buyer_id", "buyer_archived", "last_message_at" DESC);
CREATE INDEX "conversations_seller_id_seller_archived_last_message_at_idx" ON "conversations"("seller_id", "seller_archived", "last_message_at" DESC);

-- messages
CREATE UNIQUE INDEX "messages_conversation_id_client_msg_id_key" ON "messages"("conversation_id", "client_msg_id");
CREATE INDEX "messages_conversation_id_created_at_idx" ON "messages"("conversation_id", "created_at" DESC);
CREATE INDEX "messages_sender_id_created_at_idx" ON "messages"("sender_id", "created_at" DESC);

-- offers
CREATE INDEX "offers_conversation_id_status_created_at_idx" ON "offers"("conversation_id", "status", "created_at" DESC);
CREATE INDEX "offers_listing_id_status_idx" ON "offers"("listing_id", "status");
CREATE INDEX "offers_status_expires_at_idx" ON "offers"("status", "expires_at");

-- visits
CREATE INDEX "visits_conversation_id_status_scheduled_at_idx" ON "visits"("conversation_id", "status", "scheduled_at");
CREATE INDEX "visits_status_scheduled_at_idx" ON "visits"("status", "scheduled_at");

-- safe_meet_spots
CREATE INDEX "safe_meet_spots_locality_id_enabled_idx" ON "safe_meet_spots"("locality_id", "enabled");

-- reviews
CREATE UNIQUE INDEX "reviews_conversation_id_reviewer_id_key" ON "reviews"("conversation_id", "reviewer_id");
CREATE INDEX "reviews_reviewee_id_is_hidden_created_at_idx" ON "reviews"("reviewee_id", "is_hidden", "created_at" DESC);

-- blocks
CREATE INDEX "blocks_blocked_id_idx" ON "blocks"("blocked_id");

-- reports
CREATE INDEX "reports_status_created_at_idx" ON "reports"("status", "created_at");
CREATE INDEX "reports_target_type_target_id_status_idx" ON "reports"("target_type", "target_id", "status");
CREATE INDEX "reports_reporter_id_idx" ON "reports"("reporter_id");

-- risk_signals
CREATE INDEX "risk_signals_target_type_target_id_resolved_at_idx" ON "risk_signals"("target_type", "target_id", "resolved_at");
CREATE INDEX "risk_signals_risk_level_created_at_idx" ON "risk_signals"("risk_level", "created_at" DESC);
CREATE INDEX "risk_signals_listing_id_idx" ON "risk_signals"("listing_id");

-- moderation_actions
CREATE INDEX "moderation_actions_target_type_target_id_created_at_idx" ON "moderation_actions"("target_type", "target_id", "created_at" DESC);
CREATE INDEX "moderation_actions_moderator_id_created_at_idx" ON "moderation_actions"("moderator_id", "created_at" DESC);

-- moderation_appeals
CREATE UNIQUE INDEX "moderation_appeals_moderation_action_id_key" ON "moderation_appeals"("moderation_action_id");
CREATE INDEX "moderation_appeals_status_created_at_idx" ON "moderation_appeals"("status", "created_at");
CREATE INDEX "moderation_appeals_appellant_id_created_at_idx" ON "moderation_appeals"("appellant_id", "created_at" DESC);
CREATE INDEX "moderation_appeals_reviewer_id_idx" ON "moderation_appeals"("reviewer_id");

-- banned_identity_hashes
CREATE UNIQUE INDEX "banned_identity_hashes_hash_type_identity_hash_key" ON "banned_identity_hashes"("hash_type", "identity_hash");
CREATE INDEX "banned_identity_hashes_expires_at_idx" ON "banned_identity_hashes"("expires_at");

-- grievance_tickets
CREATE UNIQUE INDEX "grievance_tickets_ticket_code_key" ON "grievance_tickets"("ticket_code");
CREATE INDEX "grievance_tickets_status_sla_due_at_idx" ON "grievance_tickets"("status", "sla_due_at");
CREATE INDEX "grievance_tickets_user_id_created_at_idx" ON "grievance_tickets"("user_id", "created_at" DESC);

-- notifications
CREATE UNIQUE INDEX "notifications_user_id_dedup_key_key" ON "notifications"("user_id", "dedup_key");
CREATE INDEX "notifications_user_id_read_at_created_at_idx" ON "notifications"("user_id", "read_at", "created_at" DESC);
CREATE INDEX "notifications_created_at_idx" ON "notifications"("created_at");

-- mcp_clients
CREATE UNIQUE INDEX "mcp_clients_client_id_key" ON "mcp_clients"("client_id");
CREATE INDEX "mcp_clients_owner_user_id_idx" ON "mcp_clients"("owner_user_id");

-- api_tokens
CREATE UNIQUE INDEX "api_tokens_token_hash_key" ON "api_tokens"("token_hash");
CREATE INDEX "api_tokens_user_id_revoked_at_idx" ON "api_tokens"("user_id", "revoked_at");
CREATE INDEX "api_tokens_client_id_idx" ON "api_tokens"("client_id");

-- oauth_authorization_codes
CREATE UNIQUE INDEX "oauth_authorization_codes_code_hash_key" ON "oauth_authorization_codes"("code_hash");
CREATE INDEX "oauth_authorization_codes_expires_at_idx" ON "oauth_authorization_codes"("expires_at");

-- oauth_refresh_tokens
CREATE UNIQUE INDEX "oauth_refresh_tokens_token_hash_key" ON "oauth_refresh_tokens"("token_hash");
CREATE INDEX "oauth_refresh_tokens_user_id_client_id_revoked_at_idx" ON "oauth_refresh_tokens"("user_id", "client_id", "revoked_at");
CREATE INDEX "oauth_refresh_tokens_family_id_idx" ON "oauth_refresh_tokens"("family_id");

-- oauth_consents
CREATE UNIQUE INDEX "oauth_consents_user_id_client_id_key" ON "oauth_consents"("user_id", "client_id");

-- agent_actions
CREATE INDEX "agent_actions_user_id_status_created_at_idx" ON "agent_actions"("user_id", "status", "created_at" DESC);
CREATE INDEX "agent_actions_status_expires_at_idx" ON "agent_actions"("status", "expires_at");

-- mcp_audit_logs
CREATE INDEX "mcp_audit_logs_user_id_created_at_idx" ON "mcp_audit_logs"("user_id", "created_at" DESC);
CREATE INDEX "mcp_audit_logs_client_id_created_at_idx" ON "mcp_audit_logs"("client_id", "created_at" DESC);
CREATE INDEX "mcp_audit_logs_tool_name_created_at_idx" ON "mcp_audit_logs"("tool_name", "created_at" DESC);

-- ai_jobs
CREATE INDEX "ai_jobs_user_id_type_created_at_idx" ON "ai_jobs"("user_id", "type", "created_at" DESC);
CREATE INDEX "ai_jobs_status_created_at_idx" ON "ai_jobs"("status", "created_at");

-- price_valuations
CREATE INDEX "price_valuations_computed_at_idx" ON "price_valuations"("computed_at");

-- market_segment_stats
CREATE UNIQUE INDEX "market_segment_stats_bucket_date_category_key_district_loca_key" ON "market_segment_stats"("bucket_date", "category_key", "district", "locality_slug");
CREATE INDEX "market_segment_stats_category_key_district_bucket_date_idx" ON "market_segment_stats"("category_key", "district", "bucket_date" DESC);

-- boosts
CREATE UNIQUE INDEX "boosts_provider_order_id_key" ON "boosts"("provider_order_id");
CREATE UNIQUE INDEX "boosts_provider_payment_id_key" ON "boosts"("provider_payment_id");
CREATE INDEX "boosts_listing_id_status_ends_at_idx" ON "boosts"("listing_id", "status", "ends_at");
CREATE INDEX "boosts_user_id_created_at_idx" ON "boosts"("user_id", "created_at" DESC);

-- payment_webhook_events
CREATE INDEX "payment_webhook_events_boost_id_idx" ON "payment_webhook_events"("boost_id");
CREATE INDEX "payment_webhook_events_processed_at_idx" ON "payment_webhook_events"("processed_at");

-- idempotency_keys
CREATE INDEX "idempotency_keys_expires_at_idx" ON "idempotency_keys"("expires_at");

-- analytics_events
CREATE INDEX "analytics_events_event_name_occurred_at_idx" ON "analytics_events"("event_name", "occurred_at" DESC);
CREATE INDEX "analytics_events_user_id_occurred_at_idx" ON "analytics_events"("user_id", "occurred_at" DESC);
CREATE INDEX "analytics_events_occurred_at_idx" ON "analytics_events"("occurred_at");

-- ============================================================================
-- 4. FOREIGN KEY CONSTRAINTS
-- ============================================================================

ALTER TABLE "users" ADD CONSTRAINT "users_home_locality_id_fkey" FOREIGN KEY ("home_locality_id") REFERENCES "localities"("id") ON DELETE SET NULL ON UPDATE CASCADE;

ALTER TABLE "auth_identities" ADD CONSTRAINT "auth_identities_user_id_fkey" FOREIGN KEY ("user_id") REFERENCES "users"("id") ON DELETE CASCADE ON UPDATE CASCADE;

ALTER TABLE "otp_challenges" ADD CONSTRAINT "otp_challenges_user_id_fkey" FOREIGN KEY ("user_id") REFERENCES "users"("id") ON DELETE CASCADE ON UPDATE CASCADE;

ALTER TABLE "refresh_tokens" ADD CONSTRAINT "refresh_tokens_user_id_fkey" FOREIGN KEY ("user_id") REFERENCES "users"("id") ON DELETE CASCADE ON UPDATE CASCADE;
ALTER TABLE "refresh_tokens" ADD CONSTRAINT "refresh_tokens_device_id_fkey" FOREIGN KEY ("device_id") REFERENCES "devices"("id") ON DELETE SET NULL ON UPDATE CASCADE;

ALTER TABLE "devices" ADD CONSTRAINT "devices_user_id_fkey" FOREIGN KEY ("user_id") REFERENCES "users"("id") ON DELETE CASCADE ON UPDATE CASCADE;

ALTER TABLE "verifications" ADD CONSTRAINT "verifications_user_id_fkey" FOREIGN KEY ("user_id") REFERENCES "users"("id") ON DELETE CASCADE ON UPDATE CASCADE;

ALTER TABLE "user_consents" ADD CONSTRAINT "user_consents_user_id_fkey" FOREIGN KEY ("user_id") REFERENCES "users"("id") ON DELETE CASCADE ON UPDATE CASCADE;

ALTER TABLE "categories" ADD CONSTRAINT "categories_mode_key_fkey" FOREIGN KEY ("mode_key") REFERENCES "modes"("key") ON DELETE RESTRICT ON UPDATE CASCADE;
ALTER TABLE "categories" ADD CONSTRAINT "categories_parent_id_fkey" FOREIGN KEY ("parent_id") REFERENCES "categories"("id") ON DELETE SET NULL ON UPDATE CASCADE;

ALTER TABLE "localities" ADD CONSTRAINT "localities_parent_id_fkey" FOREIGN KEY ("parent_id") REFERENCES "localities"("id") ON DELETE SET NULL ON UPDATE CASCADE;

ALTER TABLE "listings" ADD CONSTRAINT "listings_seller_id_fkey" FOREIGN KEY ("seller_id") REFERENCES "users"("id") ON DELETE RESTRICT ON UPDATE CASCADE;
ALTER TABLE "listings" ADD CONSTRAINT "listings_mode_key_fkey" FOREIGN KEY ("mode_key") REFERENCES "modes"("key") ON DELETE RESTRICT ON UPDATE CASCADE;
ALTER TABLE "listings" ADD CONSTRAINT "listings_category_id_fkey" FOREIGN KEY ("category_id") REFERENCES "categories"("id") ON DELETE RESTRICT ON UPDATE CASCADE;
ALTER TABLE "listings" ADD CONSTRAINT "listings_locality_id_fkey" FOREIGN KEY ("locality_id") REFERENCES "localities"("id") ON DELETE SET NULL ON UPDATE CASCADE;

ALTER TABLE "listing_media" ADD CONSTRAINT "listing_media_listing_id_fkey" FOREIGN KEY ("listing_id") REFERENCES "listings"("id") ON DELETE CASCADE ON UPDATE CASCADE;

ALTER TABLE "listing_embeddings" ADD CONSTRAINT "listing_embeddings_listing_id_fkey" FOREIGN KEY ("listing_id") REFERENCES "listings"("id") ON DELETE CASCADE ON UPDATE CASCADE;

ALTER TABLE "listing_price_history" ADD CONSTRAINT "listing_price_history_listing_id_fkey" FOREIGN KEY ("listing_id") REFERENCES "listings"("id") ON DELETE CASCADE ON UPDATE CASCADE;

ALTER TABLE "listing_stats_daily" ADD CONSTRAINT "listing_stats_daily_listing_id_fkey" FOREIGN KEY ("listing_id") REFERENCES "listings"("id") ON DELETE CASCADE ON UPDATE CASCADE;

ALTER TABLE "listing_questions" ADD CONSTRAINT "listing_questions_listing_id_fkey" FOREIGN KEY ("listing_id") REFERENCES "listings"("id") ON DELETE CASCADE ON UPDATE CASCADE;
ALTER TABLE "listing_questions" ADD CONSTRAINT "listing_questions_asker_id_fkey" FOREIGN KEY ("asker_id") REFERENCES "users"("id") ON DELETE CASCADE ON UPDATE CASCADE;
ALTER TABLE "listing_questions" ADD CONSTRAINT "listing_questions_answered_by_id_fkey" FOREIGN KEY ("answered_by_id") REFERENCES "users"("id") ON DELETE SET NULL ON UPDATE CASCADE;

ALTER TABLE "watches" ADD CONSTRAINT "watches_user_id_fkey" FOREIGN KEY ("user_id") REFERENCES "users"("id") ON DELETE CASCADE ON UPDATE CASCADE;
ALTER TABLE "watches" ADD CONSTRAINT "watches_listing_id_fkey" FOREIGN KEY ("listing_id") REFERENCES "listings"("id") ON DELETE CASCADE ON UPDATE CASCADE;

ALTER TABLE "saved_searches" ADD CONSTRAINT "saved_searches_user_id_fkey" FOREIGN KEY ("user_id") REFERENCES "users"("id") ON DELETE CASCADE ON UPDATE CASCADE;
ALTER TABLE "saved_searches" ADD CONSTRAINT "saved_searches_category_id_fkey" FOREIGN KEY ("category_id") REFERENCES "categories"("id") ON DELETE SET NULL ON UPDATE CASCADE;

ALTER TABLE "saved_search_matches" ADD CONSTRAINT "saved_search_matches_saved_search_id_fkey" FOREIGN KEY ("saved_search_id") REFERENCES "saved_searches"("id") ON DELETE CASCADE ON UPDATE CASCADE;
ALTER TABLE "saved_search_matches" ADD CONSTRAINT "saved_search_matches_listing_id_fkey" FOREIGN KEY ("listing_id") REFERENCES "listings"("id") ON DELETE CASCADE ON UPDATE CASCADE;

ALTER TABLE "conversations" ADD CONSTRAINT "conversations_listing_id_fkey" FOREIGN KEY ("listing_id") REFERENCES "listings"("id") ON DELETE CASCADE ON UPDATE CASCADE;
ALTER TABLE "conversations" ADD CONSTRAINT "conversations_buyer_id_fkey" FOREIGN KEY ("buyer_id") REFERENCES "users"("id") ON DELETE CASCADE ON UPDATE CASCADE;
ALTER TABLE "conversations" ADD CONSTRAINT "conversations_seller_id_fkey" FOREIGN KEY ("seller_id") REFERENCES "users"("id") ON DELETE CASCADE ON UPDATE CASCADE;
ALTER TABLE "conversations" ADD CONSTRAINT "conversations_last_message_id_fkey" FOREIGN KEY ("last_message_id") REFERENCES "messages"("id") ON DELETE SET NULL ON UPDATE CASCADE;

ALTER TABLE "messages" ADD CONSTRAINT "messages_conversation_id_fkey" FOREIGN KEY ("conversation_id") REFERENCES "conversations"("id") ON DELETE CASCADE ON UPDATE CASCADE;
ALTER TABLE "messages" ADD CONSTRAINT "messages_sender_id_fkey" FOREIGN KEY ("sender_id") REFERENCES "users"("id") ON DELETE SET NULL ON UPDATE CASCADE;

ALTER TABLE "offers" ADD CONSTRAINT "offers_conversation_id_fkey" FOREIGN KEY ("conversation_id") REFERENCES "conversations"("id") ON DELETE CASCADE ON UPDATE CASCADE;
ALTER TABLE "offers" ADD CONSTRAINT "offers_listing_id_fkey" FOREIGN KEY ("listing_id") REFERENCES "listings"("id") ON DELETE CASCADE ON UPDATE CASCADE;
ALTER TABLE "offers" ADD CONSTRAINT "offers_sender_id_fkey" FOREIGN KEY ("sender_id") REFERENCES "users"("id") ON DELETE CASCADE ON UPDATE CASCADE;
ALTER TABLE "offers" ADD CONSTRAINT "offers_counter_of_id_fkey" FOREIGN KEY ("counter_of_id") REFERENCES "offers"("id") ON DELETE SET NULL ON UPDATE CASCADE;

ALTER TABLE "visits" ADD CONSTRAINT "visits_conversation_id_fkey" FOREIGN KEY ("conversation_id") REFERENCES "conversations"("id") ON DELETE CASCADE ON UPDATE CASCADE;
ALTER TABLE "visits" ADD CONSTRAINT "visits_proposer_id_fkey" FOREIGN KEY ("proposer_id") REFERENCES "users"("id") ON DELETE CASCADE ON UPDATE CASCADE;
ALTER TABLE "visits" ADD CONSTRAINT "visits_safe_meet_spot_id_fkey" FOREIGN KEY ("safe_meet_spot_id") REFERENCES "safe_meet_spots"("id") ON DELETE SET NULL ON UPDATE CASCADE;

ALTER TABLE "safe_meet_spots" ADD CONSTRAINT "safe_meet_spots_locality_id_fkey" FOREIGN KEY ("locality_id") REFERENCES "localities"("id") ON DELETE SET NULL ON UPDATE CASCADE;

ALTER TABLE "reviews" ADD CONSTRAINT "reviews_conversation_id_fkey" FOREIGN KEY ("conversation_id") REFERENCES "conversations"("id") ON DELETE CASCADE ON UPDATE CASCADE;
ALTER TABLE "reviews" ADD CONSTRAINT "reviews_reviewer_id_fkey" FOREIGN KEY ("reviewer_id") REFERENCES "users"("id") ON DELETE CASCADE ON UPDATE CASCADE;
ALTER TABLE "reviews" ADD CONSTRAINT "reviews_reviewee_id_fkey" FOREIGN KEY ("reviewee_id") REFERENCES "users"("id") ON DELETE CASCADE ON UPDATE CASCADE;

ALTER TABLE "blocks" ADD CONSTRAINT "blocks_blocker_id_fkey" FOREIGN KEY ("blocker_id") REFERENCES "users"("id") ON DELETE CASCADE ON UPDATE CASCADE;
ALTER TABLE "blocks" ADD CONSTRAINT "blocks_blocked_id_fkey" FOREIGN KEY ("blocked_id") REFERENCES "users"("id") ON DELETE CASCADE ON UPDATE CASCADE;

ALTER TABLE "reports" ADD CONSTRAINT "reports_reporter_id_fkey" FOREIGN KEY ("reporter_id") REFERENCES "users"("id") ON DELETE CASCADE ON UPDATE CASCADE;
ALTER TABLE "reports" ADD CONSTRAINT "reports_target_listing_id_fkey" FOREIGN KEY ("target_listing_id") REFERENCES "listings"("id") ON DELETE CASCADE ON UPDATE CASCADE;
ALTER TABLE "reports" ADD CONSTRAINT "reports_target_user_id_fkey" FOREIGN KEY ("target_user_id") REFERENCES "users"("id") ON DELETE CASCADE ON UPDATE CASCADE;
ALTER TABLE "reports" ADD CONSTRAINT "reports_target_message_id_fkey" FOREIGN KEY ("target_message_id") REFERENCES "messages"("id") ON DELETE CASCADE ON UPDATE CASCADE;

ALTER TABLE "risk_signals" ADD CONSTRAINT "risk_signals_listing_id_fkey" FOREIGN KEY ("listing_id") REFERENCES "listings"("id") ON DELETE CASCADE ON UPDATE CASCADE;
ALTER TABLE "risk_signals" ADD CONSTRAINT "risk_signals_user_id_fkey" FOREIGN KEY ("user_id") REFERENCES "users"("id") ON DELETE CASCADE ON UPDATE CASCADE;
ALTER TABLE "risk_signals" ADD CONSTRAINT "risk_signals_message_id_fkey" FOREIGN KEY ("message_id") REFERENCES "messages"("id") ON DELETE CASCADE ON UPDATE CASCADE;

ALTER TABLE "moderation_actions" ADD CONSTRAINT "moderation_actions_moderator_id_fkey" FOREIGN KEY ("moderator_id") REFERENCES "users"("id") ON DELETE RESTRICT ON UPDATE CASCADE;
ALTER TABLE "moderation_actions" ADD CONSTRAINT "moderation_actions_report_id_fkey" FOREIGN KEY ("report_id") REFERENCES "reports"("id") ON DELETE SET NULL ON UPDATE CASCADE;
ALTER TABLE "moderation_actions" ADD CONSTRAINT "moderation_actions_target_listing_id_fkey" FOREIGN KEY ("target_listing_id") REFERENCES "listings"("id") ON DELETE SET NULL ON UPDATE CASCADE;
ALTER TABLE "moderation_actions" ADD CONSTRAINT "moderation_actions_target_user_id_fkey" FOREIGN KEY ("target_user_id") REFERENCES "users"("id") ON DELETE SET NULL ON UPDATE CASCADE;
ALTER TABLE "moderation_actions" ADD CONSTRAINT "moderation_actions_target_message_id_fkey" FOREIGN KEY ("target_message_id") REFERENCES "messages"("id") ON DELETE SET NULL ON UPDATE CASCADE;

ALTER TABLE "moderation_appeals" ADD CONSTRAINT "moderation_appeals_moderation_action_id_fkey" FOREIGN KEY ("moderation_action_id") REFERENCES "moderation_actions"("id") ON DELETE RESTRICT ON UPDATE CASCADE;
ALTER TABLE "moderation_appeals" ADD CONSTRAINT "moderation_appeals_appellant_id_fkey" FOREIGN KEY ("appellant_id") REFERENCES "users"("id") ON DELETE CASCADE ON UPDATE CASCADE;
ALTER TABLE "moderation_appeals" ADD CONSTRAINT "moderation_appeals_reviewer_id_fkey" FOREIGN KEY ("reviewer_id") REFERENCES "users"("id") ON DELETE SET NULL ON UPDATE CASCADE;

ALTER TABLE "banned_identity_hashes" ADD CONSTRAINT "banned_identity_hashes_moderation_action_id_fkey" FOREIGN KEY ("moderation_action_id") REFERENCES "moderation_actions"("id") ON DELETE SET NULL ON UPDATE CASCADE;

ALTER TABLE "grievance_tickets" ADD CONSTRAINT "grievance_tickets_user_id_fkey" FOREIGN KEY ("user_id") REFERENCES "users"("id") ON DELETE SET NULL ON UPDATE CASCADE;
ALTER TABLE "grievance_tickets" ADD CONSTRAINT "grievance_tickets_assigned_to_id_fkey" FOREIGN KEY ("assigned_to_id") REFERENCES "users"("id") ON DELETE SET NULL ON UPDATE CASCADE;

ALTER TABLE "notifications" ADD CONSTRAINT "notifications_user_id_fkey" FOREIGN KEY ("user_id") REFERENCES "users"("id") ON DELETE CASCADE ON UPDATE CASCADE;

ALTER TABLE "mcp_clients" ADD CONSTRAINT "mcp_clients_owner_user_id_fkey" FOREIGN KEY ("owner_user_id") REFERENCES "users"("id") ON DELETE SET NULL ON UPDATE CASCADE;

ALTER TABLE "api_tokens" ADD CONSTRAINT "api_tokens_user_id_fkey" FOREIGN KEY ("user_id") REFERENCES "users"("id") ON DELETE CASCADE ON UPDATE CASCADE;
ALTER TABLE "api_tokens" ADD CONSTRAINT "api_tokens_client_id_fkey" FOREIGN KEY ("client_id") REFERENCES "mcp_clients"("id") ON DELETE SET NULL ON UPDATE CASCADE;

ALTER TABLE "oauth_authorization_codes" ADD CONSTRAINT "oauth_authorization_codes_client_id_fkey" FOREIGN KEY ("client_id") REFERENCES "mcp_clients"("id") ON DELETE CASCADE ON UPDATE CASCADE;
ALTER TABLE "oauth_authorization_codes" ADD CONSTRAINT "oauth_authorization_codes_user_id_fkey" FOREIGN KEY ("user_id") REFERENCES "users"("id") ON DELETE CASCADE ON UPDATE CASCADE;

ALTER TABLE "oauth_refresh_tokens" ADD CONSTRAINT "oauth_refresh_tokens_client_id_fkey" FOREIGN KEY ("client_id") REFERENCES "mcp_clients"("id") ON DELETE CASCADE ON UPDATE CASCADE;
ALTER TABLE "oauth_refresh_tokens" ADD CONSTRAINT "oauth_refresh_tokens_user_id_fkey" FOREIGN KEY ("user_id") REFERENCES "users"("id") ON DELETE CASCADE ON UPDATE CASCADE;

ALTER TABLE "oauth_consents" ADD CONSTRAINT "oauth_consents_user_id_fkey" FOREIGN KEY ("user_id") REFERENCES "users"("id") ON DELETE CASCADE ON UPDATE CASCADE;
ALTER TABLE "oauth_consents" ADD CONSTRAINT "oauth_consents_client_id_fkey" FOREIGN KEY ("client_id") REFERENCES "mcp_clients"("id") ON DELETE CASCADE ON UPDATE CASCADE;

ALTER TABLE "agent_actions" ADD CONSTRAINT "agent_actions_user_id_fkey" FOREIGN KEY ("user_id") REFERENCES "users"("id") ON DELETE CASCADE ON UPDATE CASCADE;
ALTER TABLE "agent_actions" ADD CONSTRAINT "agent_actions_client_id_fkey" FOREIGN KEY ("client_id") REFERENCES "mcp_clients"("id") ON DELETE SET NULL ON UPDATE CASCADE;
ALTER TABLE "agent_actions" ADD CONSTRAINT "agent_actions_listing_id_fkey" FOREIGN KEY ("listing_id") REFERENCES "listings"("id") ON DELETE SET NULL ON UPDATE CASCADE;

ALTER TABLE "mcp_audit_logs" ADD CONSTRAINT "mcp_audit_logs_user_id_fkey" FOREIGN KEY ("user_id") REFERENCES "users"("id") ON DELETE SET NULL ON UPDATE CASCADE;
ALTER TABLE "mcp_audit_logs" ADD CONSTRAINT "mcp_audit_logs_client_id_fkey" FOREIGN KEY ("client_id") REFERENCES "mcp_clients"("id") ON DELETE SET NULL ON UPDATE CASCADE;
ALTER TABLE "mcp_audit_logs" ADD CONSTRAINT "mcp_audit_logs_api_token_id_fkey" FOREIGN KEY ("api_token_id") REFERENCES "api_tokens"("id") ON DELETE SET NULL ON UPDATE CASCADE;

ALTER TABLE "ai_jobs" ADD CONSTRAINT "ai_jobs_user_id_fkey" FOREIGN KEY ("user_id") REFERENCES "users"("id") ON DELETE SET NULL ON UPDATE CASCADE;
ALTER TABLE "ai_jobs" ADD CONSTRAINT "ai_jobs_applied_listing_id_fkey" FOREIGN KEY ("applied_listing_id") REFERENCES "listings"("id") ON DELETE SET NULL ON UPDATE CASCADE;

ALTER TABLE "price_valuations" ADD CONSTRAINT "price_valuations_listing_id_fkey" FOREIGN KEY ("listing_id") REFERENCES "listings"("id") ON DELETE CASCADE ON UPDATE CASCADE;

ALTER TABLE "boosts" ADD CONSTRAINT "boosts_listing_id_fkey" FOREIGN KEY ("listing_id") REFERENCES "listings"("id") ON DELETE CASCADE ON UPDATE CASCADE;
ALTER TABLE "boosts" ADD CONSTRAINT "boosts_user_id_fkey" FOREIGN KEY ("user_id") REFERENCES "users"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

ALTER TABLE "payment_webhook_events" ADD CONSTRAINT "payment_webhook_events_boost_id_fkey" FOREIGN KEY ("boost_id") REFERENCES "boosts"("id") ON DELETE SET NULL ON UPDATE CASCADE;
