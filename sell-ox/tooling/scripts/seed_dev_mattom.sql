-- LOCAL DEV ONLY: test listings around Mattom (Thrissur), outside the Phase 1 launch area.
-- Clones seeded Thiruvananthapuram listings; safe to re-run. Run `pnpm db:seed` first.
-- docker exec -i sellox-dev-postgres psql -U sellox -d sellox -v ON_ERROR_STOP=1 < tooling/scripts/seed_dev_mattom.sql
BEGIN;

INSERT INTO localities (id, slug, name_en, name_ml, aliases, district, state, lat, lng, centroid, updated_at)
VALUES (md5('dev:mattom')::uuid, 'tcr-mattom', 'Mattom', 'മറ്റം', '{mattam}', 'Thrissur', 'Kerala', 10.593, 76.080,
        ST_GeogFromText('SRID=4326;POINT(76.080 10.593)'), now())
ON CONFLICT DO NOTHING;

-- 6 per real-estate category, 2 per other category; spread within ~2.5 km.
CREATE TEMP TABLE pick ON COMMIT DROP AS
SELECT src_id, md5('dev:mattom:' || src_id)::uuid AS new_id, rn,
       ST_Project(ST_GeogFromText('SRID=4326;POINT(76.080 10.593)'), 150 + random() * 2350, random() * 2 * pi()) AS pt
FROM (
  SELECT id AS src_id, mode_key, row_number() OVER (PARTITION BY category_key ORDER BY public_code) AS rn
  FROM listings
  WHERE status = 'ACTIVE' AND language = 'en' AND district = 'Thiruvananthapuram'
) s
WHERE rn <= CASE WHEN mode_key = 'real_estate' THEN 6 ELSE 2 END;

INSERT INTO listings (id, public_code, seller_id, mode_key, category_id, category_key, locality_id, locality_name,
  district, listing_type, status, title, description, language, price_inr, negotiable, open_to_exchange, condition,
  attributes, location, public_location, location_precision, public_lat, public_lng, fuzz_epoch, boundary,
  price_verdict, risk_score, risk_level, views_count, saves_count, published_at, expires_at)
SELECT p.new_id, 'SX-' || upper(translate(substr(md5(p.new_id::text), 1, 6), '01', 'gh')), l.seller_id, l.mode_key,
  l.category_id, l.category_key, md5('dev:mattom')::uuid, 'Mattom', 'Thrissur', l.listing_type, 'ACTIVE',
  replace(l.title, l.locality_name, 'Mattom'),
  replace(replace(l.description, l.locality_name, 'Mattom'), 'Thiruvananthapuram', 'Thrissur'),
  l.language, l.price_inr, l.negotiable, l.open_to_exchange, l.condition, l.attributes,
  p.pt, x.pub, l.location_precision, ST_Y(x.pub::geometry), ST_X(x.pub::geometry), l.fuzz_epoch,
  -- plots get a ~20 m x 20 m square around the point
  CASE WHEN l.boundary IS NULL THEN NULL ELSE ST_Envelope(ST_Buffer(p.pt, 10)::geometry)::geography END,
  l.price_verdict, l.risk_score, l.risk_level, 0, 0,
  now() - (p.rn || ' days')::interval, now() + interval '60 days'
FROM pick p
JOIN listings l ON l.id = p.src_id
CROSS JOIN LATERAL (SELECT CASE WHEN l.location_precision = 'EXACT' THEN p.pt
  ELSE ST_Project(p.pt, 250 + random() * 350, random() * 2 * pi()) END AS pub) x
ON CONFLICT (id) DO NOTHING;

INSERT INTO listing_media (id, listing_id, type, status, sort_order, object_key_raw, url_thumb, url_card, url_full,
  mime_type, size_bytes, width, height, phash, taken_in_app, blurhash, updated_at)
SELECT md5(p.new_id::text || m.id::text)::uuid, p.new_id, m.type, m.status, m.sort_order, m.object_key_raw, m.url_thumb,
  m.url_card, m.url_full, m.mime_type, m.size_bytes, m.width, m.height, m.phash, m.taken_in_app, m.blurhash, now()
FROM pick p JOIN listing_media m ON m.listing_id = p.src_id
ON CONFLICT DO NOTHING;

INSERT INTO listing_embeddings (listing_id, model_name, text_vec, text_hash, updated_at)
SELECT p.new_id, e.model_name, e.text_vec, e.text_hash, now()
FROM pick p JOIN listing_embeddings e ON e.listing_id = p.src_id
ON CONFLICT DO NOTHING;

-- Every Mattom plot gets an EXACT boundary matching its listed area (1 cent = 40.47 m2), so the map outline can be tested.
UPDATE listings SET location_precision = 'EXACT', public_location = location,
  public_lat = ST_Y(location::geometry), public_lng = ST_X(location::geometry),
  boundary = ST_Envelope(ST_Buffer(location, sqrt(coalesce((attributes->>'area_sqft_normalized')::numeric, 4356) * 0.092903) / 2)::geometry)::geography
WHERE district = 'Thrissur' AND category_key = 'real_estate.land';

COMMIT;

SELECT mode_key, count(*) FROM listings WHERE district = 'Thrissur' GROUP BY mode_key ORDER BY mode_key;
