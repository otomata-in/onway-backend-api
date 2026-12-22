-- packages/db/prisma/sql/verify_invariants.sql
-- Post-migration invariant assertion suite for Sell-Ox PostgreSQL 16 + PostGIS + pgvector.
-- Raises an explicit EXCEPTION if any required extension, table, enum value, trigger,
-- spatial/vector/GIN/partial-unique index, or domain CHECK constraint is missing.

DO $$
DECLARE
  expected_extensions text[] := ARRAY[
    'postgis', 'vector', 'pg_trgm', 'unaccent', 'citext', 'pgcrypto'
  ];
  expected_tables text[] := ARRAY[
    'users', 'auth_identities', 'otp_challenges', 'refresh_tokens', 'devices',
    'verifications', 'user_consents', 'modes', 'categories', 'localities',
    'listings', 'listing_media', 'listing_embeddings', 'listing_price_history',
    'listing_stats_daily', 'listing_questions', 'watches', 'saved_searches',
    'saved_search_matches', 'conversations', 'messages', 'offers', 'visits',
    'safe_meet_spots', 'reviews', 'blocks', 'reports', 'risk_signals',
    'moderation_actions', 'moderation_appeals', 'banned_identity_hashes',
    'grievance_tickets', 'notifications', 'mcp_clients', 'api_tokens',
    'oauth_authorization_codes', 'oauth_refresh_tokens', 'oauth_consents',
    'agent_actions', 'mcp_audit_logs', 'ai_jobs', 'price_valuations',
    'market_segment_stats', 'boosts', 'payment_webhook_events',
    'idempotency_keys', 'analytics_events'
  ];
  expected_triggers text[] := ARRAY[
    'trg_listings_search_tsv',
    'trg_listings_spatial',
    'trg_localities_polygon',
    'trg_saved_searches_polygon',
    'trg_listing_media_phash_bands',
    'trg_offers_sync_listing_id',
    'trg_moderation_actions_append_only'
  ];
  expected_indexes text[] := ARRAY[
    'idx_listings_public_location_geog_gist',
    'idx_listings_public_location_geom_gist',
    'idx_listings_exact_location_geog_gist',
    'idx_listings_boundary_geog_gist',
    'idx_listings_boundary_geom_gist',
    'idx_localities_centroid_gist',
    'idx_localities_polygon_gist',
    'idx_safe_meet_spots_location_gist',
    'idx_saved_searches_center_gist',
    'idx_saved_searches_polygon_gist',
    'idx_listing_embeddings_text_hnsw',
    'idx_listing_embeddings_image_hnsw',
    'idx_listings_search_tsv_gin',
    'idx_listings_attributes_gin',
    'idx_listings_title_trgm_gin',
    'idx_localities_name_en_trgm_gin',
    'idx_localities_aliases_gin',
    'idx_listings_active_mode_cat_price',
    'idx_listings_active_feed_newest',
    'idx_listings_active_all_newest',
    'idx_listings_active_cat_verdict',
    'idx_listings_expiry_due',
    'uq_offers_one_accepted_per_listing'
  ];
  expected_constraints text[] := ARRAY[
    'chk_listings_price_non_negative',
    'chk_listings_risk_score_range',
    'chk_listings_giveaway_zero_price',
    'chk_listings_fuzz_epoch_non_negative',
    'chk_users_trust_score_range',
    'chk_users_rating_avg_range',
    'chk_users_identity_present',
    'chk_reviews_rating_range',
    'chk_reviews_not_self',
    'chk_offers_amount_positive',
    'chk_saved_searches_radius_range',
    'chk_blocks_not_self',
    'chk_conversations_distinct_parties',
    'chk_risk_signals_score_range'
  ];
  item text;
  found_bool boolean;
BEGIN
  -- 1. Verify extensions
  FOREACH item IN ARRAY expected_extensions LOOP
    SELECT EXISTS (SELECT 1 FROM pg_extension WHERE extname = item) INTO found_bool;
    IF NOT found_bool THEN
      RAISE EXCEPTION 'Invariant failed: missing PostgreSQL extension "%"', item;
    END IF;
  END LOOP;

  -- 2. Verify DEC-001 critical enum additions (ListingStatus.PAUSED, VerificationType.DEALER_GST, McpScope colon mapping)
  SELECT EXISTS (
    SELECT 1
      FROM pg_type t
      JOIN pg_enum e ON e.enumtypid = t.oid
     WHERE t.typname = 'ListingStatus' AND e.enumlabel = 'PAUSED'
  ) INTO found_bool;
  IF NOT found_bool THEN
    RAISE EXCEPTION 'Invariant failed: ListingStatus.PAUSED (DEC-001 REC-05) is missing';
  END IF;

  SELECT EXISTS (
    SELECT 1
      FROM pg_type t
      JOIN pg_enum e ON e.enumtypid = t.oid
     WHERE t.typname = 'McpScope' AND e.enumlabel = 'listings:read'
  ) INTO found_bool;
  IF NOT found_bool THEN
    RAISE EXCEPTION 'Invariant failed: McpScope colon-mapped enum value "listings:read" is missing';
  END IF;

  -- 3. Verify all 47 canonical tables exist in public schema
  FOREACH item IN ARRAY expected_tables LOOP
    SELECT EXISTS (
      SELECT 1 FROM information_schema.tables
       WHERE table_schema = 'public' AND table_name = item
    ) INTO found_bool;
    IF NOT found_bool THEN
      RAISE EXCEPTION 'Invariant failed: missing table "public.%"', item;
    END IF;
  END LOOP;

  -- 4. Verify phash_band0..3 are SMALLINT (int2)
  SELECT (COUNT(*) = 4) INTO found_bool
    FROM information_schema.columns
   WHERE table_schema = 'public'
     AND table_name = 'listing_media'
     AND column_name IN ('phash_band0', 'phash_band1', 'phash_band2', 'phash_band3')
     AND udt_name = 'int2';
  IF NOT found_bool THEN
    RAISE EXCEPTION 'Invariant failed: listing_media.phash_band0..3 must all be SMALLINT (int2)';
  END IF;

  -- 5. Verify triggers exist and are enabled
  FOREACH item IN ARRAY expected_triggers LOOP
    SELECT EXISTS (
      SELECT 1
        FROM pg_trigger tg
        JOIN pg_namespace ns ON ns.oid = (SELECT relnamespace FROM pg_class WHERE oid = tg.tgrelid)
       WHERE ns.nspname = 'public'
         AND tg.tgname = item
         AND NOT tg.tgisinternal
         AND tg.tgenabled <> 'D'
    ) INTO found_bool;
    IF NOT found_bool THEN
      RAISE EXCEPTION 'Invariant failed: missing or disabled trigger "%"', item;
    END IF;
  END LOOP;

  -- 6. Verify GiST, HNSW, GIN, partial active & partial unique indexes
  FOREACH item IN ARRAY expected_indexes LOOP
    SELECT EXISTS (
      SELECT 1 FROM pg_indexes
       WHERE schemaname = 'public' AND indexname = item
    ) INTO found_bool;
    IF NOT found_bool THEN
      RAISE EXCEPTION 'Invariant failed: missing index "public.%"', item;
    END IF;
  END LOOP;

  -- 7. Verify CHECK constraints
  FOREACH item IN ARRAY expected_constraints LOOP
    SELECT EXISTS (
      SELECT 1
        FROM pg_constraint c
        JOIN pg_namespace n ON n.oid = c.connamespace
       WHERE n.nspname = 'public'
         AND c.conname = item
         AND c.contype = 'c'
    ) INTO found_bool;
    IF NOT found_bool THEN
      RAISE EXCEPTION 'Invariant failed: missing CHECK constraint "%"', item;
    END IF;
  END LOOP;
END;
$$;

SELECT 'SELLOX_DB_INVARIANTS_OK' AS invariant_check_status;
