/**
 * Sell-Ox Phase 3 Kochi / Ernakulam Expansion Seed Runner (`P3-DB-01`, `01 §3`, `01 §8.3`, `01 §13.4`).
 *
 * Strictly additive & idempotent (preserves all existing Thiruvananthapuram users, localities,
 * safe-meet spots, categories, and listings):
 * 1. Activates all 5 Phase 3 Modes (`fashion`, `hobbies`, `pets`, `commercial`, `free`) and
 *    upserts Zod-validated (`CategorySchemaDtoSchema`) Phase 3 `Category` rows.
 * 2. Upserts 12 active Ernakulam / Kochi service localities (`is_service_active = true`, `launch_phase = 3`):
 *    Kakkanad Infopark, Edappally, Kaloor, Panampilly Nagar, Fort Kochi, Aluva, Vyttila,
 *    Marine Drive, Palarivattom, Thrippunithura, Kalamassery, Kadavanthra (plus widens the
 *    `mg-road-kochi` onshore Ernakulam metro polygon).
 * 3. Upserts verified `SafeMeetSpot` rows across Thiruvananthapuram & Kochi (police-aid posts,
 *    Kochi Metro stations, Infopark security gate, and major mall atriums).
 * 4. Upserts 540 (`>= 500`) `ACTIVE` Kochi (`district = 'Ernakulam'`) bilingual (`~75% en`, `~25% ml`)
 *    listings distributed across all 10 concrete modes (including `pets` strictly `>= 8 weeks`
 *    legal domestic species, and `free` strictly `GIVEAWAY` at `price_inr = 0`) with
 *    `computeFuzzedLocation`, 3 `READY` `listing_media` rows, and 768-dim `listing_embeddings`.
 */
import {
  Prisma,
  PrismaClient,
  type ItemCondition,
  type ListingType,
  type LocationPrecision,
} from '@prisma/client';
import {
  CategorySchemaDtoSchema,
  type CategoryCardSlot,
  type CategoryFacetConfig,
  type CategoryFieldDef,
  type CategoryFieldOption,
  type CategorySchemaDto,
  type ModeKey,
} from '@sellox/contracts';
import { computeFuzzedLocation } from '../src/utils/fuzz.js';
import { generateDeterministicPublicCode } from '../src/utils/publicCode.js';
import { SEED_CATEGORIES, SEED_MODES } from './seed_data/categories.js';
import { buildEmbedding } from './seed_data/listings.js';
import {
  buildCcwPolygonGeoJson,
  createMulberry32,
  SEED_LOCALITIES,
  SEED_SAFE_MEET_SPOTS,
  seedUuid,
} from './seed_data/localities.js';
import { SEED_USERS } from './seed_data/users.js';

const DEV_FALLBACK_FUZZ_SECRET = 'sellox-dev-only-location-fuzz-secret-0123456789';
const KOCHI_PRNG_SEED = 0x4b4f4348; // "KOCH"
const DAY_MS = 86_400_000;
const BLURHASH = 'LEHV6nWB2yk8pyo0adR*.7kCMdnj';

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

function vectorLiteral(values: readonly number[]): string {
  return `[${values.join(',')}]`;
}

function makeNeighborhoodBoxGeoJson(
  centerLat: number,
  centerLng: number,
  halfLatDeg: number,
  halfLngDeg: number,
): string {
  const minLng = centerLng - halfLngDeg;
  const maxLng = centerLng + halfLngDeg;
  const minLat = centerLat - halfLatDeg;
  const maxLat = centerLat + halfLatDeg;
  return buildCcwPolygonGeoJson([
    [minLng, minLat],
    [maxLng, minLat],
    [maxLng, maxLat],
    [minLng, maxLat],
  ]);
}

// ============================================================================
// 1. ERNAKULAM / KOCHI SERVICE LOCALITIES (12 required + metro envelope)
// ============================================================================

interface KochiLocalitySeedDef {
  readonly id: string;
  readonly slug: string;
  readonly nameEn: string;
  readonly nameMl: string;
  readonly aliases: readonly string[];
  readonly district: 'Ernakulam';
  readonly state: 'Kerala';
  readonly pincode: string;
  readonly lat: number;
  readonly lng: number;
  readonly defaultRadiusM: number;
  readonly popularityRank: number;
  readonly polygonGeoJson: string;
}

const ERNAKULAM_METRO_ACTIVE_POLYGON_GEOJSON = buildCcwPolygonGeoJson([
  [76.232, 9.915],
  [76.455, 9.915],
  [76.455, 10.165],
  [76.232, 10.165],
]);

const RAW_KOCHI_LOCALITIES: ReadonlyArray<Omit<KochiLocalitySeedDef, 'id'>> = [
  {
    slug: 'kakkanad-infopark',
    nameEn: 'Kakkanad Infopark',
    nameMl: 'കാക്കനാട് ഇൻഫോപാർക്ക്',
    aliases: ['Kakkanad', 'Infopark', 'SmartCity', 'CSEZ', 'ekm-kakkanad-infopark', 'ekm-kakkanad'],
    district: 'Ernakulam',
    state: 'Kerala',
    pincode: '682042',
    lat: 10.0099,
    lng: 76.3616,
    defaultRadiusM: 3500,
    popularityRank: 20,
    polygonGeoJson: makeNeighborhoodBoxGeoJson(10.0099, 76.3616, 0.018, 0.018),
  },
  {
    slug: 'edappally',
    nameEn: 'Edappally',
    nameMl: 'ഇടപ്പള്ളി',
    aliases: ['Edapally', 'Lulu Kochi', 'Edappally Toll', 'Oberon', 'ekm-edappally'],
    district: 'Ernakulam',
    state: 'Kerala',
    pincode: '682024',
    lat: 10.0261,
    lng: 76.3125,
    defaultRadiusM: 3000,
    popularityRank: 21,
    polygonGeoJson: makeNeighborhoodBoxGeoJson(10.0261, 76.3125, 0.015, 0.015),
  },
  {
    slug: 'kaloor',
    nameEn: 'Kaloor',
    nameMl: 'കലൂർ',
    aliases: ['JLN Stadium', 'Kaloor Junction', 'Deshabhimani', 'Kathrikadavu', 'ekm-kaloor'],
    district: 'Ernakulam',
    state: 'Kerala',
    pincode: '682017',
    lat: 9.9946,
    lng: 76.2998,
    defaultRadiusM: 2500,
    popularityRank: 22,
    polygonGeoJson: makeNeighborhoodBoxGeoJson(9.9946, 76.2998, 0.012, 0.012),
  },
  {
    slug: 'panampilly-nagar',
    nameEn: 'Panampilly Nagar',
    nameMl: 'പനമ്പിള്ളി നഗർ',
    aliases: ['Panampilly', 'Central Park Kochi', 'Manorama Junction', 'ekm-panampilly-nagar'],
    district: 'Ernakulam',
    state: 'Kerala',
    pincode: '682036',
    lat: 9.9614,
    lng: 76.2966,
    defaultRadiusM: 2200,
    popularityRank: 23,
    polygonGeoJson: makeNeighborhoodBoxGeoJson(9.9614, 76.2966, 0.011, 0.011),
  },
  {
    slug: 'fort-kochi',
    nameEn: 'Fort Kochi',
    nameMl: 'ഫോർട്ട് കൊച്ചി',
    aliases: ['Fort Cochin', 'Mattancherry', 'Princess Street', 'Thoppumpady', 'ekm-fort-kochi'],
    district: 'Ernakulam',
    state: 'Kerala',
    pincode: '682001',
    lat: 9.9658,
    lng: 76.2421,
    defaultRadiusM: 3000,
    popularityRank: 24,
    polygonGeoJson: makeNeighborhoodBoxGeoJson(9.9658, 76.245, 0.013, 0.011),
  },
  {
    slug: 'aluva',
    nameEn: 'Aluva',
    nameMl: 'ആലുവ',
    aliases: ['Alwaye', 'Bank Junction', 'Pulinchodu', 'Companypady', 'ekm-aluva'],
    district: 'Ernakulam',
    state: 'Kerala',
    pincode: '683101',
    lat: 10.1004,
    lng: 76.357,
    defaultRadiusM: 4500,
    popularityRank: 25,
    polygonGeoJson: makeNeighborhoodBoxGeoJson(10.1004, 76.357, 0.02, 0.02),
  },
  {
    slug: 'vyttila',
    nameEn: 'Vyttila',
    nameMl: 'വൈറ്റില',
    aliases: ['Vytilla', 'Mobility Hub', 'Elamkulam', 'Chakkaraparambu', 'ekm-vyttila'],
    district: 'Ernakulam',
    state: 'Kerala',
    pincode: '682019',
    lat: 9.9658,
    lng: 76.3183,
    defaultRadiusM: 3000,
    popularityRank: 26,
    polygonGeoJson: makeNeighborhoodBoxGeoJson(9.9658, 76.3183, 0.014, 0.014),
  },
  {
    slug: 'marine-drive',
    nameEn: 'Marine Drive',
    nameMl: 'മറൈൻ ഡ്രൈവ്',
    aliases: ['Shanmugham Road', 'High Court Kochi', 'Rainbow Bridge', 'Menaka', 'ekm-marine-drive'],
    district: 'Ernakulam',
    state: 'Kerala',
    pincode: '682031',
    lat: 9.9816,
    lng: 76.2756,
    defaultRadiusM: 2500,
    popularityRank: 27,
    polygonGeoJson: makeNeighborhoodBoxGeoJson(9.9816, 76.278, 0.012, 0.011),
  },
  {
    slug: 'palarivattom',
    nameEn: 'Palarivattom',
    nameMl: 'പാലാരിവട്ടം',
    aliases: ['Palarivattam', 'Pipeline Junction', 'Thammanam', 'Vennala', 'ekm-palarivattom'],
    district: 'Ernakulam',
    state: 'Kerala',
    pincode: '682025',
    lat: 10.0044,
    lng: 76.3065,
    defaultRadiusM: 2500,
    popularityRank: 28,
    polygonGeoJson: makeNeighborhoodBoxGeoJson(10.0044, 76.3065, 0.012, 0.012),
  },
  {
    slug: 'thrippunithura',
    nameEn: 'Thrippunithura',
    nameMl: 'തൃപ്പൂണിത്തുറ',
    aliases: ['Tripunithura', 'SN Junction', 'Hill Palace', 'Petta Kochi', 'ekm-thrippunithura'],
    district: 'Ernakulam',
    state: 'Kerala',
    pincode: '682301',
    lat: 9.9487,
    lng: 76.3464,
    defaultRadiusM: 3500,
    popularityRank: 29,
    polygonGeoJson: makeNeighborhoodBoxGeoJson(9.9487, 76.3464, 0.016, 0.016),
  },
  {
    slug: 'kalamassery',
    nameEn: 'Kalamassery',
    nameMl: 'കളമശ്ശേരി',
    aliases: ['CUSAT', 'HMT Colony', 'South Kalamassery', 'Pathadipalam', 'ekm-kalamassery'],
    district: 'Ernakulam',
    state: 'Kerala',
    pincode: '683104',
    lat: 10.0566,
    lng: 76.3264,
    defaultRadiusM: 3500,
    popularityRank: 30,
    polygonGeoJson: makeNeighborhoodBoxGeoJson(10.0566, 76.3264, 0.016, 0.016),
  },
  {
    slug: 'kadavanthra',
    nameEn: 'Kadavanthra',
    nameMl: 'കടവന്ത്ര',
    aliases: ['Kadavantara', 'Gandhi Nagar Kochi', 'GCDA Complex', 'Giringar', 'ekm-kadavanthra'],
    district: 'Ernakulam',
    state: 'Kerala',
    pincode: '682020',
    lat: 9.9675,
    lng: 76.2995,
    defaultRadiusM: 2500,
    popularityRank: 31,
    polygonGeoJson: makeNeighborhoodBoxGeoJson(9.9675, 76.2995, 0.011, 0.011),
  },
];

export const KOCHI_SEED_LOCALITIES: readonly KochiLocalitySeedDef[] = RAW_KOCHI_LOCALITIES.map(
  (loc) => ({
    ...loc,
    id: seedUuid(`locality:${loc.slug}`),
  }),
);

// ============================================================================
// 2. VERIFIED SAFE MEET SPOTS (TVM + KOCHI: POLICE_AID, METRO, MALL, TECHPARK_GATE)
// ============================================================================

interface Phase3SafeMeetSpotSeedDef {
  readonly id: string;
  readonly slug: string;
  readonly localitySlug: string;
  readonly nameEn: string;
  readonly nameMl: string;
  readonly spotType: 'TECHPARK_GATE' | 'POLICE_AID' | 'MALL' | 'FUEL_STATION' | 'METRO';
  readonly address: string;
  readonly lat: number;
  readonly lng: number;
  readonly hasCctv: boolean;
  readonly is24Hours: boolean;
}

const RAW_PHASE3_SAFE_MEET_SPOTS: ReadonlyArray<Omit<Phase3SafeMeetSpotSeedDef, 'id'>> = [
  // Additional Thiruvananthapuram verified spots
  {
    slug: 'thampanoor-central-police-aid',
    localitySlug: 'thampanoor',
    nameEn: 'Thampanoor Central Railway Station Police Aid Post',
    nameMl: 'തമ്പാനൂർ സെൻട്രൽ റെയിൽവേ സ്റ്റേഷൻ പോലീസ് എയ്ഡ് പോസ്റ്റ്',
    spotType: 'POLICE_AID',
    address: 'Front Forecourt Police Aid Post, Thampanoor Central, Thiruvananthapuram 695001',
    lat: 8.4872,
    lng: 76.9522,
    hasCctv: true,
    is24Hours: true,
  },
  {
    slug: 'mall-of-travancore-atrium',
    localitySlug: 'thampanoor',
    nameEn: 'Mall of Travancore Ground Atrium',
    nameMl: 'മാൾ ഓഫ് ട്രാവൻകൂർ ഗ്രൗണ്ട് ഏട്രിയം',
    spotType: 'MALL',
    address: 'Airport Rd, Chacka / Eanchakkal Junction, Thiruvananthapuram 695024',
    lat: 8.4856,
    lng: 76.9261,
    hasCctv: true,
    is24Hours: false,
  },
  {
    slug: 'pattom-traffic-police-aid-post',
    localitySlug: 'pattom',
    nameEn: 'Pattom Junction Traffic Police Aid Post',
    nameMl: 'പട്ടം ജംഗ്ഷൻ ട്രാഫിക് പോലീസ് എയ്ഡ് പോസ്റ്റ്',
    spotType: 'POLICE_AID',
    address: 'MC Road Junction Police Aid Booth, Pattom, Thiruvananthapuram 695004',
    lat: 8.5212,
    lng: 76.9421,
    hasCctv: true,
    is24Hours: true,
  },
  // 12 Ernakulam / Kochi verified SafeMeetSpots
  {
    slug: 'kochi-lulu-mall-edappally-atrium',
    localitySlug: 'edappally',
    nameEn: 'Lulu International Shopping Mall Main Atrium, Edappally',
    nameMl: 'ലുലു മാൾ ഇടപ്പള്ളി മെയിൻ ഏട്രിയം',
    spotType: 'MALL',
    address: '34/1000 NH-66 Edappally Toll Junction, Kochi, Ernakulam 682024',
    lat: 10.0271,
    lng: 76.3082,
    hasCctv: true,
    is24Hours: false,
  },
  {
    slug: 'edappally-kochi-metro-concourse',
    localitySlug: 'edappally',
    nameEn: 'Edappally Kochi Metro Station Concourse',
    nameMl: 'ഇടപ്പള്ളി കൊച്ചി മെട്രോ സ്റ്റേഷൻ കോൺകോഴ്സ്',
    spotType: 'METRO',
    address: 'KMRL Edappally Metro Concourse Level, Skywalk Entrance, Kochi 682024',
    lat: 10.0258,
    lng: 76.3088,
    hasCctv: true,
    is24Hours: false,
  },
  {
    slug: 'infopark-kakkanad-main-gate',
    localitySlug: 'kakkanad-infopark',
    nameEn: 'Infopark Phase 1 Main Security Gate, Kakkanad',
    nameMl: 'ഇൻഫോപാർക്ക് ഫേസ് 1 മെയിൻ സെക്യൂരിറ്റി ഗേറ്റ്, കാക്കനാട്',
    spotType: 'TECHPARK_GATE',
    address: 'Infopark Expressway Visitor Security Plaza, Kakkanad, Kochi 682042',
    lat: 10.0102,
    lng: 76.3618,
    hasCctv: true,
    is24Hours: true,
  },
  {
    slug: 'kakkanad-civil-station-police-aid',
    localitySlug: 'kakkanad-infopark',
    nameEn: 'Kakkanad Civil Station Police Aid Post',
    nameMl: 'കാക്കനാട് സിവിൽ സ്റ്റേഷൻ പോലീസ് എയ്ഡ് പോസ്റ്റ്',
    spotType: 'POLICE_AID',
    address: 'Seaport-Airport Rd, District Collectorate Junction, Kakkanad, Kochi 682030',
    lat: 10.0159,
    lng: 76.3419,
    hasCctv: true,
    is24Hours: true,
  },
  {
    slug: 'kaloor-jln-stadium-metro-concourse',
    localitySlug: 'kaloor',
    nameEn: 'JLN Stadium Kochi Metro Station Concourse, Kaloor',
    nameMl: 'ജെ.എൽ.എൻ സ്റ്റേഡിയം കൊച്ചി മെട്രോ സ്റ്റേഷൻ, കലൂർ',
    spotType: 'METRO',
    address: 'Banerji Rd, JLN Stadium Metro Ticket Hall, Kaloor, Kochi 682017',
    lat: 9.9983,
    lng: 76.2991,
    hasCctv: true,
    is24Hours: false,
  },
  {
    slug: 'vyttila-mobility-hub-police-aid',
    localitySlug: 'vyttila',
    nameEn: 'Vyttila Mobility Hub Police Aid Post & Metro Plaza',
    nameMl: 'വൈറ്റില മൊബിലിറ്റി ഹബ് പോലീസ് എയ്ഡ് പോസ്റ്റ്',
    spotType: 'POLICE_AID',
    address: 'Vyttila Mobility Hub Main Terminal Police Aid Booth, Kochi 682019',
    lat: 9.9672,
    lng: 76.3204,
    hasCctv: true,
    is24Hours: true,
  },
  {
    slug: 'forum-mall-kochi-atrium',
    localitySlug: 'vyttila',
    nameEn: 'Forum Mall Kochi Ground Atrium, Maradu-Vyttila',
    nameMl: 'ഫോറം മാൾ കൊച്ചി ഗ്രൗണ്ട് ഏട്രിയം',
    spotType: 'MALL',
    address: 'NH-66 Kundannoor-Maradu Junction, Vyttila Corridor, Kochi 682304',
    lat: 9.9398,
    lng: 76.3215,
    hasCctv: true,
    is24Hours: false,
  },
  {
    slug: 'aluva-metro-terminal-concourse',
    localitySlug: 'aluva',
    nameEn: 'Aluva Kochi Metro Terminal Concourse',
    nameMl: 'ആലുവ കൊച്ചി മെട്രോ ടെർമിനൽ കോൺകോഴ്സ്',
    spotType: 'METRO',
    address: 'NH-544 Bypass Junction, KMRL Aluva Terminal Gate 1, Aluva 683101',
    lat: 10.0951,
    lng: 76.3486,
    hasCctv: true,
    is24Hours: false,
  },
  {
    slug: 'marine-drive-police-aid-post',
    localitySlug: 'marine-drive',
    nameEn: 'Marine Drive Walkway Police Aid Post',
    nameMl: 'മറൈൻ ഡ്രൈവ് പോലീസ് എയ്ഡ് പോസ്റ്റ്',
    spotType: 'POLICE_AID',
    address: 'Shanmugham Rd, Rainbow Bridge Entrance Police Aid Booth, Kochi 682031',
    lat: 9.9821,
    lng: 76.2752,
    hasCctv: true,
    is24Hours: true,
  },
  {
    slug: 'centre-square-mall-atrium',
    localitySlug: 'marine-drive',
    nameEn: 'Centre Square Mall Ground Atrium, MG Road',
    nameMl: 'സെന്റർ സ്ക്വയർ മാൾ ഗ്രൗണ്ട് ഏട്രിയം, എം.ജി റോഡ്',
    spotType: 'MALL',
    address: 'Mahatma Gandhi Rd, Rajaji Junction, Kochi 682035',
    lat: 9.9765,
    lng: 76.2845,
    hasCctv: true,
    is24Hours: false,
  },
  {
    slug: 'fort-kochi-tourist-police-aid',
    localitySlug: 'fort-kochi',
    nameEn: 'Fort Kochi Ferry Terminal Tourist Police Aid Post',
    nameMl: 'ഫോർട്ട് കൊച്ചി ടൂറിസ്റ്റ് പോലീസ് എയ്ഡ് പോസ്റ്റ്',
    spotType: 'POLICE_AID',
    address: 'River Rd, Fort Kochi Water Metro & Ferry Plaza, Kochi 682001',
    lat: 9.9673,
    lng: 76.2427,
    hasCctv: true,
    is24Hours: true,
  },
  {
    slug: 'kalamassery-cusat-metro-concourse',
    localitySlug: 'kalamassery',
    nameEn: 'CUSAT Kochi Metro Station Concourse, Kalamassery',
    nameMl: 'കുസാറ്റ് കൊച്ചി മെട്രോ സ്റ്റേഷൻ, കളമശ്ശേരി',
    spotType: 'METRO',
    address: 'NH-544 University Junction, KMRL CUSAT Concourse, Kalamassery 683104',
    lat: 10.0468,
    lng: 76.3182,
    hasCctv: true,
    is24Hours: false,
  },
  {
    slug: 'thrippunithura-terminal-metro-concourse',
    localitySlug: 'thrippunithura',
    nameEn: 'Thrippunithura Terminal Kochi Metro Concourse',
    nameMl: 'തൃപ്പൂണിത്തുറ ടെർമിനൽ കൊച്ചി മെട്രോ സ്റ്റേഷൻ',
    spotType: 'METRO',
    address: 'SN Junction / Railway Feeder Plaza, KMRL Thrippunithura Terminal 682301',
    lat: 9.9512,
    lng: 76.3498,
    hasCctv: true,
    is24Hours: false,
  },
];

export const PHASE3_SAFE_MEET_SPOTS: readonly Phase3SafeMeetSpotSeedDef[] =
  RAW_PHASE3_SAFE_MEET_SPOTS.map((spot) => ({
    ...spot,
    id: seedUuid(`safe_meet_spot:${spot.slug}`),
  }));

// ============================================================================
// 3. PHASE 3 CATEGORY SCHEMAS (`fashion`, `hobbies`, `pets`, `commercial`, `free`)
// ============================================================================

function opt(value: string, en: string, ml: string): CategoryFieldOption {
  return { value, label: { en, ml } };
}

function deriveFacets(fields: readonly CategoryFieldDef[]): CategoryFacetConfig[] {
  const facets: CategoryFacetConfig[] = [];
  for (const f of fields) {
    if (f.facetConfig) {
      facets.push({ fieldKey: f.key, ...f.facetConfig });
    }
  }
  return facets.sort((a, b) => a.priority - b.priority);
}

function buildPhase3Category(bp: {
  readonly key: string;
  readonly modeKey: Extract<ModeKey, 'fashion' | 'hobbies' | 'pets' | 'commercial' | 'free'>;
  readonly nameEn: string;
  readonly nameMl: string;
  readonly iconKey: string;
  readonly sortOrder: number;
  readonly allowedListingTypes: readonly ListingType[];
  readonly validityDays: number;
  readonly fairPriceModelKey: string;
  readonly fields: readonly CategoryFieldDef[];
  readonly slotKeys: readonly [string, string, string];
}): {
  readonly id: string;
  readonly key: string;
  readonly modeKey: string;
  readonly nameEn: string;
  readonly nameMl: string;
  readonly iconKey: string;
  readonly sortOrder: number;
  readonly allowsSale: boolean;
  readonly allowsRent: boolean;
  readonly allowsGiveaway: boolean;
  readonly listingValidityDays: number;
  readonly schemaJson: CategorySchemaDto;
} {
  const slottedFields: CategoryFieldDef[] = bp.fields.map((f) => {
    const idx = bp.slotKeys.indexOf(f.key);
    if (idx === 0 || idx === 1 || idx === 2) {
      return { ...f, cardSlot: (idx + 1) as 1 | 2 | 3 };
    }
    return f;
  });

  const cardSlots: CategoryCardSlot[] = bp.slotKeys.map((fieldKey, idx) => {
    const field = slottedFields.find((f) => f.key === fieldKey);
    const unitEn = field?.unit?.en ? ` ${field.unit.en}` : '';
    const unitMl = field?.unit?.ml ? ` ${field.unit.ml}` : '';
    return {
      slot: (idx + 1) as 1 | 2 | 3,
      fieldKey,
      formatTemplate: { en: `{value}${unitEn}`, ml: `{value}${unitMl}` },
    };
  });

  const allFieldKeys = slottedFields.map((f) => f.key);
  const validatedSchema = CategorySchemaDtoSchema.parse({
    categoryKey: bp.key,
    modeKey: bp.modeKey,
    schemaVersion: 1,
    name: { en: bp.nameEn, ml: bp.nameMl },
    allowedListingTypes: [...bp.allowedListingTypes],
    requiresCondition: true,
    supportsBoundary: false,
    fairPriceModelKey: bp.fairPriceModelKey,
    fields: slottedFields,
    facets: deriveFacets(slottedFields),
    cardSlots,
    detailSections: [
      {
        id: 'specifications',
        title: { en: 'Key Specifications', ml: 'പ്രധാന വിവരങ്ങൾ' },
        fieldKeys: allFieldKeys,
      },
    ],
    sellSteps: [
      {
        stepKey: 'details',
        title: { en: 'Item Specifications', ml: 'വിവരങ്ങൾ നൽകുക' },
        fieldKeys: allFieldKeys,
      },
    ],
    mapPinTemplate: {
      iconKey: bp.iconKey,
      badgeFieldKey: bp.slotKeys[0],
      showBoundary: false,
    },
  });

  return {
    id: seedUuid(`category:${bp.key}`),
    key: bp.key,
    modeKey: bp.modeKey,
    nameEn: bp.nameEn,
    nameMl: bp.nameMl,
    iconKey: bp.iconKey,
    sortOrder: bp.sortOrder,
    allowsSale: bp.allowedListingTypes.includes('SALE'),
    allowsRent: bp.allowedListingTypes.includes('RENT'),
    allowsGiveaway: bp.allowedListingTypes.includes('GIVEAWAY'),
    listingValidityDays: bp.validityDays,
    schemaJson: validatedSchema,
  };
}

const FASHION_FIELDS: readonly CategoryFieldDef[] = [
  {
    key: 'brand',
    type: 'string',
    label: { en: 'Brand', ml: 'ബ്രാൻഡ്' },
    requiredForPublish: true,
    validation: { minLength: 2, maxLength: 60 },
    facetConfig: { filterType: 'exact', priority: 1, quickChip: true },
    uiHint: { widget: 'text', group: 'fashion' },
  },
  {
    key: 'size',
    type: 'string',
    label: { en: 'Size', ml: 'സൈസ്' },
    requiredForPublish: true,
    validation: { minLength: 1, maxLength: 20 },
    facetConfig: { filterType: 'exact', priority: 2, quickChip: true },
    uiHint: { widget: 'chips', group: 'fashion' },
  },
  {
    key: 'gender',
    type: 'enum',
    label: { en: 'Segment', ml: 'വിഭാഗം' },
    requiredForPublish: true,
    options: [
      opt('men', 'Men', 'പുരുഷന്മാർ'),
      opt('women', 'Women', 'സ്ത്രീകൾ'),
      opt('unisex', 'Unisex', 'യൂണിസെക്സ്'),
      opt('kids', 'Kids', 'കുട്ടികൾ'),
    ],
    facetConfig: { filterType: 'multi_enum', priority: 3, quickChip: true },
    uiHint: { widget: 'chips', group: 'fashion' },
  },
];

const HOBBIES_FIELDS: readonly CategoryFieldDef[] = [
  {
    key: 'brand',
    type: 'string',
    label: { en: 'Brand / Author', ml: 'ബ്രാൻഡ് / ഗ്രന്ഥകർത്താവ്' },
    requiredForPublish: true,
    validation: { minLength: 2, maxLength: 80 },
    facetConfig: { filterType: 'exact', priority: 1, quickChip: true },
    uiHint: { widget: 'text', group: 'hobbies' },
  },
  {
    key: 'age_years',
    type: 'integer',
    label: { en: 'Age', ml: 'പഴക്കം' },
    unit: { key: 'yrs', en: 'yrs', ml: 'വർഷം' },
    requiredForPublish: true,
    validation: { min: 0, max: 50 },
    facetConfig: { filterType: 'range', priority: 2, quickChip: true },
    uiHint: { widget: 'number', group: 'hobbies' },
  },
  {
    key: 'pickup_size',
    type: 'enum',
    label: { en: 'Pickup Size', ml: 'വാഹന വലുപ്പം' },
    requiredForPublish: true,
    options: [
      opt('small', 'Carry Bag', 'ചെറുത്'),
      opt('medium', 'Car Boot', 'ഇടത്തരം'),
      opt('large', 'Mini-Tempo', 'വലുത്'),
    ],
    facetConfig: { filterType: 'multi_enum', priority: 3, quickChip: false },
    uiHint: { widget: 'chips', group: 'hobbies' },
  },
];

const PETS_FIELDS: readonly CategoryFieldDef[] = [
  {
    key: 'species',
    type: 'enum',
    label: { en: 'Legal Domestic Species', ml: 'വളർത്തുമൃഗ ഇനം' },
    requiredForPublish: true,
    options: [
      opt('dog', 'Domestic Dog', 'നായ'),
      opt('cat', 'Domestic Cat', 'പൂച്ച'),
      opt('ornamental_fish', 'Aquarium Fish', 'അലങ്കാര മത്സ്യം'),
      opt('budgerigar_cockatiel', 'Legal Non-Native Pet Bird', 'ബഡ്ജറിഗർ / കോക്കറ്റീൽ'),
      opt('pet_supply', 'Pet Food & Accessories', 'പെറ്റ് ആക്സസറികൾ'),
    ],
    facetConfig: { filterType: 'multi_enum', priority: 1, quickChip: true },
    uiHint: { widget: 'chips', group: 'pets' },
  },
  {
    key: 'breed',
    type: 'string',
    label: { en: 'Breed / Variety', ml: 'ബ്രീഡ്' },
    requiredForPublish: true,
    validation: { minLength: 2, maxLength: 60 },
    facetConfig: { filterType: 'exact', priority: 2, quickChip: true },
    uiHint: { widget: 'text', group: 'pets' },
  },
  {
    key: 'age_weeks',
    type: 'integer',
    label: { en: 'Age (Weeks, >= 8 wks)', ml: 'പ്രായം (ആഴ്ചകൾ >= 8)' },
    unit: { key: 'wks', en: 'wks', ml: 'ആഴ്ച' },
    requiredForPublish: true,
    validation: { min: 8, max: 1040 },
    facetConfig: { filterType: 'range', priority: 3, quickChip: true },
    uiHint: { widget: 'number', group: 'pets' },
  },
  {
    key: 'vaccinated',
    type: 'boolean',
    label: { en: 'Vaccinated', ml: 'വാക്സിനേഷൻ എടുത്തത്' },
    requiredForPublish: true,
    facetConfig: { filterType: 'boolean', priority: 4, quickChip: true },
    uiHint: { widget: 'toggle', group: 'pets' },
  },
  {
    key: 'is_adoption',
    type: 'boolean',
    label: { en: 'Adoption / Rehoming', ml: 'അഡോപ്ഷൻ' },
    requiredForPublish: true,
    facetConfig: { filterType: 'boolean', priority: 5, quickChip: true },
    uiHint: { widget: 'toggle', group: 'pets' },
  },
];

const COMMERCIAL_FIELDS: readonly CategoryFieldDef[] = [
  {
    key: 'brand',
    type: 'string',
    label: { en: 'Brand', ml: 'ബ്രാൻഡ്' },
    requiredForPublish: true,
    validation: { minLength: 2, maxLength: 60 },
    facetConfig: { filterType: 'exact', priority: 1, quickChip: true },
    uiHint: { widget: 'text', group: 'commercial' },
  },
  {
    key: 'year',
    type: 'integer',
    label: { en: 'Manufacture Year', ml: 'നിർമ്മാണ വർഷം' },
    requiredForPublish: true,
    validation: { min: 2000, max: 2027 },
    facetConfig: { filterType: 'range', priority: 2, quickChip: true },
    uiHint: { widget: 'number', group: 'commercial' },
  },
  {
    key: 'gst_invoice_available',
    type: 'boolean',
    label: { en: 'GST Invoice Available', ml: 'ജി.എസ്.ടി ബിൽ ലഭ്യം' },
    requiredForPublish: true,
    facetConfig: { filterType: 'boolean', priority: 3, quickChip: true },
    uiHint: { widget: 'toggle', group: 'commercial' },
  },
  {
    key: 'pickup_size',
    type: 'enum',
    label: { en: 'Pickup Vehicle Size', ml: 'വാഹന വലുപ്പം' },
    requiredForPublish: true,
    options: [
      opt('medium', 'Car / Van', 'വാൻ'),
      opt('large', 'Mini-Tempo', 'മിനി ടെമ്പോ'),
      opt('xl', 'Goods Truck', 'ലോറി'),
    ],
    facetConfig: { filterType: 'multi_enum', priority: 4, quickChip: false },
    uiHint: { widget: 'chips', group: 'commercial' },
  },
];

const FREE_FIELDS: readonly CategoryFieldDef[] = [
  {
    key: 'item_category_tag',
    type: 'enum',
    label: { en: 'Item Group', ml: 'ഇനം' },
    requiredForPublish: true,
    options: [
      opt('household', 'Household', 'വീട്ടുപകരണം'),
      opt('books', 'Books & Study', 'പുസ്തകങ്ങൾ'),
      opt('electronics', 'Electronics', 'ഇലക്ട്രോണിക്സ്'),
      opt('furniture', 'Furniture', 'ഫർണിച്ചർ'),
    ],
    facetConfig: { filterType: 'multi_enum', priority: 1, quickChip: true },
    uiHint: { widget: 'chips', group: 'free' },
  },
  {
    key: 'pickup_size',
    type: 'enum',
    label: { en: 'Pickup Size', ml: 'കൊണ്ടുപോകാൻ വേണ്ട വാഹനം' },
    requiredForPublish: true,
    options: [
      opt('small', 'Two-Wheeler / Bag', 'ഇരുചക്ര വാഹനം'),
      opt('medium', 'Car Boot', 'കാർ'),
      opt('large', 'Mini-Tempo', 'മിനി ടെമ്പോ'),
    ],
    facetConfig: { filterType: 'multi_enum', priority: 2, quickChip: true },
    uiHint: { widget: 'chips', group: 'free' },
  },
  {
    key: 'pickup_by',
    type: 'date',
    label: { en: 'Pickup Before', ml: 'അവസാന തീയതി' },
    requiredForPublish: true,
    uiHint: { widget: 'date', group: 'free' },
  },
];

export const PHASE3_SEED_CATEGORIES = [
  // fashion
  buildPhase3Category({
    key: 'fashion.mens',
    modeKey: 'fashion',
    nameEn: "Men's Apparel",
    nameMl: 'പുരുഷന്മാരുടെ വസ്ത്രങ്ങൾ',
    iconKey: 'checkroom',
    sortOrder: 1,
    allowedListingTypes: ['SALE', 'GIVEAWAY'],
    validityDays: 30,
    fairPriceModelKey: 'fashion_brand_condition_v1',
    fields: FASHION_FIELDS,
    slotKeys: ['brand', 'size', 'gender'],
  }),
  buildPhase3Category({
    key: 'fashion.womens',
    modeKey: 'fashion',
    nameEn: "Women's & Ethnic Wear",
    nameMl: 'സ്ത്രീകളുടെ വസ്ത്രങ്ങൾ',
    iconKey: 'checkroom',
    sortOrder: 2,
    allowedListingTypes: ['SALE', 'GIVEAWAY'],
    validityDays: 30,
    fairPriceModelKey: 'fashion_brand_condition_v1',
    fields: FASHION_FIELDS,
    slotKeys: ['brand', 'size', 'gender'],
  }),
  buildPhase3Category({
    key: 'fashion.footwear',
    modeKey: 'fashion',
    nameEn: 'Footwear & Sneakers',
    nameMl: 'പാദരക്ഷകൾ',
    iconKey: 'steps',
    sortOrder: 3,
    allowedListingTypes: ['SALE', 'GIVEAWAY'],
    validityDays: 30,
    fairPriceModelKey: 'fashion_brand_condition_v1',
    fields: FASHION_FIELDS,
    slotKeys: ['brand', 'size', 'gender'],
  }),
  buildPhase3Category({
    key: 'fashion.watches',
    modeKey: 'fashion',
    nameEn: 'Watches & Eyewear',
    nameMl: 'വാച്ചുകൾ & കണ്ണടകൾ',
    iconKey: 'watch',
    sortOrder: 4,
    allowedListingTypes: ['SALE'],
    validityDays: 30,
    fairPriceModelKey: 'fashion_brand_condition_v1',
    fields: FASHION_FIELDS,
    slotKeys: ['brand', 'size', 'gender'],
  }),
  // hobbies
  buildPhase3Category({
    key: 'hobbies.books',
    modeKey: 'hobbies',
    nameEn: 'Books & Academic Texts',
    nameMl: 'പുസ്തകങ്ങൾ',
    iconKey: 'menu_book',
    sortOrder: 1,
    allowedListingTypes: ['SALE', 'GIVEAWAY'],
    validityDays: 30,
    fairPriceModelKey: 'hobbies_condition_age_v1',
    fields: HOBBIES_FIELDS,
    slotKeys: ['brand', 'age_years', 'pickup_size'],
  }),
  buildPhase3Category({
    key: 'hobbies.musical_instruments',
    modeKey: 'hobbies',
    nameEn: 'Musical Instruments',
    nameMl: 'സംഗീത ഉപകരണങ്ങൾ',
    iconKey: 'piano',
    sortOrder: 2,
    allowedListingTypes: ['SALE'],
    validityDays: 30,
    fairPriceModelKey: 'hobbies_condition_age_v1',
    fields: HOBBIES_FIELDS,
    slotKeys: ['brand', 'age_years', 'pickup_size'],
  }),
  buildPhase3Category({
    key: 'hobbies.sports_fitness',
    modeKey: 'hobbies',
    nameEn: 'Sports & Gym Equipment',
    nameMl: 'കായിക ഉപകരണങ്ങൾ',
    iconKey: 'sports_cricket',
    sortOrder: 3,
    allowedListingTypes: ['SALE', 'GIVEAWAY'],
    validityDays: 30,
    fairPriceModelKey: 'hobbies_condition_age_v1',
    fields: HOBBIES_FIELDS,
    slotKeys: ['brand', 'age_years', 'pickup_size'],
  }),
  // pets (strictly >= 8 weeks legal domestic!)
  buildPhase3Category({
    key: 'pets.dogs',
    modeKey: 'pets',
    nameEn: 'Domestic Dogs (>= 8 Weeks)',
    nameMl: 'വളർത്തു നായ്ക്കൾ (>= 8 ആഴ്ച)',
    iconKey: 'pets',
    sortOrder: 1,
    allowedListingTypes: ['SALE', 'GIVEAWAY'],
    validityDays: 30,
    fairPriceModelKey: 'pets_domestic_v1',
    fields: PETS_FIELDS,
    slotKeys: ['breed', 'age_weeks', 'vaccinated'],
  }),
  buildPhase3Category({
    key: 'pets.cats',
    modeKey: 'pets',
    nameEn: 'Domestic Cats (>= 8 Weeks)',
    nameMl: 'വളർത്തു പൂച്ചകൾ (>= 8 ആഴ്ച)',
    iconKey: 'pets',
    sortOrder: 2,
    allowedListingTypes: ['SALE', 'GIVEAWAY'],
    validityDays: 30,
    fairPriceModelKey: 'pets_domestic_v1',
    fields: PETS_FIELDS,
    slotKeys: ['breed', 'age_weeks', 'vaccinated'],
  }),
  buildPhase3Category({
    key: 'pets.fish_aquarium',
    modeKey: 'pets',
    nameEn: 'Aquarium Fish & Tanks',
    nameMl: 'അക്വേറിയം & മത്സ്യങ്ങൾ',
    iconKey: 'set_meal',
    sortOrder: 3,
    allowedListingTypes: ['SALE', 'GIVEAWAY'],
    validityDays: 30,
    fairPriceModelKey: 'pets_domestic_v1',
    fields: PETS_FIELDS,
    slotKeys: ['breed', 'age_weeks', 'vaccinated'],
  }),
  buildPhase3Category({
    key: 'pets.food_accessories',
    modeKey: 'pets',
    nameEn: 'Pet Crates, Food & Supplies',
    nameMl: 'പെറ്റ് ഫുഡ് & ആക്സസറികൾ',
    iconKey: 'pets',
    sortOrder: 4,
    allowedListingTypes: ['SALE', 'GIVEAWAY'],
    validityDays: 30,
    fairPriceModelKey: 'pets_domestic_v1',
    fields: PETS_FIELDS,
    slotKeys: ['breed', 'age_weeks', 'is_adoption'],
  }),
  // commercial
  buildPhase3Category({
    key: 'commercial.restaurant_kitchen',
    modeKey: 'commercial',
    nameEn: 'Commercial Kitchen & Cafe Gear',
    nameMl: 'കൊമേഴ്സ്യൽ കിച്ചൺ ഉപകരണങ്ങൾ',
    iconKey: 'storefront',
    sortOrder: 1,
    allowedListingTypes: ['SALE'],
    validityDays: 30,
    fairPriceModelKey: 'commercial_depreciation_v1',
    fields: COMMERCIAL_FIELDS,
    slotKeys: ['brand', 'year', 'gst_invoice_available'],
  }),
  buildPhase3Category({
    key: 'commercial.office_pos',
    modeKey: 'commercial',
    nameEn: 'Retail POS, Billing & Racks',
    nameMl: 'ബില്ലിംഗ് & റീട്ടെയിൽ ഉപകരണങ്ങൾ',
    iconKey: 'point_of_sale',
    sortOrder: 2,
    allowedListingTypes: ['SALE'],
    validityDays: 30,
    fairPriceModelKey: 'commercial_depreciation_v1',
    fields: COMMERCIAL_FIELDS,
    slotKeys: ['brand', 'year', 'gst_invoice_available'],
  }),
  buildPhase3Category({
    key: 'commercial.machinery',
    modeKey: 'commercial',
    nameEn: 'Workshop & Light Machinery',
    nameMl: 'വർക്ക്ഷോപ്പ് മെഷീനുകൾ',
    iconKey: 'precision_manufacturing',
    sortOrder: 3,
    allowedListingTypes: ['SALE'],
    validityDays: 30,
    fairPriceModelKey: 'commercial_depreciation_v1',
    fields: COMMERCIAL_FIELDS,
    slotKeys: ['brand', 'year', 'pickup_size'],
  }),
  // free
  buildPhase3Category({
    key: 'free.household',
    modeKey: 'free',
    nameEn: 'Free Household Giveaways',
    nameMl: 'സൗജന്യ വീട്ടുപകരണങ്ങൾ',
    iconKey: 'redeem',
    sortOrder: 1,
    allowedListingTypes: ['GIVEAWAY'],
    validityDays: 30,
    fairPriceModelKey: 'free_giveaway_v1',
    fields: FREE_FIELDS,
    slotKeys: ['item_category_tag', 'pickup_size', 'pickup_by'],
  }),
  buildPhase3Category({
    key: 'free.books_study',
    modeKey: 'free',
    nameEn: 'Free Study Books & Notes',
    nameMl: 'സൗജന്യ പുസ്തകങ്ങൾ',
    iconKey: 'redeem',
    sortOrder: 2,
    allowedListingTypes: ['GIVEAWAY'],
    validityDays: 30,
    fairPriceModelKey: 'free_giveaway_v1',
    fields: FREE_FIELDS,
    slotKeys: ['item_category_tag', 'pickup_size', 'pickup_by'],
  }),
  buildPhase3Category({
    key: 'free.furniture',
    modeKey: 'free',
    nameEn: 'Free Moving-Out Furniture',
    nameMl: 'സൗജന്യ ഫർണിച്ചറുകൾ',
    iconKey: 'redeem',
    sortOrder: 3,
    allowedListingTypes: ['GIVEAWAY'],
    validityDays: 30,
    fairPriceModelKey: 'free_giveaway_v1',
    fields: FREE_FIELDS,
    slotKeys: ['item_category_tag', 'pickup_size', 'pickup_by'],
  }),
] as const;

// ============================================================================
// 4. 540 KOCHI (`Ernakulam`) ACTIVE LISTINGS ACROSS ALL 10 MODES
// ============================================================================

interface ModeListingQuota {
  readonly modeKey: string;
  readonly count: number;
  readonly categoryKeys: readonly string[];
}

const KOCHI_MODE_QUOTAS: readonly ModeListingQuota[] = [
  {
    modeKey: 'real_estate',
    count: 70,
    categoryKeys: [
      'real_estate.land',
      'real_estate.house',
      'real_estate.apartment',
      'real_estate.villa',
      'real_estate.commercial_space',
      'real_estate.pg_hostel',
    ],
  },
  {
    modeKey: 'motors',
    count: 65,
    categoryKeys: ['motors.car', 'motors.bike', 'motors.scooter', 'motors.bicycle'],
  },
  {
    modeKey: 'gadgets',
    count: 65,
    categoryKeys: [
      'gadgets.mobile',
      'gadgets.laptop',
      'gadgets.tablet',
      'gadgets.audio',
      'gadgets.camera',
    ],
  },
  {
    modeKey: 'appliances',
    count: 55,
    categoryKeys: [
      'appliances.refrigerator',
      'appliances.washing_machine',
      'appliances.air_conditioner',
      'appliances.television',
      'appliances.water_purifier',
    ],
  },
  {
    modeKey: 'furniture',
    count: 55,
    categoryKeys: [
      'furniture.sofa',
      'furniture.bed',
      'furniture.wardrobe',
      'furniture.dining',
      'furniture.office',
    ],
  },
  {
    modeKey: 'fashion',
    count: 50,
    categoryKeys: ['fashion.mens', 'fashion.womens', 'fashion.footwear', 'fashion.watches'],
  },
  {
    modeKey: 'hobbies',
    count: 45,
    categoryKeys: ['hobbies.books', 'hobbies.musical_instruments', 'hobbies.sports_fitness'],
  },
  {
    modeKey: 'pets',
    count: 45,
    categoryKeys: ['pets.dogs', 'pets.cats', 'pets.fish_aquarium', 'pets.food_accessories'],
  },
  {
    modeKey: 'commercial',
    count: 45,
    categoryKeys: [
      'commercial.restaurant_kitchen',
      'commercial.office_pos',
      'commercial.machinery',
    ],
  },
  {
    modeKey: 'free',
    count: 45,
    categoryKeys: ['free.household', 'free.books_study', 'free.furniture'],
  },
];

interface KochiCatalogTemplate {
  readonly titlesEn: readonly string[];
  readonly titlesMl: readonly string[];
  readonly priceMin: number;
  readonly priceMax: number;
  readonly step: number;
}

const KOCHI_TEMPLATES: Readonly<Record<string, KochiCatalogTemplate>> = {
  'real_estate.land': {
    titlesEn: ['Clear-title Residential Plot', 'Gated Villa Plot near Metro', 'Tar-road Frontage Plot'],
    titlesMl: ['നിരപ്പായ ഹൗസ് പ്ലോട്ട് വിൽപ്പനയ്ക്ക്', 'മെട്രോയ്ക്ക് സമീപം റസിഡൻഷ്യൽ പ്ലോട്ട്'],
    priceMin: 2_500_000,
    priceMax: 16_000_000,
    step: 100_000,
  },
  'real_estate.house': {
    titlesEn: ['3BHK Independent House with Car Porch', '4BHK Modern Architect Home'],
    titlesMl: ['3BHK സ്വതന്ത്ര വീട് വിൽപ്പനയ്ക്ക്', 'കാർ പോർച്ചുള്ള 4BHK വീട്'],
    priceMin: 6_500_000,
    priceMax: 22_000_000,
    step: 250_000,
  },
  'real_estate.apartment': {
    titlesEn: ['2BHK High-Rise Flat near Infopark', '3BHK Waterfront View Apartment'],
    titlesMl: ['ഇൻഫോപാർക്കിനടുത്ത് 2BHK ഫ്ലാറ്റ്', '3BHK അപ്പാർട്ട്മെന്റ് വിൽപ്പനയ്ക്ക്'],
    priceMin: 4_200_000,
    priceMax: 14_500_000,
    step: 100_000,
  },
  'real_estate.villa': {
    titlesEn: ['4BHK Gated Community Villa', '3BHK Contemporary Duplex Villa'],
    titlesMl: ['ഗേറ്റഡ് കമ്മ്യൂണിറ്റി 4BHK വില്ല', '3BHK ഡ്യൂപ്ലെക്സ് വില്ല'],
    priceMin: 9_000_000,
    priceMax: 28_000_000,
    step: 250_000,
  },
  'real_estate.commercial_space': {
    titlesEn: ['Plug-and-Play IT Office 1500 sqft', 'Main Road Retail Showroom Space'],
    titlesMl: ['മെയിൻ റോഡ് കൊമേഴ്സ്യൽ ഷോപ്പ് സ്പേസ്', '1500 ച.അടി ഓഫീസ് സ്പേസ്'],
    priceMin: 45_000,
    priceMax: 180_000,
    step: 5_000,
  },
  'real_estate.pg_hostel': {
    titlesEn: ['AC Executive PG near Infopark', 'Ladies Hostel near Kochi Metro'],
    titlesMl: ['ഇൻഫോപാർക്കിനടുത്ത് എ.സി പി.ജി', 'മെട്രോയ്ക്ക് സമീപം ലേഡീസ് ഹോസ്റ്റൽ'],
    priceMin: 5_500,
    priceMax: 11_500,
    step: 500,
  },
  'motors.car': {
    titlesEn: ['Maruti Brezza ZXi+ KL-07', 'Hyundai Creta SX Automatic KL-07', 'Honda City VX'],
    titlesMl: ['KL-07 സിംഗിൾ ഓണർ കാർ വിൽപ്പനയ്ക്ക്', 'ഹ്യുണ്ടായ് ക്രേറ്റ ഓട്ടോമാറ്റിക് KL-07'],
    priceMin: 450_000,
    priceMax: 1_650_000,
    step: 10_000,
  },
  'motors.bike': {
    titlesEn: ['Royal Enfield Hunter 350 KL-07', 'Yamaha MT-15 V2', 'Honda CB350 Hness'],
    titlesMl: ['റോയൽ എൻഫീൽഡ് 350 KL-07', 'യമഹ MT-15 നല്ല കണ്ടീഷൻ'],
    priceMin: 65_000,
    priceMax: 210_000,
    step: 2_500,
  },
  'motors.scooter': {
    titlesEn: ['Ather 450X Gen 3 EV Scooter', 'Honda Activa 125 H-Smart', 'TVS iQube Electric'],
    titlesMl: ['ഹോണ്ട ആക്ടിവ 125 സിംഗിൾ ഓണർ', 'ഏഥർ 450X ഇലക്ട്രിക് സ്കൂട്ടർ'],
    priceMin: 48_000,
    priceMax: 135_000,
    step: 2_000,
  },
  'motors.bicycle': {
    titlesEn: ['Firefox Road Runner Hybrid Cycle', 'Decathlon Rockrider MTB 27.5'],
    titlesMl: ['ഗിയർ സൈക്കിൾ നല്ല കണ്ടീഷൻ', 'ഡെക്കാത്‌ലോൺ MTB സൈക്കിൾ'],
    priceMin: 6_500,
    priceMax: 24_000,
    step: 500,
  },
  'gadgets.mobile': {
    titlesEn: ['iPhone 15 Pro 256GB with Bill', 'Samsung Galaxy S24 Ultra 256GB', 'OnePlus 12 16GB'],
    titlesMl: ['ഐഫോൺ 15 പ്രോ ബില്ലും ബോക്സും സഹിതം', 'സാംസങ് S24 അൾട്രാ 256GB'],
    priceMin: 24_000,
    priceMax: 96_000,
    step: 1_000,
  },
  'gadgets.laptop': {
    titlesEn: ['MacBook Air M2 16GB/512GB', 'Lenovo ThinkPad T14 Gen 3', 'Dell XPS 13 Core i7'],
    titlesMl: ['മാക്ബുക്ക് എയർ M2 16GB ലാപ്ടോപ്പ്', 'ലെനോവോ തിങ്ക്പാഡ് ഓഫീസ് ലാപ്ടോപ്പ്'],
    priceMin: 36_000,
    priceMax: 115_000,
    step: 2_000,
  },
  'gadgets.tablet': {
    titlesEn: ['iPad Air M1 64GB Wi-Fi', 'Samsung Galaxy Tab S9 FE with S-Pen'],
    titlesMl: ['ഐപാഡ് എയർ M1 നല്ല കണ്ടീഷൻ', 'സാംസങ് ടാബ് S9 FE'],
    priceMin: 22_000,
    priceMax: 58_000,
    step: 1_000,
  },
  'gadgets.audio': {
    titlesEn: ['Sony WH-1000XM5 ANC Headphones', 'AirPods Pro 2nd Gen USB-C'],
    titlesMl: ['സോണി XM5 നോയ്സ് ക്യാൻസലിംഗ് ഹെഡ്ഫോൺ', 'എയർപോഡ്സ് പ്രോ USB-C'],
    priceMin: 9_000,
    priceMax: 24_000,
    step: 500,
  },
  'gadgets.camera': {
    titlesEn: ['Sony Alpha A6400 Mirrorless Kit', 'Canon EOS R50 Content Creator Kit'],
    titlesMl: ['സോണി ആൽഫ മിറർലെസ്സ് ക്യാമറ', 'കാനൺ EOS R50 ക്യാമറ കിറ്റ്'],
    priceMin: 42_000,
    priceMax: 88_000,
    step: 2_000,
  },
  'appliances.refrigerator': {
    titlesEn: ['Samsung 322L Convertible Frost-Free Fridge', 'LG 260L Smart Inverter Fridge'],
    titlesMl: ['സാംസങ് ഡബിൾ ഡോർ ഫ്രിഡ്ജ്', 'എൽ.ജി ഇൻവെർട്ടർ ഫ്രിഡ്ജ്'],
    priceMin: 11_000,
    priceMax: 28_000,
    step: 500,
  },
  'appliances.washing_machine': {
    titlesEn: ['Bosch 7kg Front-Load Washing Machine', 'IFB 6.5kg Fully Automatic Front Load'],
    titlesMl: ['ബോഷ് ഫ്രണ്ട് ലോഡ് വാഷിംഗ് മെഷീൻ', 'IFB ഓട്ടോമാറ്റിക് വാഷിംഗ് മെഷീൻ'],
    priceMin: 10_500,
    priceMax: 25_000,
    step: 500,
  },
  'appliances.air_conditioner': {
    titlesEn: ['Daikin 1.5 Ton 5-Star Inverter Split AC', 'LG 1.5 Ton Dual Inverter AC'],
    titlesMl: ['ഡൈക്കിൻ 1.5 ടൺ 5-സ്റ്റാർ സ്പ്ലിറ്റ് എ.സി', 'എൽ.ജി ഇൻവെർട്ടർ എ.സി'],
    priceMin: 18_000,
    priceMax: 34_000,
    step: 1_000,
  },
  'appliances.television': {
    titlesEn: ['Sony Bravia 55-inch 4K Google TV', 'LG 43-inch 4K UHD Smart TV'],
    titlesMl: ['സോണി ബ്രാവിയ 55 ഇഞ്ച് 4K സ്മാർട്ട് ടി.വി', 'എൽ.ജി 43 ഇഞ്ച് 4K ടി.വി'],
    priceMin: 16_000,
    priceMax: 48_000,
    step: 1_000,
  },
  'appliances.water_purifier': {
    titlesEn: ['Aquaguard RO+UV Copper Water Purifier', 'Kent Supreme Alkaline RO Purifier'],
    titlesMl: ['അക്വാഗാർഡ് RO വാട്ടർ പ്യൂരിഫയർ', 'കെന്റ് RO വാട്ടർ പ്യൂരിഫയർ'],
    priceMin: 4_500,
    priceMax: 11_000,
    step: 500,
  },
  'furniture.sofa': {
    titlesEn: ['Nilambur Teak 5-Seater Living Room Sofa', 'Wakefit L-Shaped Fabric Lounger Sofa'],
    titlesMl: ['നിലമ്പൂർ തേക്ക് 5 സീറ്റർ സോഫ സെറ്റ്', 'എൽ-ഷേപ്പ് ഫാബ്രിക് സോഫ'],
    priceMin: 12_000,
    priceMax: 42_000,
    step: 1_000,
  },
  'furniture.bed': {
    titlesEn: ['Solid Teak Queen-Size Cot with Storage', 'Wakefit King Bed + Orthopedic Mattress'],
    titlesMl: ['തേക്ക് തടി ക്വീൻ സൈസ് കട്ടിൽ', 'കിംഗ് സൈസ് കട്ടിലും മെത്തയും'],
    priceMin: 10_000,
    priceMax: 36_000,
    step: 1_000,
  },
  'furniture.wardrobe': {
    titlesEn: ['3-Door Engineered Wood Wardrobe with Mirror', 'Godrej Steel Almirah'],
    titlesMl: ['3 ഡോർ വാർഡ്രോബ് അലമാര', 'ഗോദ്റെജ് സ്റ്റീൽ അലമാര'],
    priceMin: 7_500,
    priceMax: 24_000,
    step: 500,
  },
  'furniture.dining': {
    titlesEn: ['6-Seater Rosewood Finish Dining Table Set', '4-Seater Compact Teak Dining Set'],
    titlesMl: ['6 സീറ്റർ തേക്ക് ഡൈനിംഗ് ടേബിൾ സെറ്റ്', '4 സീറ്റർ ഡൈനിംഗ് ടേബിൾ'],
    priceMin: 11_000,
    priceMax: 38_000,
    step: 1_000,
  },
  'furniture.office': {
    titlesEn: ['Featherlite Liberate Ergonomic Mesh Chair', 'Motorized Height-Adjustable Work Desk'],
    titlesMl: ['ഫെതർലൈറ്റ് എർഗണോമിക് ഓഫീസ് ചെയർ', 'വർക്ക് ഫ്രം ഹോം സ്റ്റഡി ടേബിൾ'],
    priceMin: 4_500,
    priceMax: 18_500,
    step: 500,
  },
  'fashion.mens': {
    titlesEn: ['Levi’s 511 Slim Fit Denim Jacket (Unworn)', 'Raymond Tailored Linen Blazer'],
    titlesMl: ['ലെവീസ് ഡെനിം ജാക്കറ്റ് (പുതിയത്)', 'റെയ്മണ്ട് ലിനൻ ബ്ലേസർ'],
    priceMin: 1_200,
    priceMax: 5_500,
    step: 100,
  },
  'fashion.womens': {
    titlesEn: ['Handloom Kasavu Silk Saree with Blouse', 'Fabindia Block-Print Kurta Set'],
    titlesMl: ['കൈത്തറി കസവ് പട്ട് സാരി', 'ഫാബ് ഇന്ത്യ കുർത്ത സെറ്റ്'],
    priceMin: 1_500,
    priceMax: 7_500,
    step: 250,
  },
  'fashion.footwear': {
    titlesEn: ['Nike Air Zoom Pegasus Running Shoes UK 9', ' Birkenstock Arizona Sandals EU 42'],
    titlesMl: ['നൈക്കി റണ്ണിംഗ് ഷൂസ് UK 9', 'ഒറിജിനൽ സ്പോർട്സ് ഷൂസ്'],
    priceMin: 1_800,
    priceMax: 6_800,
    step: 200,
  },
  'fashion.watches': {
    titlesEn: ['Seiko 5 Automatic Stainless Watch with Box', 'Casio G-Shock Solar GA-B2100'],
    titlesMl: ['സെയ്ക്കോ 5 ഓട്ടോമാറ്റിക് വാച്ച്', 'കാസിയോ ജി-ഷോക്ക് സോളാർ വാച്ച്'],
    priceMin: 3_500,
    priceMax: 16_500,
    step: 500,
  },
  'hobbies.books': {
    titlesEn: ['UPSC & Kerala PSC Complete Preparation Book Set', 'CUSAT B.Tech Semester Reference Books'],
    titlesMl: ['കേരള പി.എസ്.സി പഠന പുസ്തക സെറ്റ്', 'എഞ്ചിനീയറിംഗ് റഫറൻസ് പുസ്തകങ്ങൾ'],
    priceMin: 400,
    priceMax: 2_800,
    step: 100,
  },
  'hobbies.musical_instruments': {
    titlesEn: ['Yamaha F310 Acoustic Guitar with Padded Gig Bag', 'Casio CT-S300 61-Key Keyboard'],
    titlesMl: ['യമഹ F310 അക്കൗസ്റ്റിക് ഗിറ്റാർ', 'കാസിയോ 61-കീ കീബോർഡ്'],
    priceMin: 4_500,
    priceMax: 14_500,
    step: 500,
  },
  'hobbies.sports_fitness': {
    titlesEn: ['SG English Willow Cricket Bat + Kit Bag', 'Cultsport Foldable Home Treadmill'],
    titlesMl: ['ഇംഗ്ലീഷ് വില്ലോ ക്രിക്കറ്റ് ബാറ്റും കിറ്റും', 'ഹോം ജിം ഡംബൽ & ബെഞ്ച് സെറ്റ്'],
    priceMin: 2_500,
    priceMax: 22_000,
    step: 500,
  },
  'pets.dogs': {
    titlesEn: [
      'Vaccinated Golden Retriever Puppy (14 Weeks, Vet Certified)',
      'Friendly Indie Dog for Loving Home Adoption (24 Weeks, Vaccinated)',
      'Labrador Retriever Puppy (12 Weeks, Dewormed & Vaccinated)',
    ],
    titlesMl: [
      'വാക്സിനേഷൻ എടുത്ത ലാബ്രഡോർ പപ്പി (12 ആഴ്ച)',
      'വാക്സിനേറ്റ് ചെയ്ത ഇൻഡി നായ അഡോപ്ഷന് (20 ആഴ്ച)',
    ],
    priceMin: 6_000,
    priceMax: 18_000,
    step: 1_000,
  },
  'pets.cats': {
    titlesEn: [
      'Litter-Trained Persian Kitten (14 Weeks, Vaccinated)',
      'Playful Domestic Ginger Cat Adoption (16 Weeks, Vaccinated)',
    ],
    titlesMl: [
      'വാക്സിനേഷൻ പൂർത്തിയായ പേർഷ്യൻ പൂച്ചക്കുട്ടി (14 ആഴ്ച)',
      'വീട്ടിൽ വളർത്തിയ പൂച്ച അഡോപ്ഷന് (18 ആഴ്ച)',
    ],
    priceMin: 4_000,
    priceMax: 14_000,
    step: 1_000,
  },
  'pets.fish_aquarium': {
    titlesEn: ['3-Foot Planted Glass Aquarium with Guppies & Filter', 'Ornamental Goldfish Tank Setup'],
    titlesMl: ['3 അടി അക്വേറിയം ഫിൽറ്ററും ഗപ്പികളും സഹിതം', 'അലങ്കാര മത്സ്യ ടാങ്ക് സെറ്റ്'],
    priceMin: 1_800,
    priceMax: 8_500,
    step: 200,
  },
  'pets.food_accessories': {
    titlesEn: ['IATA Airline-Approved Medium Pet Travel Crate', 'Unopened Royal Canin Adult Dog Food 10kg'],
    titlesMl: ['പെറ്റ് ട്രാവൽ ക്രേറ്റും ബെഡും', 'റോയൽ കാനിൻ പെറ്റ് ഫുഡ് പായ്ക്ക്'],
    priceMin: 1_200,
    priceMax: 5_500,
    step: 100,
  },
  'commercial.restaurant_kitchen': {
    titlesEn: ['Stainless Steel 2-Group Commercial Espresso Machine', 'Blue Star 400L Deep Freezer'],
    titlesMl: ['കൊമേഴ്സ്യൽ എസ്പ്രസ്സോ കോഫി മെഷീൻ', 'ബ്ലൂ സ്റ്റാർ 400L ഡീപ്പ് ഫ്രീസർ'],
    priceMin: 18_000,
    priceMax: 95_000,
    step: 1_000,
  },
  'commercial.office_pos': {
    titlesEn: ['Touchscreen Thermal POS Billing Terminal + Scanner', 'Heavy-Duty Supermarket Display Racks'],
    titlesMl: ['പി.ഒ.എസ് ബില്ലിംഗ് മെഷീനും സ്കാനറും', 'സൂപ്പർമാർക്കറ്റ് ഡിസ്പ്ലേ റാക്കുകൾ'],
    priceMin: 8_500,
    priceMax: 38_000,
    step: 500,
  },
  'commercial.machinery': {
    titlesEn: ['Kirloskar 5kVA Silent Diesel Generator', 'Bosch Heavy-Duty Carpenter Table Saw'],
    titlesMl: ['കിർലോസ്കർ 5kVA സൈലന്റ് ജനറേറ്റർ', 'ബോഷ് വർക്ക്ഷോപ്പ് ടേബിൾ സോ'],
    priceMin: 22_000,
    priceMax: 110_000,
    step: 2_000,
  },
  'free.household': {
    titlesEn: ['Free Moving-Out Kitchen Jars & Storage Boxes', 'Free Curtain Rods & Laundry Basket'],
    titlesMl: ['സൗജന്യമായി നൽകുന്നു: അടുക്കള പാത്രങ്ങളും ബോക്സുകളും', 'സൗജന്യം: സ്റ്റോറേജ് ബോക്സുകൾ'],
    priceMin: 0,
    priceMax: 0,
    step: 0,
  },
  'free.books_study': {
    titlesEn: ['Free NCERT Class 11 & 12 Science Textbooks', 'Free Programming & Novel Collection'],
    titlesMl: ['സൗജന്യമായി നൽകുന്നു: NCERT പ്ലസ് ടു പുസ്തകങ്ങൾ', 'സൗജന്യം: പഠന പുസ്തകങ്ങൾ'],
    priceMin: 0,
    priceMax: 0,
    step: 0,
  },
  'free.furniture': {
    titlesEn: ['Free Wooden Shoe Rack (Self-Pickup Kakkanad)', 'Free Kids Study Table & Plastic Chairs'],
    titlesMl: ['സൗജന്യമായി നൽകുന്നു: തടി ഷൂ റാക്ക്', 'സൗജന്യം: സ്റ്റഡി ടേബിളും കസേരയും'],
    priceMin: 0,
    priceMax: 0,
    step: 0,
  },
};

function buildListingAttributes(
  modeKey: string,
  categoryKey: string,
  idx: number,
  listingType: ListingType,
): Record<string, string | number | boolean> {
  switch (modeKey) {
    case 'real_estate': {
      const cents = 4 + (idx % 12);
      const base: Record<string, string | number | boolean> = {
        area_value: categoryKey === 'real_estate.apartment' ? 950 + (idx % 8) * 120 : cents,
        area_unit: categoryKey === 'real_estate.apartment' ? 'sqft' : 'cents',
        area_sqft_normalized:
          categoryKey === 'real_estate.apartment'
            ? 950 + (idx % 8) * 120
            : Math.round(cents * 435.56),
        facing: (['E', 'N', 'NE', 'W'] as const)[idx % 4]!,
        road_access: true,
        road_width_ft: 16 + (idx % 4) * 4,
        water_source: idx % 2 === 0 ? 'municipal' : 'well',
        electricity: true,
        ownership: 'freehold',
      };
      if (
        categoryKey === 'real_estate.house' ||
        categoryKey === 'real_estate.apartment' ||
        categoryKey === 'real_estate.villa'
      ) {
        base.bedrooms = 2 + (idx % 3);
        base.bathrooms = 2 + (idx % 2);
        base.built_up_sqft = 1100 + (idx % 7) * 180;
        base.furnishing = (['semi', 'full', 'unfurnished'] as const)[idx % 3]!;
        base.parking_slots = 1 + (idx % 2);
      }
      if (listingType === 'RENT') {
        base.deposit_inr = 25_000 + (idx % 5) * 10_000;
        base.tenant_preference = (['family', 'bachelors', 'any'] as const)[idx % 3]!;
        base.furnishing = base.furnishing ?? 'semi';
      }
      return base;
    }
    case 'motors':
      return {
        brand: (['Maruti Suzuki', 'Hyundai', 'Honda', 'Royal Enfield', 'Ather'] as const)[idx % 5]!,
        model: (['Brezza', 'Creta', 'Activa', 'Hunter 350', '450X'] as const)[idx % 5]!,
        year: 2019 + (idx % 6),
        km_driven: 8_000 + (idx % 12) * 4_200,
        fuel: categoryKey === 'motors.scooter' && idx % 2 === 0 ? 'electric' : 'petrol',
        transmission: idx % 2 === 0 ? 'manual' : 'automatic',
        owners: 1 + (idx % 2),
        registration_state: 'KL',
        ...(categoryKey === 'motors.car' ? { body_type: idx % 2 === 0 ? 'suv' : 'hatchback' } : {}),
        ...(categoryKey === 'motors.bike' || categoryKey === 'motors.scooter'
          ? { engine_cc: 125 + (idx % 3) * 100 }
          : {}),
      };
    case 'gadgets':
      return {
        brand: (['Apple', 'Samsung', 'Sony', 'Lenovo', 'OnePlus'] as const)[idx % 5]!,
        model: `Series-${String(12 + (idx % 5))}`,
        bill_available: true,
        box_available: idx % 3 !== 0,
        storage_gb: idx % 2 === 0 ? 256 : 512,
        ram_gb: idx % 2 === 0 ? 8 : 16,
        ...(categoryKey === 'gadgets.laptop' ? { processor: 'Apple M2 / Core i7' } : {}),
      };
    case 'appliances':
      return {
        brand: (['LG', 'Samsung', 'Bosch', 'Daikin', 'Sony'] as const)[idx % 5]!,
        capacity_value: categoryKey === 'appliances.air_conditioner' ? 1.5 : 7 + (idx % 5),
        capacity_unit:
          categoryKey === 'appliances.air_conditioner'
            ? 'ton'
            : categoryKey === 'appliances.television'
              ? 'inch'
              : 'kg',
        age_years: 1 + (idx % 4),
        pickup_size: idx % 2 === 0 ? 'large' : 'medium',
      };
    case 'furniture':
      return {
        material: (['wood', 'engineered_wood', 'fabric', 'metal'] as const)[idx % 4]!,
        age_years: 1 + (idx % 4),
        assembly_required: idx % 2 === 0,
        pickup_size: idx % 2 === 0 ? 'large' : 'xl',
        seating_capacity: 4 + (idx % 3),
      };
    case 'fashion':
      return {
        brand: (['Levis', 'Fabindia', 'Nike', 'Seiko', 'Raymond'] as const)[idx % 5]!,
        size: (['M', 'L', 'XL', 'UK 9', '42mm'] as const)[idx % 5]!,
        gender: (['men', 'women', 'unisex'] as const)[idx % 3]!,
      };
    case 'hobbies':
      return {
        brand: (['Yamaha', 'DC Books', 'SG Cricket', 'Casio'] as const)[idx % 4]!,
        age_years: 1 + (idx % 3),
        pickup_size: idx % 2 === 0 ? 'small' : 'medium',
      };
    case 'pets': {
      // Strictly >= 8 weeks legal domestic species!
      const ageWeeks = 10 + (idx % 24) * 2; // 10..56 weeks (always >= 8 weeks)
      const isSupply = categoryKey === 'pets.food_accessories';
      const species =
        categoryKey === 'pets.dogs'
          ? 'dog'
          : categoryKey === 'pets.cats'
            ? 'cat'
            : categoryKey === 'pets.fish_aquarium'
              ? 'ornamental_fish'
              : 'pet_supply';
      const breed =
        categoryKey === 'pets.dogs'
          ? (['Golden Retriever', 'Labrador Retriever', 'Indian Pariah (Indie)', 'Beagle'] as const)[
              idx % 4
            ]!
          : categoryKey === 'pets.cats'
            ? (['Persian Domestic', 'Indian Domestic Shorthair'] as const)[idx % 2]!
            : categoryKey === 'pets.fish_aquarium'
              ? 'Fancy Guppy & Goldfish'
              : 'Royal Canin / Airline Crate';
      return {
        species,
        breed,
        age_weeks: ageWeeks,
        age_months: Math.max(2, Math.floor(ageWeeks / 4)),
        vaccinated: true,
        is_adoption: !isSupply && idx % 3 === 0,
        legal_domestic: true,
      };
    }
    case 'commercial':
      return {
        brand: (['Blue Star', 'Kirloskar', 'Bosch', 'Posiflex'] as const)[idx % 4]!,
        year: 2021 + (idx % 5),
        gst_invoice_available: idx % 2 === 0,
        pickup_size: idx % 2 === 0 ? 'large' : 'xl',
      };
    case 'free':
    default:
      return {
        item_category_tag:
          categoryKey === 'free.books_study'
            ? 'books'
            : categoryKey === 'free.furniture'
              ? 'furniture'
              : 'household',
        pickup_size: (['small', 'medium', 'large'] as const)[idx % 3]!,
        pickup_by: '2027-03-31',
      };
  }
}

async function ensureBaseReferenceAndUsers(db: PrismaClient): Promise<readonly string[]> {
  // Ensure all 11 canonical modes exist and activate all 5 Phase 3 modes (`enabled: true`)
  for (const m of SEED_MODES) {
    const enabled = m.launchPhase === 3 ? true : m.enabled;
    const data = {
      nameEn: m.nameEn,
      nameMl: m.nameMl,
      themePrimaryHex: m.themePrimaryHex,
      iconKey: m.iconKey,
      defaultRadiusKm: m.defaultRadiusKm,
      sortOrder: m.sortOrder,
      isVirtual: m.isVirtual,
      enabled,
      launchPhase: m.launchPhase,
    };
    await db.mode.upsert({
      where: { key: m.key },
      create: { key: m.key, ...data },
      update: { enabled, launchPhase: m.launchPhase },
    });
  }

  // Ensure MVP localities & safe-meet spots exist without mutating existing active TVM rows
  const existingLocCount = await db.locality.count({ where: { district: 'Thiruvananthapuram' } });
  if (existingLocCount === 0) {
    for (const l of SEED_LOCALITIES) {
      await db.$executeRaw`
        INSERT INTO localities (id, slug, name_en, name_ml, aliases, district, state, pincode, lat, lng,
          default_radius_m, centroid, polygon, is_service_active, launch_phase, popularity_rank)
        VALUES (${l.id}::uuid, ${l.slug}, ${l.nameEn}, ${l.nameMl}, ${l.aliases as string[]}::text[], ${l.district},
          ${l.state}, ${l.pincode}, ${l.lat}, ${l.lng}, ${l.defaultRadiusM},
          ST_GeogFromText(${pointWkt(l.lat, l.lng)}), ST_GeogFromText(${polygonWkt(l.polygonGeoJson)}),
          ${l.isServiceActive}, ${l.launchPhase}, ${l.popularityRank})
        ON CONFLICT (slug) DO NOTHING`;
    }
    for (const s of SEED_SAFE_MEET_SPOTS) {
      await db.$executeRaw`
        INSERT INTO safe_meet_spots (id, locality_id, name_en, name_ml, spot_type, address, lat, lng, location, has_cctv, is_24_hours)
        VALUES (${s.id}::uuid, ${s.localityId}::uuid, ${s.nameEn}, ${s.nameMl}, ${s.spotType}, ${s.address},
          ${s.lat}, ${s.lng}, ST_GeogFromText(${pointWkt(s.lat, s.lng)}), ${s.hasCctv}, ${s.is24Hours})
        ON CONFLICT (id) DO NOTHING`;
    }
  }

  // Ensure MVP categories exist (additive only)
  for (const c of SEED_CATEGORIES) {
    await db.category.upsert({
      where: { key: c.key },
      create: {
        id: c.id,
        key: c.key,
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
      },
      update: {},
    });
  }

  // Upsert Phase 3 categories cleanly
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

  // Preserve all existing users; only seed base users if DB was completely empty
  let sellers = await db.user.findMany({
    where: { role: 'USER', status: 'ACTIVE', deletedAt: null },
    select: { id: true },
    orderBy: { createdAt: 'asc' },
  });

  if (sellers.length === 0) {
    for (const u of SEED_USERS) {
      if (u.role !== 'USER') continue;
      await db.user.upsert({
        where: { id: u.id },
        create: {
          id: u.id,
          phoneE164: u.phoneE164,
          email: u.email,
          displayName: u.displayName,
          bio: u.bio,
          role: u.role,
          language: u.language,
          preferredModeKey: u.preferredModeKey,
          isDealer: u.isDealer,
          quotaTier: u.quotaTier,
          phoneVerified: u.phoneVerified,
          emailVerified: u.emailVerified,
          govtIdVerified: u.govtIdVerified,
          ratingAvg: u.ratingAvg,
          ratingCount: u.ratingCount,
          soldCount: u.soldCount,
          trustScore: u.trustScore,
        },
        update: {},
      });
    }
    sellers = await db.user.findMany({
      where: { role: 'USER', status: 'ACTIVE', deletedAt: null },
      select: { id: true },
      orderBy: { createdAt: 'asc' },
    });
  }

  return sellers.map((s) => s.id);
}

async function seedKochiLocalitiesAndSafeMeetSpots(
  db: PrismaClient,
): Promise<ReadonlyMap<string, { id: string; slug: string; nameEn: string; lat: number; lng: number }>> {
  // Upsert all 12 Kochi / Ernakulam service localities with is_service_active = true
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

  // Activate & widen `mg-road-kochi` onshore metro boundary so every Kochi onshore coordinate resolves inside service boundary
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
      polygon = EXCLUDED.polygon,
      is_service_active = true,
      launch_phase = 3,
      updated_at = NOW()`;

  // Fetch canonical locality UUIDs by slug for FK binding
  const allLocalities = await db.$queryRaw<
    Array<{ id: string; slug: string; name_en: string; lat: number; lng: number }>
  >`
    SELECT id::text AS id, slug, name_en, lat, lng
    FROM public.localities`;

  const locMap = new Map(
    allLocalities.map((r) => [
      r.slug,
      { id: r.id, slug: r.slug, nameEn: r.name_en, lat: r.lat, lng: r.lng },
    ]),
  );

  // Upsert all Phase 3 verified SafeMeetSpot rows across TVM & Kochi
  for (const spot of PHASE3_SAFE_MEET_SPOTS) {
    const loc = locMap.get(spot.localitySlug);
    const localityId = loc?.id ?? null;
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

  return locMap;
}

async function seedKochiListings(
  db: PrismaClient,
  sellerIds: readonly string[],
  locMap: ReadonlyMap<string, { id: string; slug: string; nameEn: string; lat: number; lng: number }>,
  secret: string,
): Promise<number> {
  const categories = await db.category.findMany({
    select: { id: true, key: true, modeKey: true, listingValidityDays: true },
  });
  const catMap = new Map(categories.map((c) => [c.key, c]));

  const existingCodesRows = await db.$queryRaw<Array<{ id: string; public_code: string }>>`
    SELECT id::text AS id, public_code FROM public.listings`;
  const existingCodeById = new Map(existingCodesRows.map((r) => [r.id, r.public_code]));
  const usedCodes = new Set(existingCodesRows.map((r) => r.public_code));

  const kochiLocalities = KOCHI_SEED_LOCALITIES.map((k) => {
    const dbLoc = locMap.get(k.slug);
    if (!dbLoc) {
      throw new Error(`Missing Kochi locality '${k.slug}' after upsert`);
    }
    return dbLoc;
  });

  const rng = createMulberry32(KOCHI_PRNG_SEED);
  const now = Date.now();
  const conditions: readonly ItemCondition[] = ['NEW', 'LIKE_NEW', 'GOOD', 'FAIR'];
  const verdicts = ['GOOD', 'FAIR', 'FAIR', 'HIGH', 'UNKNOWN'] as const;

  let globalIndex = 0;

  for (const quota of KOCHI_MODE_QUOTAS) {
    for (let i = 0; i < quota.count; i += 1) {
      globalIndex += 1;
      const seedKey = `kochi_listing:${String(globalIndex).padStart(4, '0')}`;
      const listingId = seedUuid(seedKey);

      let publicCode = existingCodeById.get(listingId);
      if (!publicCode) {
        let attempt = 0;
        do {
          publicCode = generateDeterministicPublicCode(seedKey, attempt);
          attempt += 1;
        } while (usedCodes.has(publicCode));
        usedCodes.add(publicCode);
      }

      const categoryKey = quota.categoryKeys[i % quota.categoryKeys.length]!;
      const cat = catMap.get(categoryKey);
      if (!cat) {
        throw new Error(`Missing category '${categoryKey}' in DB`);
      }

      const loc = kochiLocalities[(globalIndex + i) % kochiLocalities.length]!;
      const sellerId = sellerIds[(globalIndex + i) % sellerIds.length]!;
      const template = KOCHI_TEMPLATES[categoryKey];
      if (!template) {
        throw new Error(`Missing Kochi catalog template for '${categoryKey}'`);
      }

      // ~75% English, ~25% Malayalam parity
      const language: 'en' | 'ml' = globalIndex % 4 === 0 ? 'ml' : 'en';

      // Listing type & price rules (`chk_listings_giveaway_zero_price` + real_estate `condition: null`)
      const isFreeGiveaway =
        quota.modeKey === 'free' ||
        (quota.modeKey === 'pets' && categoryKey !== 'pets.food_accessories' && i % 3 === 0);
      const isRent =
        categoryKey === 'real_estate.pg_hostel' ||
        (categoryKey === 'real_estate.commercial_space' && i % 2 === 0) ||
        (categoryKey === 'real_estate.apartment' && i % 4 === 0);

      const listingType: ListingType = isFreeGiveaway
        ? 'GIVEAWAY'
        : isRent
          ? 'RENT'
          : 'SALE';

      let priceInr = 0;
      if (!isFreeGiveaway) {
        if (isRent && categoryKey === 'real_estate.apartment') {
          priceInr = 16_000 + (i % 8) * 2_500;
        } else {
          const span = Math.max(0, template.priceMax - template.priceMin);
          const steps = template.step > 0 ? Math.max(1, Math.floor(span / template.step)) : 1;
          priceInr =
            template.priceMin +
            (template.step > 0 ? Math.floor(rng() * (steps + 1)) * template.step : 0);
        }
      }

      const condition: ItemCondition | null =
        quota.modeKey === 'real_estate'
          ? null
          : conditions[(globalIndex + i) % conditions.length]!;

      // Small deterministic onshore offset around the Kochi locality centroid (~+-650m)
      // Keep Fort Kochi offsets eastward (>= 0) so pins stay strictly onshore east of Arabian Sea
      const rawLatJitter = (rng() - 0.5) * 0.011;
      const rawLngJitter =
        loc.slug === 'fort-kochi' || loc.slug === 'marine-drive'
          ? rng() * 0.006
          : (rng() - 0.5) * 0.011;
      const lat = Number((loc.lat + rawLatJitter).toFixed(6));
      const lng = Number((loc.lng + rawLngJitter).toFixed(6));

      const locationPrecision: LocationPrecision =
        quota.modeKey === 'real_estate' && i % 3 === 0 ? 'EXACT' : 'APPROXIMATE';
      const fuzzEpoch = 0;
      const pub =
        locationPrecision === 'EXACT'
          ? { publicLat: lat, publicLng: lng }
          : computeFuzzedLocation(lat, lng, listingId, secret, fuzzEpoch);

      const baseTitle =
        language === 'ml'
          ? template.titlesMl[i % template.titlesMl.length]!
          : template.titlesEn[i % template.titlesEn.length]!;
      const title =
        language === 'ml'
          ? `${baseTitle} — ${loc.nameEn}`
          : `${baseTitle} in ${loc.nameEn}`;
      const description =
        language === 'ml'
          ? `എറണാകുളം (${loc.nameEn}) പരിസരത്ത് നേരിട്ട് പരിശോധിച്ച് വാങ്ങാവുന്നതാണ്. SafeMeetSpot വഴി സുരക്ഷിതമായി കാണാം.`
          : `Well-maintained item available in ${loc.nameEn}, Kochi (Ernakulam). Verified SafeMeetSpot handover near Kochi Metro / Lulu / Infopark welcome.`;

      const attributes = buildListingAttributes(quota.modeKey, categoryKey, globalIndex, listingType);
      const attrsJson = JSON.stringify(attributes);
      const priceVerdict = isFreeGiveaway
        ? 'UNKNOWN'
        : verdicts[(globalIndex + i) % verdicts.length]!;

      const publishedDaysAgo = 1 + (globalIndex % 20);
      const publishedAt = new Date(now - publishedDaysAgo * DAY_MS);
      const expiresAt = new Date(publishedAt.getTime() + cat.listingValidityDays * DAY_MS);
      const viewsCount = 12 + ((globalIndex * 7) % 180);
      const savesCount = 1 + (globalIndex % 24);
      const negotiable = !isFreeGiveaway && globalIndex % 3 !== 0;
      const openToExchange = !isFreeGiveaway && globalIndex % 5 === 0;

      // Include valid CCW plot boundaries on EXACT Kochi land plots
      const boundaryWkt =
        categoryKey === 'real_estate.land' && locationPrecision === 'EXACT'
          ? polygonWkt(makeNeighborhoodBoxGeoJson(lat, lng, 0.00014, 0.00016))
          : null;

      await db.$executeRaw`
        INSERT INTO public.listings (
          id, public_code, seller_id, mode_key, category_id, category_key,
          locality_id, locality_name, district, listing_type, status,
          title, description, language, price_inr, negotiable, open_to_exchange,
          condition, attributes, location, public_location, location_precision,
          public_lat, public_lng, fuzz_epoch, boundary,
          price_verdict, risk_score, risk_level, views_count, saves_count,
          published_at, expires_at, sold_at, reserved_until
        ) VALUES (
          ${listingId}::uuid,
          ${publicCode},
          ${sellerId}::uuid,
          ${quota.modeKey},
          ${cat.id}::uuid,
          ${categoryKey},
          ${loc.id}::uuid,
          ${loc.nameEn},
          'Ernakulam',
          ${listingType}::"ListingType",
          'ACTIVE'::"ListingStatus",
          ${title},
          ${description},
          ${language}::"Language",
          ${priceInr},
          ${negotiable},
          ${openToExchange},
          ${condition}::"ItemCondition",
          ${attrsJson}::jsonb,
          ST_GeogFromText(${pointWkt(lat, lng)}),
          ST_GeogFromText(${pointWkt(pub.publicLat, pub.publicLng)}),
          ${locationPrecision}::"LocationPrecision",
          ${pub.publicLat},
          ${pub.publicLng},
          ${fuzzEpoch},
          CASE WHEN ${boundaryWkt}::text IS NULL THEN NULL ELSE ST_GeogFromText(${boundaryWkt}::text) END,
          ${priceVerdict}::"PriceVerdict",
          ${globalIndex % 15},
          'LOW'::"RiskLevel",
          ${viewsCount},
          ${savesCount},
          ${publishedAt},
          ${expiresAt},
          NULL,
          NULL
        )
        ON CONFLICT (id) DO UPDATE SET
          mode_key = EXCLUDED.mode_key,
          category_id = EXCLUDED.category_id,
          category_key = EXCLUDED.category_key,
          locality_id = EXCLUDED.locality_id,
          locality_name = EXCLUDED.locality_name,
          district = EXCLUDED.district,
          listing_type = EXCLUDED.listing_type,
          status = 'ACTIVE'::"ListingStatus",
          title = EXCLUDED.title,
          description = EXCLUDED.description,
          language = EXCLUDED.language,
          price_inr = EXCLUDED.price_inr,
          condition = EXCLUDED.condition,
          attributes = EXCLUDED.attributes,
          location = EXCLUDED.location,
          public_location = EXCLUDED.public_location,
          location_precision = EXCLUDED.location_precision,
          public_lat = EXCLUDED.public_lat,
          public_lng = EXCLUDED.public_lng,
          boundary = EXCLUDED.boundary,
          published_at = EXCLUDED.published_at,
          expires_at = EXCLUDED.expires_at,
          updated_at = NOW()`;

      // 3 READY images per listing with unique signed 64-bit pHashes (high-bit prefix 0x2B0C... avoids collisions with P0/P1 seeds)
      for (let mIdx = 0; mIdx < 3; mIdx += 1) {
        const mediaId = seedUuid(`kochi_media:${String(globalIndex).padStart(4, '0')}:${String(mIdx)}`);
        const uniqueUnsigned =
          0x2b0c_0000_0000_0000n |
          (BigInt(globalIndex) << 16n) |
          BigInt((mIdx + 1) * 257);
        const phash = BigInt.asIntN(64, uniqueUnsigned);
        const keyBase = `kochi/${quota.modeKey}/${listingId}/${String(mIdx)}`;

        await db.$executeRaw`
          INSERT INTO public.listing_media (
            id, listing_id, type, status, sort_order, object_key_raw,
            url_thumb, url_card, url_full, mime_type, size_bytes,
            width, height, phash, taken_in_app, blurhash
          ) VALUES (
            ${mediaId}::uuid,
            ${listingId}::uuid,
            'IMAGE'::"MediaType",
            'READY'::"MediaStatus",
            ${mIdx},
            ${`raw/${keyBase}.jpg`},
            ${`https://cdn.sellox.app/${keyBase}_320.webp`},
            ${`https://cdn.sellox.app/${keyBase}_720.webp`},
            ${`https://cdn.sellox.app/${keyBase}_1440.webp`},
            'image/webp',
            ${145_000 + mIdx * 22_000},
            1440,
            1080,
            ${phash}::bigint,
            ${mIdx === 0 && globalIndex % 2 === 0},
            ${BLURHASH}
          )
          ON CONFLICT (id) DO NOTHING`;
      }

      const vec = vectorLiteral(buildEmbedding(categoryKey, 10_000 + globalIndex));
      await db.$executeRaw`
        INSERT INTO public.listing_embeddings (listing_id, model_name, text_vec, text_hash)
        VALUES (
          ${listingId}::uuid,
          'text-embedding-004',
          ${vec}::vector,
          ${`kochi-seed-${String(globalIndex)}`}
        )
        ON CONFLICT (listing_id) DO UPDATE SET
          text_vec = EXCLUDED.text_vec,
          text_hash = EXCLUDED.text_hash,
          updated_at = NOW()`;
    }
  }

  return globalIndex;
}

export async function runSeedKochi(existingClient?: PrismaClient): Promise<void> {
  const secret =
    process.env.LOCATION_FUZZ_SECRET && process.env.LOCATION_FUZZ_SECRET.length >= 32
      ? process.env.LOCATION_FUZZ_SECRET
      : DEV_FALLBACK_FUZZ_SECRET;
  if (secret === DEV_FALLBACK_FUZZ_SECRET) {
    console.warn('[seed_kochi] LOCATION_FUZZ_SECRET missing/short; using dev-only fallback secret');
  }

  const db = existingClient ?? new PrismaClient();
  try {
    const sellerIds = await ensureBaseReferenceAndUsers(db);
    const locMap = await seedKochiLocalitiesAndSafeMeetSpots(db);
    const seededCount = await seedKochiListings(db, sellerIds, locMap, secret);

    const summary = await db.$queryRaw<
      Array<{
        kochi_active: bigint;
        tvm_active: bigint;
        ekm_localities: bigint;
        safe_spots: bigint;
        enabled_modes: bigint;
        categories: bigint;
      }>
    >`
      SELECT
        (SELECT COUNT(*) FROM public.listings WHERE district = 'Ernakulam' AND status = 'ACTIVE' AND deleted_at IS NULL) AS kochi_active,
        (SELECT COUNT(*) FROM public.listings WHERE district = 'Thiruvananthapuram' AND status = 'ACTIVE' AND deleted_at IS NULL) AS tvm_active,
        (SELECT COUNT(*) FROM public.localities WHERE district = 'Ernakulam' AND is_service_active = true) AS ekm_localities,
        (SELECT COUNT(*) FROM public.safe_meet_spots WHERE enabled = true) AS safe_spots,
        (SELECT COUNT(*) FROM public.modes WHERE enabled = true) AS enabled_modes,
        (SELECT COUNT(*) FROM public.categories WHERE enabled = true) AS categories`;

    const byMode = await db.$queryRaw<Array<{ mode_key: string; active: bigint }>>`
      SELECT mode_key, COUNT(*) AS active
      FROM public.listings
      WHERE district = 'Ernakulam' AND status = 'ACTIVE' AND deleted_at IS NULL
      GROUP BY mode_key
      ORDER BY mode_key`;

    const s = summary[0];
    console.log(
      `[seed_kochi] done: upserted=${String(seededCount)} kochi_active=${String(s?.kochi_active ?? 0n)} tvm_active=${String(s?.tvm_active ?? 0n)} ekm_active_localities=${String(s?.ekm_localities ?? 0n)} safe_meet_spots=${String(s?.safe_spots ?? 0n)} enabled_modes=${String(s?.enabled_modes ?? 0n)} categories=${String(s?.categories ?? 0n)}`,
    );
    console.log(
      '[seed_kochi] kochi_by_mode:',
      byMode.map((r) => `${r.mode_key}=${String(r.active)}`).join(' '),
    );
  } finally {
    if (!existingClient) {
      await db.$disconnect();
    }
  }
}

const isDirectExecution =
  typeof process.argv[1] === 'string' && process.argv[1].endsWith('seed_kochi.ts');

if (isDirectExecution) {
  runSeedKochi().catch((err: unknown) => {
    console.error('[seed_kochi] failed:', err);
    process.exit(1);
  });
}
