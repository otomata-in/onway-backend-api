-- 0002_spatial_triggers_and_indexes/migration.sql
-- Canonical Sell-Ox PostGIS Spatial Triggers, Bilingual Weighted FTS,
-- 64-Bit pHash Signed SMALLINT Bands, Offer Mutual-Exclusivity Guard,
-- Immutable Moderation Audit Trigger, GiST/HNSW/GIN/Partial Indexes & CHECK Constraints.
-- Spec References: 03 §4.1–4.4, 03 §5.1–5.2, 10 §7.4, 10 §16.4, 11 §8.3, DEC-001.

-- ============================================================================
-- 1. IMMUTABLE UNACCENT & SEARCHABLE JSONB ATTRIBUTE WRAPPERS (03 §4.1–4.2)
-- ============================================================================

-- PostgreSQL's built-in unaccent(text) is marked STABLE, preventing its use in
-- expression indexes. Wrap with explicit dictionary qualification as IMMUTABLE.
CREATE OR REPLACE FUNCTION public.sellox_unaccent(input text)
RETURNS text
LANGUAGE sql
IMMUTABLE
PARALLEL SAFE
STRICT
AS $$
  SELECT public.unaccent('public.unaccent', input);
$$;

CREATE OR REPLACE FUNCTION public.sellox_extract_attr_text(attrs jsonb)
RETURNS text
LANGUAGE sql
IMMUTABLE
PARALLEL SAFE
AS $$
  SELECT COALESCE(
    NULLIF(
      CONCAT_WS(
        ' ',
        attrs->>'brand',
        attrs->>'model',
        attrs->>'variant',
        attrs->>'fuel',
        attrs->>'transmission',
        attrs->>'body_type',
        attrs->>'processor',
        attrs->>'material',
        attrs->>'facing',
        attrs->>'water_source',
        attrs->>'ownership',
        attrs->>'color',
        attrs->>'furnishing',
        attrs->>'registration_state',
        attrs->>'area_unit'
      ),
      ''
    ),
    ''
  );
$$;

-- ============================================================================
-- 2. WEIGHTED BILINGUAL FULL-TEXT SEARCH TRIGGER (`listings.search_tsv`, 03 §4.2)
--    Weight A: title
--    Weight B: locality_name, district, category_key, categories.name_en/name_ml
--    Weight C: description + curated attributes JSONB text
--    Dual dictionary ('english' stemming + 'simple' preserving Malayalam & codes)
-- ============================================================================

CREATE OR REPLACE FUNCTION public.sellox_listings_tsv_trigger()
RETURNS trigger
LANGUAGE plpgsql
AS $$
DECLARE
  cat_en text := '';
  cat_ml text := '';
  weight_a_text text;
  weight_b_text text;
  weight_c_text text;
BEGIN
  IF NEW.category_id IS NOT NULL THEN
    SELECT c.name_en, c.name_ml
      INTO cat_en, cat_ml
      FROM public.categories c
     WHERE c.id = NEW.category_id;
  END IF;

  weight_a_text := public.sellox_unaccent(COALESCE(NEW.title, ''));
  weight_b_text := public.sellox_unaccent(
    CONCAT_WS(' ', NEW.locality_name, NEW.district, REPLACE(NEW.category_key, '.', ' '), cat_en, cat_ml)
  );
  weight_c_text := public.sellox_unaccent(
    CONCAT_WS(' ', NEW.description, public.sellox_extract_attr_text(COALESCE(NEW.attributes, '{}'::jsonb)))
  );

  NEW.search_tsv :=
    setweight(to_tsvector('english', weight_a_text), 'A') ||
    setweight(to_tsvector('simple',  weight_a_text), 'A') ||
    setweight(to_tsvector('english', weight_b_text), 'B') ||
    setweight(to_tsvector('simple',  weight_b_text), 'B') ||
    setweight(to_tsvector('english', weight_c_text), 'C') ||
    setweight(to_tsvector('simple',  weight_c_text), 'C');

  RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS trg_listings_search_tsv ON public.listings;
CREATE TRIGGER trg_listings_search_tsv
  BEFORE INSERT OR UPDATE OF title, description, locality_name, district, category_id, category_key, attributes
  ON public.listings
  FOR EACH ROW
  EXECUTE FUNCTION public.sellox_listings_tsv_trigger();

-- ============================================================================
-- 3. POSTGIS SPATIAL TRIGGERS (03 §4.3, 12 §5.1 SP-01/SP-02)
--    - Enforces SRID 4326 non-empty Points on location & public_location
--    - Syncs public_lat / public_lng from public_location
--    - Validates & normalizes boundary via ST_MakeValid + ST_ForcePolygonCCW
--    - Rejects degenerate <= 0 m² polygons
--    - Computes boundary_area_cent = ROUND((ST_Area(boundary) / 40.468564224)::numeric, 2)
-- ============================================================================

CREATE OR REPLACE FUNCTION public.sellox_listings_spatial_trigger()
RETURNS trigger
LANGUAGE plpgsql
AS $$
DECLARE
  loc_g geometry;
  pub_g geometry;
  g geometry;
  area_sqm double precision;
BEGIN
  -- 1. Validate & normalize private exact location (Point, SRID 4326)
  IF NEW.location IS NULL OR ST_IsEmpty(NEW.location::geometry) THEN
    RAISE EXCEPTION 'listings.location must be a non-empty SRID 4326 Point';
  END IF;

  loc_g := NEW.location::geometry;
  IF ST_GeometryType(loc_g) <> 'ST_Point' THEN
    RAISE EXCEPTION 'listings.location must be a Point geometry, got %', ST_GeometryType(loc_g);
  END IF;
  IF ST_SRID(loc_g) <> 4326 THEN
    loc_g := ST_SetSRID(loc_g, 4326);
    NEW.location := loc_g::geography;
  END IF;

  -- If seller explicitly chose EXACT precision and omitted public_location, mirror location
  IF NEW.location_precision = 'EXACT' AND NEW.public_location IS NULL THEN
    NEW.public_location := NEW.location;
  END IF;

  -- 2. Validate & normalize public_location (Point, SRID 4326)
  IF NEW.public_location IS NULL OR ST_IsEmpty(NEW.public_location::geometry) THEN
    RAISE EXCEPTION 'listings.public_location must be a non-empty SRID 4326 Point';
  END IF;

  pub_g := NEW.public_location::geometry;
  IF ST_GeometryType(pub_g) <> 'ST_Point' THEN
    RAISE EXCEPTION 'listings.public_location must be a Point geometry, got %', ST_GeometryType(pub_g);
  END IF;
  IF ST_SRID(pub_g) <> 4326 THEN
    pub_g := ST_SetSRID(pub_g, 4326);
    NEW.public_location := pub_g::geography;
  END IF;

  -- Sync safe scalar coordinates from public_location for typed Prisma reads
  NEW.public_lng := ST_X(pub_g);
  NEW.public_lat := ST_Y(pub_g);

  -- 3. Validate & normalize optional property boundary polygon; compute area in cents
  --    1 acre = 4046.8564224 m² = 100 cents => 1 cent = 40.468564224 m²
  IF NEW.boundary IS NOT NULL THEN
    g := ST_MakeValid(ST_SetSRID(NEW.boundary::geometry, 4326));
    IF ST_IsEmpty(g) THEN
      RAISE EXCEPTION 'listings.boundary must not be empty';
    END IF;

    IF ST_GeometryType(g) <> 'ST_Polygon' THEN
      g := ST_CollectionExtract(g, 3);
      IF g IS NULL OR ST_IsEmpty(g) OR ST_NumGeometries(g) = 0 THEN
        RAISE EXCEPTION 'listings.boundary must resolve to a valid Polygon (SRID 4326)';
      END IF;
      g := ST_GeometryN(g, 1);
    END IF;

    g := ST_ForcePolygonCCW(g);
    NEW.boundary := g::geography;
    area_sqm := ST_Area(NEW.boundary);

    IF area_sqm IS NULL OR area_sqm <= 0 THEN
      RAISE EXCEPTION 'listings.boundary area must be > 0 m²';
    END IF;

    NEW.boundary_area_cent := ROUND((area_sqm / 40.468564224)::numeric, 2)::double precision;
  ELSE
    NEW.boundary_area_cent := NULL;
  END IF;

  RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS trg_listings_spatial ON public.listings;
CREATE TRIGGER trg_listings_spatial
  BEFORE INSERT OR UPDATE OF location, public_location, boundary, location_precision
  ON public.listings
  FOR EACH ROW
  EXECUTE FUNCTION public.sellox_listings_spatial_trigger();

-- Normalize polygons on localities and saved_searches via ST_MakeValid + ST_ForcePolygonCCW
CREATE OR REPLACE FUNCTION public.sellox_normalize_polygon_trigger()
RETURNS trigger
LANGUAGE plpgsql
AS $$
DECLARE
  g geometry;
  area_sqm double precision;
BEGIN
  IF NEW.polygon IS NOT NULL THEN
    g := ST_MakeValid(ST_SetSRID(NEW.polygon::geometry, 4326));
    IF ST_IsEmpty(g) THEN
      RAISE EXCEPTION 'polygon must not be empty';
    END IF;

    IF ST_GeometryType(g) <> 'ST_Polygon' THEN
      g := ST_CollectionExtract(g, 3);
      IF g IS NULL OR ST_IsEmpty(g) OR ST_NumGeometries(g) = 0 THEN
        RAISE EXCEPTION 'polygon must resolve to a valid Polygon (SRID 4326)';
      END IF;
      g := ST_GeometryN(g, 1);
    END IF;

    g := ST_ForcePolygonCCW(g);
    NEW.polygon := g::geography;
    area_sqm := ST_Area(NEW.polygon);

    IF area_sqm IS NULL OR area_sqm <= 0 THEN
      RAISE EXCEPTION 'polygon area must be > 0 m²';
    END IF;
  END IF;
  RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS trg_localities_polygon ON public.localities;
CREATE TRIGGER trg_localities_polygon
  BEFORE INSERT OR UPDATE OF polygon
  ON public.localities
  FOR EACH ROW
  EXECUTE FUNCTION public.sellox_normalize_polygon_trigger();

DROP TRIGGER IF EXISTS trg_saved_searches_polygon ON public.saved_searches;
CREATE TRIGGER trg_saved_searches_polygon
  BEFORE INSERT OR UPDATE OF polygon
  ON public.saved_searches
  FOR EACH ROW
  EXECUTE FUNCTION public.sellox_normalize_polygon_trigger();

-- ============================================================================
-- 4. 64-BIT pHASH -> 4x16-BIT SIGNED SMALLINT BANDS TRIGGER (03 §4.4)
-- ============================================================================

-- Converts low 16 bits of a 64-bit integer into two's-complement signed SMALLINT (-32768..32767)
CREATE OR REPLACE FUNCTION public.sellox_u16_to_i16(val bigint)
RETURNS smallint
LANGUAGE sql
IMMUTABLE
PARALLEL SAFE
STRICT
AS $$
  SELECT (
    CASE
      WHEN (val & 65535) >= 32768 THEN (val & 65535) - 65536
      ELSE (val & 65535)
    END
  )::smallint;
$$;

CREATE OR REPLACE FUNCTION public.sellox_listing_media_phash_bands_trigger()
RETURNS trigger
LANGUAGE plpgsql
AS $$
BEGIN
  IF NEW.phash IS NOT NULL THEN
    NEW.phash_band0 := public.sellox_u16_to_i16(NEW.phash >> 48);
    NEW.phash_band1 := public.sellox_u16_to_i16(NEW.phash >> 32);
    NEW.phash_band2 := public.sellox_u16_to_i16(NEW.phash >> 16);
    NEW.phash_band3 := public.sellox_u16_to_i16(NEW.phash);
  ELSE
    NEW.phash_band0 := NULL;
    NEW.phash_band1 := NULL;
    NEW.phash_band2 := NULL;
    NEW.phash_band3 := NULL;
  END IF;
  RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS trg_listing_media_phash_bands ON public.listing_media;
CREATE TRIGGER trg_listing_media_phash_bands
  BEFORE INSERT OR UPDATE OF phash
  ON public.listing_media
  FOR EACH ROW
  EXECUTE FUNCTION public.sellox_listing_media_phash_bands_trigger();

-- ============================================================================
-- 5. OFFER LISTING_ID SYNC & APPEND-ONLY MODERATION AUDIT TRIGGERS (10 §7.4, 11 §8.3)
-- ============================================================================

-- Guarantees offers.listing_id always mirrors conversations.listing_id so
-- uq_offers_one_accepted_per_listing enforces mutual exclusivity across conversations.
CREATE OR REPLACE FUNCTION public.sellox_offers_sync_listing_id_trigger()
RETURNS trigger
LANGUAGE plpgsql
AS $$
DECLARE
  conv_listing_id uuid;
BEGIN
  SELECT c.listing_id
    INTO conv_listing_id
    FROM public.conversations c
   WHERE c.id = NEW.conversation_id;

  IF conv_listing_id IS NULL THEN
    RAISE EXCEPTION 'offers.conversation_id % does not reference an existing conversation', NEW.conversation_id;
  END IF;

  IF NEW.listing_id IS NULL THEN
    NEW.listing_id := conv_listing_id;
  ELSIF NEW.listing_id <> conv_listing_id THEN
    RAISE EXCEPTION 'offers.listing_id (%) must match conversations.listing_id (%)', NEW.listing_id, conv_listing_id;
  END IF;

  RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS trg_offers_sync_listing_id ON public.offers;
CREATE TRIGGER trg_offers_sync_listing_id
  BEFORE INSERT OR UPDATE OF conversation_id, listing_id
  ON public.offers
  FOR EACH ROW
  EXECUTE FUNCTION public.sellox_offers_sync_listing_id_trigger();

-- Enforces immutable append-only audit trail on moderation_actions
CREATE OR REPLACE FUNCTION public.sellox_forbid_moderation_action_mutation()
RETURNS trigger
LANGUAGE plpgsql
AS $$
BEGIN
  RAISE EXCEPTION 'moderation_actions is append-only; record a counter-action (RESTORE/UNSUSPEND_USER) instead of %', TG_OP;
END;
$$;

DROP TRIGGER IF EXISTS trg_moderation_actions_append_only ON public.moderation_actions;
CREATE TRIGGER trg_moderation_actions_append_only
  BEFORE UPDATE OR DELETE
  ON public.moderation_actions
  FOR EACH ROW
  EXECUTE FUNCTION public.sellox_forbid_moderation_action_mutation();

-- ============================================================================
-- 6. SPATIAL GiST, VECTOR HNSW, GIN, PARTIAL ACTIVE & UNIQUE INDEXES (03 §5.1)
-- ============================================================================

-- 6.1 Spatial GiST Indexes
CREATE INDEX IF NOT EXISTS idx_listings_public_location_geog_gist
  ON public.listings USING GIST (public_location)
  WHERE status = 'ACTIVE' AND deleted_at IS NULL;

CREATE INDEX IF NOT EXISTS idx_listings_public_location_geom_gist
  ON public.listings USING GIST ((public_location::geometry))
  WHERE status = 'ACTIVE' AND deleted_at IS NULL;

CREATE INDEX IF NOT EXISTS idx_listings_exact_location_geog_gist
  ON public.listings USING GIST (location)
  WHERE deleted_at IS NULL;

CREATE INDEX IF NOT EXISTS idx_listings_boundary_geog_gist
  ON public.listings USING GIST (boundary)
  WHERE boundary IS NOT NULL AND status = 'ACTIVE' AND deleted_at IS NULL;

CREATE INDEX IF NOT EXISTS idx_listings_boundary_geom_gist
  ON public.listings USING GIST ((boundary::geometry))
  WHERE boundary IS NOT NULL AND status = 'ACTIVE' AND deleted_at IS NULL;

CREATE INDEX IF NOT EXISTS idx_localities_centroid_gist
  ON public.localities USING GIST (centroid);

CREATE INDEX IF NOT EXISTS idx_localities_polygon_gist
  ON public.localities USING GIST (polygon)
  WHERE polygon IS NOT NULL;

CREATE INDEX IF NOT EXISTS idx_safe_meet_spots_location_gist
  ON public.safe_meet_spots USING GIST (location)
  WHERE enabled = true;

CREATE INDEX IF NOT EXISTS idx_saved_searches_center_gist
  ON public.saved_searches USING GIST (center)
  WHERE center IS NOT NULL AND is_paused = false AND deleted_at IS NULL;

CREATE INDEX IF NOT EXISTS idx_saved_searches_polygon_gist
  ON public.saved_searches USING GIST (polygon)
  WHERE polygon IS NOT NULL AND is_paused = false AND deleted_at IS NULL;

-- 6.2 pgvector HNSW Indexes (768-dim cosine similarity <=>)
SET maintenance_work_mem = '256MB';

CREATE INDEX IF NOT EXISTS idx_listing_embeddings_text_hnsw
  ON public.listing_embeddings USING hnsw (text_vec vector_cosine_ops)
  WITH (m = 16, ef_construction = 64)
  WHERE text_vec IS NOT NULL;

CREATE INDEX IF NOT EXISTS idx_listing_embeddings_image_hnsw
  ON public.listing_embeddings USING hnsw (image_vec vector_cosine_ops)
  WITH (m = 16, ef_construction = 64)
  WHERE image_vec IS NOT NULL;

RESET maintenance_work_mem;

-- 6.3 GIN Indexes (FTS tsvector, JSONB jsonb_path_ops, pg_trgm gin_trgm_ops)
CREATE INDEX IF NOT EXISTS idx_listings_search_tsv_gin
  ON public.listings USING GIN (search_tsv);

CREATE INDEX IF NOT EXISTS idx_listings_attributes_gin
  ON public.listings USING GIN (attributes jsonb_path_ops)
  WHERE status = 'ACTIVE' AND deleted_at IS NULL;

CREATE INDEX IF NOT EXISTS idx_listings_title_trgm_gin
  ON public.listings USING GIN ((public.sellox_unaccent(title)) gin_trgm_ops)
  WHERE status = 'ACTIVE' AND deleted_at IS NULL;

CREATE INDEX IF NOT EXISTS idx_localities_name_en_trgm_gin
  ON public.localities USING GIN ((public.sellox_unaccent(name_en)) gin_trgm_ops);

CREATE INDEX IF NOT EXISTS idx_localities_aliases_gin
  ON public.localities USING GIN (aliases);

-- 6.4 Composite Partial Active B-Tree & Hot JSONB Range Expression Indexes
CREATE INDEX IF NOT EXISTS idx_listings_active_mode_cat_price
  ON public.listings (mode_key, category_id, price_inr ASC, id ASC)
  WHERE status = 'ACTIVE' AND deleted_at IS NULL;

CREATE INDEX IF NOT EXISTS idx_listings_active_feed_newest
  ON public.listings (mode_key, boosted_until DESC NULLS LAST, created_at DESC, id DESC)
  WHERE status = 'ACTIVE' AND deleted_at IS NULL;

CREATE INDEX IF NOT EXISTS idx_listings_active_all_newest
  ON public.listings (boosted_until DESC NULLS LAST, created_at DESC, id DESC)
  WHERE status = 'ACTIVE' AND deleted_at IS NULL;

CREATE INDEX IF NOT EXISTS idx_listings_active_cat_verdict
  ON public.listings (category_key, price_verdict, price_inr)
  WHERE status = 'ACTIVE' AND deleted_at IS NULL;

CREATE INDEX IF NOT EXISTS idx_listings_expiry_due
  ON public.listings (expires_at ASC)
  WHERE status = 'ACTIVE' AND deleted_at IS NULL AND expires_at IS NOT NULL;

CREATE INDEX IF NOT EXISTS idx_listings_attr_year
  ON public.listings (((attributes->>'year')::integer))
  WHERE status = 'ACTIVE' AND deleted_at IS NULL AND mode_key = 'motors' AND attributes ? 'year';

CREATE INDEX IF NOT EXISTS idx_listings_attr_km
  ON public.listings (((attributes->>'km_driven')::integer))
  WHERE status = 'ACTIVE' AND deleted_at IS NULL AND mode_key = 'motors' AND attributes ? 'km_driven';

CREATE INDEX IF NOT EXISTS idx_listings_attr_area_sqft
  ON public.listings (((attributes->>'area_sqft_normalized')::double precision))
  WHERE status = 'ACTIVE' AND deleted_at IS NULL AND mode_key = 'real_estate' AND attributes ? 'area_sqft_normalized';

CREATE INDEX IF NOT EXISTS idx_listings_attr_bedrooms
  ON public.listings (((attributes->>'bedrooms')::integer))
  WHERE status = 'ACTIVE' AND deleted_at IS NULL AND mode_key = 'real_estate' AND attributes ? 'bedrooms';

-- 6.5 Hardware-Level Offer Mutual Exclusivity Partial Unique Index (10 §7.4, RC-01)
CREATE UNIQUE INDEX IF NOT EXISTS uq_offers_one_accepted_per_listing
  ON public.offers (listing_id)
  WHERE status = 'ACCEPTED';

-- ============================================================================
-- 7. DATABASE-LEVEL DOMAIN `CHECK` CONSTRAINTS (03 §5.2)
-- ============================================================================

ALTER TABLE public.listings
  ADD CONSTRAINT chk_listings_price_non_negative CHECK (price_inr >= 0),
  ADD CONSTRAINT chk_listings_risk_score_range CHECK (risk_score BETWEEN 0 AND 100),
  ADD CONSTRAINT chk_listings_giveaway_zero_price CHECK (listing_type <> 'GIVEAWAY' OR price_inr = 0),
  ADD CONSTRAINT chk_listings_fuzz_epoch_non_negative CHECK (fuzz_epoch >= 0);

ALTER TABLE public.users
  ADD CONSTRAINT chk_users_trust_score_range CHECK (trust_score BETWEEN 0 AND 100),
  ADD CONSTRAINT chk_users_rating_avg_range CHECK (rating_avg >= 0 AND rating_avg <= 5),
  ADD CONSTRAINT chk_users_identity_present CHECK (phone_e164 IS NOT NULL OR email IS NOT NULL OR status = 'DELETED');

ALTER TABLE public.reviews
  ADD CONSTRAINT chk_reviews_rating_range CHECK (rating BETWEEN 1 AND 5),
  ADD CONSTRAINT chk_reviews_not_self CHECK (reviewer_id <> reviewee_id);

ALTER TABLE public.offers
  ADD CONSTRAINT chk_offers_amount_positive CHECK (amount_inr > 0);

ALTER TABLE public.saved_searches
  ADD CONSTRAINT chk_saved_searches_radius_range CHECK (radius_m IS NULL OR (radius_m BETWEEN 500 AND 100000));

ALTER TABLE public.blocks
  ADD CONSTRAINT chk_blocks_not_self CHECK (blocker_id <> blocked_id);

ALTER TABLE public.conversations
  ADD CONSTRAINT chk_conversations_distinct_parties CHECK (buyer_id <> seller_id);

ALTER TABLE public.risk_signals
  ADD CONSTRAINT chk_risk_signals_score_range CHECK (score BETWEEN 0 AND 100);
