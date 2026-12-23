/**
 * Sell-Ox Complete Reference-Only Production/Staging Seeder (`docs/ops/VPS.md`).
 *
 * SECURITY & OPS INVARIANT:
 * - Strictly reference data ONLY: ZERO demo users, ZERO demo listings,
 *   ZERO demo API tokens, ZERO demo OAuth clients, ZERO demo transactions!
 * - Idempotently upserts:
 *   1. All 11 enabled modes (6 MVP + 5 Phase 3: `fashion`, `hobbies`, `pets`, `commercial`, `free`)
 *   2. All 53 category schemas (36 MVP + 17 Phase 3 categories)
 *   3. All 41 (>= 37+) active service localities across Thiruvananthapuram,
 *      Kochi/Ernakulam, Kozhikode, Thrissur, Coimbatore & Bengaluru
 *   4. All 33 curated `SafeMeetSpot`s across all active corridors
 */
import { Prisma, PrismaClient } from '@prisma/client';
import { SEED_CATEGORIES, SEED_MODES } from './seed_data/categories.js';
import {
  buildCcwPolygonGeoJson,
  SEED_LOCALITIES,
  SEED_SAFE_MEET_SPOTS,
  seedUuid,
} from './seed_data/localities.js';
import {
  KOCHI_SEED_LOCALITIES,
  PHASE3_SAFE_MEET_SPOTS,
  PHASE3_SEED_CATEGORIES,
} from './seed_kochi.js';
import {
  MULTICITY_SEED_LOCALITIES,
  PHASE4_SAFE_MEET_SPOTS,
} from './seed_multicity.js';

function pointWkt(lat: number, lng: number): string {
  return `SRID=4326;POINT(${String(lng)} ${String(lat)})`;
}

function polygonWkt(geoJson: string): string {
  const parsed = JSON.parse(geoJson) as { type: string; coordinates: number[][][] };
  if (parsed.type !== 'Polygon') {
    throw new Error(`Expected Polygon, got ${parsed.type}`);
  }
  const rings = parsed.coordinates.map(
    (ring) => `(${ring.map(([x, y]) => `${String(x)} ${String(y)}`).join(',')})`,
  );
  return `SRID=4326;POLYGON(${rings.join(',')})`;
}

const ERNAKULAM_METRO_ACTIVE_POLYGON_GEOJSON = buildCcwPolygonGeoJson([
  [76.232, 9.915],
  [76.455, 9.915],
  [76.455, 10.165],
  [76.232, 10.165],
]);

export interface SeedReferenceAllSummary {
  readonly enabledModes: number;
  readonly enabledCategories: number;
  readonly activeLocalities: number;
  readonly safeMeetSpots: number;
}

export async function runSeedReferenceAll(
  existingClient?: PrismaClient,
): Promise<SeedReferenceAllSummary> {
  const db = existingClient ?? new PrismaClient();
  try {
    // 1. Upsert all 11 canonical modes (activating both MVP and Phase 3 modes)
    for (const m of SEED_MODES) {
      const data = {
        nameEn: m.nameEn,
        nameMl: m.nameMl,
        themePrimaryHex: m.themePrimaryHex,
        iconKey: m.iconKey,
        defaultRadiusKm: m.defaultRadiusKm,
        sortOrder: m.sortOrder,
        isVirtual: m.isVirtual,
        enabled: true,
        launchPhase: m.launchPhase,
      };
      await db.mode.upsert({
        where: { key: m.key },
        create: { key: m.key, ...data },
        update: data,
      });
    }

    // 2. Upsert all 53 category schemas (36 MVP + 17 Phase 3)
    for (const c of SEED_CATEGORIES) {
      const data = {
        modeKey: c.modeKey,
        nameEn: c.nameEn,
        nameMl: c.nameMl,
        iconKey: c.iconKey,
        sortOrder: c.sortOrder,
        enabled: true,
        allowsSale: c.allowsSale,
        allowsRent: c.allowsRent,
        allowsGiveaway: c.allowsGiveaway,
        listingValidityDays: c.listingValidityDays,
        schemaVersion: c.schemaVersion,
        schemaJson: c.schemaJson as unknown as Prisma.InputJsonValue,
      };
      await db.category.upsert({
        where: { key: c.key },
        create: { id: c.id, key: c.key, ...data },
        update: data,
      });
    }

    for (const c of PHASE3_SEED_CATEGORIES) {
      const data = {
        modeKey: c.modeKey,
        nameEn: c.nameEn,
        nameMl: c.nameMl,
        iconKey: c.iconKey,
        sortOrder: c.sortOrder,
        enabled: true,
        allowsSale: c.allowsSale,
        allowsRent: c.allowsRent,
        allowsGiveaway: c.allowsGiveaway,
        listingValidityDays: c.listingValidityDays,
        schemaVersion: 1,
        schemaJson: c.schemaJson as unknown as Prisma.InputJsonValue,
      };
      await db.category.upsert({
        where: { key: c.key },
        create: { id: c.id, key: c.key, ...data },
        update: data,
      });
    }

    // 3. Upsert all service localities across Thiruvananthapuram, Kochi/Ernakulam,
    //    Kozhikode, Thrissur, Coimbatore & Bengaluru
    for (const l of SEED_LOCALITIES) {
      await db.$executeRaw`
        INSERT INTO public.localities (
          id, slug, name_en, name_ml, aliases, district, state, pincode, lat, lng,
          default_radius_m, centroid, polygon, is_service_active, launch_phase, popularity_rank
        ) VALUES (
          ${l.id}::uuid,
          ${l.slug},
          ${l.nameEn},
          ${l.nameMl},
          ${[...l.aliases]}::text[],
          ${l.district},
          ${l.state},
          ${l.pincode},
          ${l.lat},
          ${l.lng},
          ${l.defaultRadiusM},
          ST_GeogFromText(${pointWkt(l.lat, l.lng)}),
          ST_GeogFromText(${polygonWkt(l.polygonGeoJson)}),
          ${l.isServiceActive},
          ${l.launchPhase},
          ${l.popularityRank}
        )
        ON CONFLICT (slug) DO UPDATE SET
          name_en = EXCLUDED.name_en,
          name_ml = EXCLUDED.name_ml,
          aliases = EXCLUDED.aliases,
          district = EXCLUDED.district,
          state = EXCLUDED.state,
          pincode = EXCLUDED.pincode,
          lat = EXCLUDED.lat,
          lng = EXCLUDED.lng,
          default_radius_m = EXCLUDED.default_radius_m,
          centroid = EXCLUDED.centroid,
          polygon = EXCLUDED.polygon,
          is_service_active = EXCLUDED.is_service_active,
          launch_phase = EXCLUDED.launch_phase,
          popularity_rank = EXCLUDED.popularity_rank,
          updated_at = NOW()`;
    }

    for (const l of KOCHI_SEED_LOCALITIES) {
      await db.$executeRaw`
        INSERT INTO public.localities (
          id, slug, name_en, name_ml, aliases, district, state, pincode, lat, lng,
          default_radius_m, centroid, polygon, is_service_active, launch_phase, popularity_rank
        ) VALUES (
          ${l.id}::uuid,
          ${l.slug},
          ${l.nameEn},
          ${l.nameMl},
          ${[...l.aliases]}::text[],
          ${l.district},
          ${l.state},
          ${l.pincode},
          ${l.lat},
          ${l.lng},
          ${l.defaultRadiusM},
          ST_GeogFromText(${pointWkt(l.lat, l.lng)}),
          ST_GeogFromText(${polygonWkt(l.polygonGeoJson)}),
          true,
          3,
          ${l.popularityRank}
        )
        ON CONFLICT (slug) DO UPDATE SET
          name_en = EXCLUDED.name_en,
          name_ml = EXCLUDED.name_ml,
          aliases = EXCLUDED.aliases,
          district = EXCLUDED.district,
          state = EXCLUDED.state,
          pincode = EXCLUDED.pincode,
          lat = EXCLUDED.lat,
          lng = EXCLUDED.lng,
          default_radius_m = EXCLUDED.default_radius_m,
          centroid = EXCLUDED.centroid,
          polygon = EXCLUDED.polygon,
          is_service_active = true,
          launch_phase = 3,
          popularity_rank = EXCLUDED.popularity_rank,
          updated_at = NOW()`;
    }

    // Activate & widen `mg-road-kochi` onshore metro envelope
    const mgRoadId = seedUuid('locality:mg-road-kochi');
    await db.$executeRaw`
      INSERT INTO public.localities (
        id, slug, name_en, name_ml, aliases, district, state, pincode, lat, lng,
        default_radius_m, centroid, polygon, is_service_active, launch_phase, popularity_rank
      ) VALUES (
        ${mgRoadId}::uuid,
        'mg-road-kochi',
        'MG Road Kochi',
        'എം.ജി. റോഡ് കൊച്ചി',
        ARRAY['MG Road', 'Ernakulam South', 'Shenoys', 'ekm-mg-road']::text[],
        'Ernakulam',
        'Kerala',
        '682016',
        9.9746,
        76.2836,
        2500,
        ST_GeogFromText(${pointWkt(9.9746, 76.2836)}),
        ST_GeogFromText(${polygonWkt(ERNAKULAM_METRO_ACTIVE_POLYGON_GEOJSON)}),
        true,
        3,
        32
      )
      ON CONFLICT (slug) DO UPDATE SET
        name_en = EXCLUDED.name_en,
        name_ml = EXCLUDED.name_ml,
        aliases = EXCLUDED.aliases,
        district = EXCLUDED.district,
        state = EXCLUDED.state,
        pincode = EXCLUDED.pincode,
        lat = EXCLUDED.lat,
        lng = EXCLUDED.lng,
        default_radius_m = EXCLUDED.default_radius_m,
        centroid = EXCLUDED.centroid,
        polygon = EXCLUDED.polygon,
        is_service_active = true,
        launch_phase = 3,
        popularity_rank = EXCLUDED.popularity_rank,
        updated_at = NOW()`;

    for (const l of MULTICITY_SEED_LOCALITIES) {
      await db.$executeRaw`
        INSERT INTO public.localities (
          id, slug, name_en, name_ml, aliases, district, state, pincode, lat, lng,
          default_radius_m, centroid, polygon, is_service_active, launch_phase, popularity_rank
        ) VALUES (
          ${l.id}::uuid,
          ${l.slug},
          ${l.nameEn},
          ${l.nameMl},
          ${[...l.aliases]}::text[],
          ${l.district},
          ${l.state},
          ${l.pincode},
          ${l.lat},
          ${l.lng},
          ${l.defaultRadiusM},
          ST_GeogFromText(${pointWkt(l.lat, l.lng)}),
          ST_GeogFromText(${polygonWkt(l.polygonGeoJson)}),
          true,
          4,
          ${l.popularityRank}
        )
        ON CONFLICT (slug) DO UPDATE SET
          name_en = EXCLUDED.name_en,
          name_ml = EXCLUDED.name_ml,
          aliases = EXCLUDED.aliases,
          district = EXCLUDED.district,
          state = EXCLUDED.state,
          pincode = EXCLUDED.pincode,
          lat = EXCLUDED.lat,
          lng = EXCLUDED.lng,
          default_radius_m = EXCLUDED.default_radius_m,
          centroid = EXCLUDED.centroid,
          polygon = EXCLUDED.polygon,
          is_service_active = true,
          launch_phase = 4,
          popularity_rank = EXCLUDED.popularity_rank,
          updated_at = NOW()`;
    }

    // 4. Resolve canonical locality UUIDs by slug and upsert all 33 curated SafeMeetSpots
    const dbLocalities = await db.$queryRaw<Array<{ id: string; slug: string }>>`
      SELECT id::text AS id, slug FROM public.localities`;
    const locIdBySlug = new Map(dbLocalities.map((r) => [r.slug, r.id]));

    const allSafeMeetSpots = [
      ...SEED_SAFE_MEET_SPOTS,
      ...PHASE3_SAFE_MEET_SPOTS,
      ...PHASE4_SAFE_MEET_SPOTS,
    ];

    for (const spot of allSafeMeetSpots) {
      const localityId = locIdBySlug.get(spot.localitySlug) ?? null;
      await db.$executeRaw`
        INSERT INTO public.safe_meet_spots (
          id, locality_id, name_en, name_ml, spot_type, address, lat, lng,
          location, has_cctv, is_24_hours, enabled
        ) VALUES (
          ${spot.id}::uuid,
          ${localityId}::uuid,
          ${spot.nameEn},
          ${spot.nameMl},
          ${spot.spotType},
          ${spot.address},
          ${spot.lat},
          ${spot.lng},
          ST_GeogFromText(${pointWkt(spot.lat, spot.lng)}),
          ${spot.hasCctv},
          ${spot.is24Hours},
          true
        )
        ON CONFLICT (id) DO UPDATE SET
          locality_id = EXCLUDED.locality_id,
          name_en = EXCLUDED.name_en,
          name_ml = EXCLUDED.name_ml,
          spot_type = EXCLUDED.spot_type,
          address = EXCLUDED.address,
          lat = EXCLUDED.lat,
          lng = EXCLUDED.lng,
          location = EXCLUDED.location,
          has_cctv = EXCLUDED.has_cctv,
          is_24_hours = EXCLUDED.is_24_hours,
          enabled = true,
          updated_at = NOW()`;
    }

    const counts = await db.$queryRaw<
      Array<{
        enabled_modes: bigint;
        enabled_categories: bigint;
        active_localities: bigint;
        safe_meet_spots: bigint;
      }>
    >`
      SELECT
        (SELECT COUNT(*) FROM public.modes WHERE enabled = true) AS enabled_modes,
        (SELECT COUNT(*) FROM public.categories WHERE enabled = true) AS enabled_categories,
        (SELECT COUNT(*) FROM public.localities WHERE is_service_active = true) AS active_localities,
        (SELECT COUNT(*) FROM public.safe_meet_spots WHERE enabled = true) AS safe_meet_spots`;

    const row = counts[0];
    const summary: SeedReferenceAllSummary = {
      enabledModes: Number(row?.enabled_modes ?? 0n),
      enabledCategories: Number(row?.enabled_categories ?? 0n),
      activeLocalities: Number(row?.active_localities ?? 0n),
      safeMeetSpots: Number(row?.safe_meet_spots ?? 0n),
    };

    console.log(
      `[seed_reference_all] done: enabled_modes=${String(summary.enabledModes)} enabled_categories=${String(summary.enabledCategories)} active_localities=${String(summary.activeLocalities)} safe_meet_spots=${String(summary.safeMeetSpots)} (zero demo users/listings/tokens)`,
    );

    return summary;
  } finally {
    if (!existingClient) {
      await db.$disconnect();
    }
  }
}

const isDirectExecution =
  typeof process.argv[1] === 'string' && process.argv[1].endsWith('seed_reference_all.ts');

if (isDirectExecution) {
  runSeedReferenceAll().catch((err: unknown) => {
    console.error('[seed_reference_all] failed:', err);
    process.exit(1);
  });
}
