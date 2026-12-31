/**
 * Sell-Ox Safe Token-Free Staging Showcase Catalog Seeder (`docs/ops/VPS.md`).
 *
 * SECURITY INVARIANTS (strictly enforced for public staging VPS):
 * - ZERO `ApiToken` (PAT / OAuth access) rows created
 * - ZERO `PublicApiKey` rows created
 * - ZERO `McpClient` / `OAuthAuthorizationCode` / `OAuthRefreshToken` / `OAuthConsent` rows created
 * - ZERO `OtpChallenge` rows created
 * - ZERO `RefreshToken` or `AuthIdentity` rows created
 *
 * DATA SEEDED (100% deterministic & idempotent):
 * 1. Ensures all canonical Modes (11), Categories (53), active Service Localities (41),
 *    and curated SafeMeetSpots (33) exist via `runSeedReferenceAll`.
 * 2. Upserts 4 non-login showcase seller `User` rows (`90000000-0000-4000-8000-000000000001..4`)
 *    with unroutable placeholder `phoneE164` (`+910000000001..4`) and `@invalid.sellox.local`
 *    emails that SMS/OTP gateways never route to, plus display `Verification` badges.
 * 3. Upserts 60 rich bilingual (`en` + `ml`) `ACTIVE` showcase listings spanning:
 *    - All 10 concrete modes (`real_estate`, `motors`, `gadgets`, `appliances`, `furniture`,
 *      `fashion`, `hobbies`, `pets` >= 8 weeks legal domestic, `commercial`, `free` at `0 INR` `GIVEAWAY`)
 *    - All 6 cities (`Thiruvananthapuram`, `Ernakulam`/Kochi, `Kozhikode`, `Thrissur`,
 *      `Coimbatore`, `Bengaluru`)
 *    - 12 counter-clockwise (`CCW`) `real_estate` plot/property GeoJSON polygons
 *      (6 in Kazhakkoottam/Sreekaryam TVM, 6 in Kakkanad/Edappally Kochi; 8 `EXACT` so plot
 *      boundaries render live on Web `/explore` & Mobile Explore Map, and 4 `APPROXIMATE`
 *      fuzzed inside the 250–600m annulus via `computeFuzzedLocation`)
 *    - `>= 5` comparable peers in `real_estate.land` (10), `motors.car` (6), and `gadgets.mobile` (6)
 *      with `price_valuations` and `listing_price_history` rows so Fair-Price IQR works out-of-the-box
 *    - `READY` `listing_media` rows using crisp `https://placehold.co/.../png?text=...` URLs
 *      + unique signed 64-bit `phash` + `blurhash`, and 768-dim unit-norm `listing_embeddings`.
 */
import {
  PrismaClient,
  type ItemCondition,
  type Language,
  type ListingType,
  type LocationPrecision,
  type PriceVerdict,
} from '@prisma/client';
import { computeFuzzedLocation } from '../src/utils/fuzz.js';
import { generateDeterministicPublicCode } from '../src/utils/publicCode.js';
import { buildEmbedding } from './seed_data/listings.js';
import { buildCcwPolygonGeoJson, seedUuid } from './seed_data/localities.js';
import {
  type ShowcasePhoto,
  loadShowcasePhotos,
  showcasePhotoKey,
} from './seed_data/showcase_photos.js';
import { runSeedReferenceAll } from './seed_reference_all.js';

const DEV_FALLBACK_FUZZ_SECRET = 'sellox-dev-only-location-fuzz-secret-0123456789';
const DAY_MS = 86_400_000;
const BLURHASH = 'LEHV6nWB2yk8pyo0adR*.7kCMdnj';

function pointWkt(lat: number, lng: number): string {
  return `SRID=4326;POINT(${String(lng)} ${String(lat)})`;
}

function polygonWkt(geoJson: string): string {
  const parsed = JSON.parse(geoJson) as { type: string; coordinates: number[][][] };
  if (parsed.type !== 'Polygon') {
    throw new Error(`Expected Polygon GeoJSON, got ${parsed.type}`);
  }
  const rings = parsed.coordinates.map(
    (ring) => `(${ring.map(([x, y]) => `${String(x)} ${String(y)}`).join(',')})`,
  );
  return `SRID=4326;POLYGON(${rings.join(',')})`;
}

function vectorLiteral(values: readonly number[]): string {
  return `[${values.join(',')}]`;
}

/**
 * Builds a realistic 4- or 5-vertex counter-clockwise (`CCW`) parcel polygon around `(lat, lng)`.
 * `halfLatDeg` ~ `0.00013..0.00022` yields realistic 5–14 cent Kerala residential plots.
 */
function buildPlotPolygonGeoJson(
  centerLat: number,
  centerLng: number,
  halfLatDeg: number,
  halfLngDeg: number,
  chamferCorner = false,
): string {
  const minLng = centerLng - halfLngDeg;
  const maxLng = centerLng + halfLngDeg;
  const minLat = centerLat - halfLatDeg;
  const maxLat = centerLat + halfLatDeg;

  if (chamferCorner) {
    const cutLng = maxLng - halfLngDeg * 0.28;
    const cutLat = maxLat - halfLatDeg * 0.28;
    return buildCcwPolygonGeoJson([
      [minLng, minLat],
      [maxLng, minLat],
      [maxLng, cutLat],
      [cutLng, maxLat],
      [minLng, maxLat],
    ]);
  }

  return buildCcwPolygonGeoJson([
    [minLng, minLat],
    [maxLng, minLat],
    [maxLng, maxLat],
    [minLng, maxLat],
  ]);
}

// ============================================================================
// 1. FOUR NON-LOGIN SHOWCASE SELLER PROFILES (ZERO TOKENS / ZERO CREDENTIALS)
// ============================================================================

export interface ShowcaseSellerDef {
  readonly id: string;
  readonly phoneE164: string;
  readonly email: string;
  readonly displayName: string;
  readonly bio: string;
  readonly homeLocalitySlug: string;
  readonly language: Language;
  readonly govtIdVerified: boolean;
  readonly ratingAvg: number;
  readonly ratingCount: number;
  readonly soldCount: number;
  readonly trustScore: number;
}

export const SHOWCASE_SELLERS: readonly ShowcaseSellerDef[] = Object.freeze([
  {
    id: '90000000-0000-4000-8000-000000000001',
    phoneE164: '+910000000001',
    email: 'showcase-seller-1@invalid.sellox.local',
    displayName: 'Aravind Nair',
    bio: 'Technopark Kazhakkoottam homeowner & gadget enthusiast. Prefers SafeMeetSpot handovers.',
    homeLocalitySlug: 'kazhakkoottam',
    language: 'en',
    govtIdVerified: true,
    ratingAvg: 4.9,
    ratingCount: 28,
    soldCount: 19,
    trustScore: 93,
  },
  {
    id: '90000000-0000-4000-8000-000000000002',
    phoneE164: '+910000000002',
    email: 'showcase-seller-2@invalid.sellox.local',
    displayName: 'Meera Varma',
    bio: 'Kakkanad Infopark & Edappally verified resident. Direct owner listings, no brokerage.',
    homeLocalitySlug: 'kakkanad-infopark',
    language: 'ml',
    govtIdVerified: true,
    ratingAvg: 4.8,
    ratingCount: 22,
    soldCount: 15,
    trustScore: 90,
  },
  {
    id: '90000000-0000-4000-8000-000000000003',
    phoneE164: '+910000000003',
    email: 'showcase-seller-3@invalid.sellox.local',
    displayName: 'Faisal Rahman',
    bio: 'Kozhikode & Thrissur family seller — clean maintenance records and transparent pricing.',
    homeLocalitySlug: 'cyberpark-kozhikode',
    language: 'en',
    govtIdVerified: false,
    ratingAvg: 4.7,
    ratingCount: 16,
    soldCount: 11,
    trustScore: 85,
  },
  {
    id: '90000000-0000-4000-8000-000000000004',
    phoneE164: '+910000000004',
    email: 'showcase-seller-4@invalid.sellox.local',
    displayName: 'Divya Menon',
    bio: 'Coimbatore & Bengaluru tech-corridor relocator sharing well-kept home & mobility items.',
    homeLocalitySlug: 'indiranagar-bengaluru',
    language: 'en',
    govtIdVerified: false,
    ratingAvg: 4.8,
    ratingCount: 14,
    soldCount: 9,
    trustScore: 87,
  },
]);

// ============================================================================
// 2. SIXTY CURATED BILINGUAL (`en` + `ml`) SHOWCASE LISTINGS ACROSS 10 MODES & 6 CITIES
// ============================================================================

interface ShowcaseListingSpec {
  readonly key: string;
  readonly sellerIndex: 0 | 1 | 2 | 3;
  readonly modeKey:
    | 'real_estate'
    | 'motors'
    | 'gadgets'
    | 'appliances'
    | 'furniture'
    | 'fashion'
    | 'hobbies'
    | 'pets'
    | 'commercial'
    | 'free';
  readonly categoryKey: string;
  readonly localitySlug: string;
  readonly listingType: ListingType;
  readonly language: Language;
  readonly title: string;
  readonly description: string;
  readonly priceInr: number;
  readonly previousPriceInr?: number;
  readonly condition: ItemCondition | null;
  readonly locationPrecision: LocationPrecision;
  readonly latOffset: number;
  readonly lngOffset: number;
  readonly polygonHalfDeg?: readonly [number, number];
  readonly chamferPolygon?: boolean;
  readonly mediaLabels: readonly [string, string, string?];
  readonly attributes: Readonly<Record<string, string | number | boolean>>;
}

const MODE_PALETTE: Readonly<Record<ShowcaseListingSpec['modeKey'], readonly [string, string]>> = {
  real_estate: ['0F766E', 'FFFFFF'],
  motors: ['1D4ED8', 'FFFFFF'],
  gadgets: ['4338CA', 'FFFFFF'],
  appliances: ['0369A1', 'FFFFFF'],
  furniture: ['92400E', 'FFFFFF'],
  fashion: ['9D174D', 'FFFFFF'],
  hobbies: ['6D28D9', 'FFFFFF'],
  pets: ['15803D', 'FFFFFF'],
  commercial: ['334155', 'FFFFFF'],
  free: ['047857', 'FFFFFF'],
};

export const SHOWCASE_LISTINGS: readonly ShowcaseListingSpec[] = [
  // --------------------------------------------------------------------------
  // A. REAL ESTATE (14 listings):
  //    - 6 CCW polygons in TVM (Kazhakkoottam / Sreekaryam): 4 EXACT + 2 APPROXIMATE
  //    - 6 CCW polygons in Kochi (Kakkanad / Edappally): 4 EXACT + 2 APPROXIMATE
  //    - 10 `real_estate.land` peers (5 TVM + 5 Kochi) for Fair-Price IQR (`>= 5` peers)
  //    - +2 apartments in Kozhikode & Bengaluru
  // --------------------------------------------------------------------------
  {
    key: 're-tvm-poly-01',
    sellerIndex: 0,
    modeKey: 'real_estate',
    categoryKey: 'real_estate.land',
    localitySlug: 'kazhakkoottam',
    listingType: 'SALE',
    language: 'en',
    title: '6.5 Cent Rectangular Residential Plot near Technopark Phase 1, Kazhakkoottam',
    description:
      'Dry level purayidam residential plot 900m from Technopark main gate with 5.5m tarred corporation road frontage, KWA water line, and clear boundary stones.',
    priceInr: 5_200_000,
    previousPriceInr: 5_450_000,
    condition: null,
    locationPrecision: 'EXACT',
    latOffset: 0.0024,
    lngOffset: 0.0031,
    polygonHalfDeg: [0.00014, 0.00016],
    chamferPolygon: false,
    mediaLabels: [
      '6.5 Cent Plot Kazhakkoottam',
      'Tarred 5.5m Road Access',
      'Survey Sketch Boundary',
    ],
    attributes: {
      area_value: 6.5,
      area_unit: 'cents',
      area_sqft_normalized: 2831,
      facing: 'E',
      road_access: true,
      road_width_ft: 18,
      water_source: 'municipal',
      electricity: true,
      ownership: 'freehold',
    },
  },
  {
    key: 're-tvm-poly-02',
    sellerIndex: 0,
    modeKey: 'real_estate',
    categoryKey: 'real_estate.land',
    localitySlug: 'kazhakkoottam',
    listingType: 'SALE',
    language: 'ml',
    title: 'കഴക്കൂട്ടം ബൈപ്പാസിന് സമീപം 8 സെന്റ് നിരപ്പായ ഹൗസ് പ്ലോട്ട് വിൽപ്പനയ്ക്ക്',
    description:
      'കഴക്കൂട്ടം NH-66 ബൈപ്പാസിൽ നിന്നും 600 മീറ്റർ മാത്രം അകലെ ലോറി കയറുന്ന ടാർ റോഡ് സൗകര്യവും കിണർ വെള്ളവുമുള്ള 8 സെന്റ് പുരയിടം.',
    priceInr: 6_400_000,
    previousPriceInr: 6_600_000,
    condition: null,
    locationPrecision: 'EXACT',
    latOffset: -0.0031,
    lngOffset: 0.0042,
    polygonHalfDeg: [0.00016, 0.00017],
    chamferPolygon: true,
    mediaLabels: ['8 Cent Plot Kazhakkoottam', 'Open Well & Compound Wall'],
    attributes: {
      area_value: 8,
      area_unit: 'cents',
      area_sqft_normalized: 3485,
      facing: 'N',
      road_access: true,
      road_width_ft: 20,
      water_source: 'well',
      electricity: true,
      ownership: 'freehold',
    },
  },
  {
    key: 're-tvm-poly-03',
    sellerIndex: 0,
    modeKey: 'real_estate',
    categoryKey: 'real_estate.land',
    localitySlug: 'sreekaryam',
    listingType: 'SALE',
    language: 'en',
    title: '5 Cent Corner Villa Plot near CET Engineering College, Sreekaryam',
    description:
      'Elevated residential corner plot in a quiet professors colony near CET Sreekaryam. Dual road frontage, zero waterlogging, immediate building permit readiness.',
    priceInr: 4_350_000,
    previousPriceInr: 4_500_000,
    condition: null,
    locationPrecision: 'EXACT',
    latOffset: 0.0019,
    lngOffset: -0.0022,
    polygonHalfDeg: [0.00013, 0.00014],
    chamferPolygon: true,
    mediaLabels: [
      '5 Cent Corner Plot Sreekaryam',
      'Dual Tar Road Frontage',
      'East Facing Entrance',
    ],
    attributes: {
      area_value: 5,
      area_unit: 'cents',
      area_sqft_normalized: 2178,
      facing: 'NE',
      road_access: true,
      road_width_ft: 22,
      water_source: 'municipal',
      electricity: true,
      ownership: 'freehold',
    },
  },
  {
    key: 're-tvm-poly-04',
    sellerIndex: 0,
    modeKey: 'real_estate',
    categoryKey: 'real_estate.house',
    localitySlug: 'sreekaryam',
    listingType: 'SALE',
    language: 'en',
    title: '3BHK Contemporary Independent House on 5.5 Cents in Sreekaryam',
    description:
      'Architect-designed 1950 sqft 3BHK independent residence with Nilambur teak joinery, 2 covered car porches, solar 3kW net-metering, and landscaped courtyard.',
    priceInr: 9_600_000,
    previousPriceInr: 9_950_000,
    condition: null,
    locationPrecision: 'EXACT',
    latOffset: -0.0025,
    lngOffset: 0.0027,
    polygonHalfDeg: [0.00014, 0.00015],
    chamferPolygon: false,
    mediaLabels: ['3BHK House Sreekaryam', 'Teak Living & Courtyard', '2-Car Covered Porch'],
    attributes: {
      area_value: 5.5,
      area_unit: 'cents',
      area_sqft_normalized: 2396,
      bedrooms: 3,
      bathrooms: 3,
      built_up_sqft: 1950,
      furnishing: 'semi',
      parking_slots: 2,
      facing: 'E',
      road_access: true,
      road_width_ft: 18,
      water_source: 'well',
      electricity: true,
      ownership: 'freehold',
    },
  },
  {
    key: 're-tvm-poly-05',
    sellerIndex: 1,
    modeKey: 'real_estate',
    categoryKey: 'real_estate.land',
    localitySlug: 'kazhakkoottam',
    listingType: 'SALE',
    language: 'en',
    title: '7 Cent Gated Community Plot off Greenfield Stadium Road, Kazhakkoottam',
    description:
      'Clear-title 7 cent residential plot inside an 18-villa gated layout with underground cabling, internal interlock road, and perennial open well potential.',
    priceInr: 5_650_000,
    condition: null,
    locationPrecision: 'APPROXIMATE',
    latOffset: 0.0042,
    lngOffset: 0.0018,
    polygonHalfDeg: [0.00015, 0.00015],
    chamferPolygon: false,
    mediaLabels: ['7 Cent Gated Plot KZK', 'Internal 6m Interlock Road'],
    attributes: {
      area_value: 7,
      area_unit: 'cents',
      area_sqft_normalized: 3049,
      facing: 'W',
      road_access: true,
      road_width_ft: 20,
      water_source: 'well',
      electricity: true,
      ownership: 'freehold',
    },
  },
  {
    key: 're-tvm-poly-06',
    sellerIndex: 0,
    modeKey: 'real_estate',
    categoryKey: 'real_estate.land',
    localitySlug: 'sreekaryam',
    listingType: 'SALE',
    language: 'ml',
    title: 'ശ്രീകാര്യം ചാവടിമുക്കിൽ 6 സെന്റ് റെസിഡൻഷ്യൽ പ്ലോട്ട് വിൽപ്പനയ്ക്ക്',
    description:
      'ശ്രീകാര്യം - കഴക്കൂട്ടം പ്രധാന റോഡിനടുത്ത് ശാന്തമായ റെസിഡൻഷ്യൽ ഏരിയയിൽ വീട് വെക്കാൻ അനുയോജ്യമായ 6 സെന്റ് സ്ഥലം.',
    priceInr: 4_850_000,
    condition: null,
    locationPrecision: 'APPROXIMATE',
    latOffset: 0.0033,
    lngOffset: 0.0015,
    polygonHalfDeg: [0.00014, 0.00014],
    chamferPolygon: false,
    mediaLabels: ['6 Cent Plot Sreekaryam', 'Quiet Residential Lane'],
    attributes: {
      area_value: 6,
      area_unit: 'cents',
      area_sqft_normalized: 2613,
      facing: 'E',
      road_access: true,
      road_width_ft: 16,
      water_source: 'municipal',
      electricity: true,
      ownership: 'freehold',
    },
  },
  // --- 6 Kochi CCW Polygon Properties (Kakkanad Infopark & Edappally: 4 EXACT + 2 APPROXIMATE) ---
  {
    key: 're-ekm-poly-01',
    sellerIndex: 1,
    modeKey: 'real_estate',
    categoryKey: 'real_estate.land',
    localitySlug: 'kakkanad-infopark',
    listingType: 'SALE',
    language: 'en',
    title: '6 Cent Residential Villa Plot near Infopark Phase 2 & SmartCity, Kakkanad',
    description:
      'High-ground flood-free 6 cent purayidam plot 1.4 km from Infopark Expressway gate. 6m wide tar road, KWA connection, and clear single-deed title.',
    priceInr: 5_850_000,
    previousPriceInr: 6_100_000,
    condition: null,
    locationPrecision: 'EXACT',
    latOffset: 0.0028,
    lngOffset: 0.0024,
    polygonHalfDeg: [0.00014, 0.00015],
    chamferPolygon: false,
    mediaLabels: ['6 Cent Plot Kakkanad', 'Infopark Corridor Access', 'Boundary Stones Marked'],
    attributes: {
      area_value: 6,
      area_unit: 'cents',
      area_sqft_normalized: 2613,
      facing: 'E',
      road_access: true,
      road_width_ft: 20,
      water_source: 'municipal',
      electricity: true,
      ownership: 'freehold',
    },
  },
  {
    key: 're-ekm-poly-02',
    sellerIndex: 1,
    modeKey: 'real_estate',
    categoryKey: 'real_estate.land',
    localitySlug: 'kakkanad-infopark',
    listingType: 'SALE',
    language: 'ml',
    title: 'കാക്കനാട് ഇൻഫോപാർക്കിനടുത്ത് 7.5 സെന്റ് ഹൗസ് പ്ലോട്ട് വിൽപ്പനയ്ക്ക്',
    description:
      'വെള്ളക്കെട്ടില്ലാത്ത ഉയർന്ന പ്രദേശത്ത് 20 അടി വീതിയുള്ള റോഡ് സൗകര്യത്തോടെ 7.5 സെന്റ് റെസിഡൻഷ്യൽ പ്ലോട്ട്. ഉടൻ രജിസ്ട്രേഷൻ സാധ്യമാണ്.',
    priceInr: 7_100_000,
    previousPriceInr: 7_350_000,
    condition: null,
    locationPrecision: 'EXACT',
    latOffset: -0.0026,
    lngOffset: 0.0033,
    polygonHalfDeg: [0.00015, 0.00016],
    chamferPolygon: true,
    mediaLabels: ['7.5 Cent Plot Kakkanad', '20ft Road Frontage'],
    attributes: {
      area_value: 7.5,
      area_unit: 'cents',
      area_sqft_normalized: 3267,
      facing: 'N',
      road_access: true,
      road_width_ft: 20,
      water_source: 'well',
      electricity: true,
      ownership: 'freehold',
    },
  },
  {
    key: 're-ekm-poly-03',
    sellerIndex: 1,
    modeKey: 'real_estate',
    categoryKey: 'real_estate.land',
    localitySlug: 'edappally',
    listingType: 'SALE',
    language: 'en',
    title: '5 Cent Prime Metro-Corridor Plot near Changampuzha Park, Edappally',
    description:
      'Rare 5 cent residential parcel within walking distance of Kochi Metro station & Lulu Mall Edappally. Ideal for duplex home or rental units.',
    priceInr: 6_750_000,
    previousPriceInr: 6_950_000,
    condition: null,
    locationPrecision: 'EXACT',
    latOffset: -0.0021,
    lngOffset: 0.0025,
    polygonHalfDeg: [0.00013, 0.00014],
    chamferPolygon: false,
    mediaLabels: ['5 Cent Plot Edappally', 'Walkable to Kochi Metro', 'Clear Survey Boundary'],
    attributes: {
      area_value: 5,
      area_unit: 'cents',
      area_sqft_normalized: 2178,
      facing: 'NE',
      road_access: true,
      road_width_ft: 18,
      water_source: 'municipal',
      electricity: true,
      ownership: 'freehold',
    },
  },
  {
    key: 're-ekm-poly-04',
    sellerIndex: 1,
    modeKey: 'real_estate',
    categoryKey: 'real_estate.villa',
    localitySlug: 'kakkanad-infopark',
    listingType: 'SALE',
    language: 'en',
    title: '4BHK Gated Community Courtyard Villa on 6.2 Cents in Kakkanad',
    description:
      '2450 sqft 4BHK corner duplex villa with Italian marble flooring, island modular kitchen, EV charger point, and 24x7 gated security near Rajagiri Valley.',
    priceInr: 14_800_000,
    previousPriceInr: 15_200_000,
    condition: null,
    locationPrecision: 'EXACT',
    latOffset: 0.0014,
    lngOffset: -0.0029,
    polygonHalfDeg: [0.00014, 0.00015],
    chamferPolygon: true,
    mediaLabels: ['4BHK Villa Kakkanad', 'Modular Kitchen & Dining', 'Clubhouse & EV Porch'],
    attributes: {
      area_value: 6.2,
      area_unit: 'cents',
      area_sqft_normalized: 2700,
      bedrooms: 4,
      bathrooms: 4,
      built_up_sqft: 2450,
      furnishing: 'semi',
      parking_slots: 2,
      facing: 'E',
      road_access: true,
      road_width_ft: 24,
      water_source: 'municipal',
      electricity: true,
      ownership: 'freehold',
    },
  },
  {
    key: 're-ekm-poly-05',
    sellerIndex: 1,
    modeKey: 'real_estate',
    categoryKey: 'real_estate.land',
    localitySlug: 'edappally',
    listingType: 'SALE',
    language: 'en',
    title: '6.8 Cent Quiet Residential Cul-de-Sac Plot in Edappally North',
    description:
      'Square-proportioned 6.8 cent residential plot in an established family neighborhood 1.2 km from Edappally Toll & Lulu Mall.',
    priceInr: 6_350_000,
    condition: null,
    locationPrecision: 'APPROXIMATE',
    latOffset: 0.0031,
    lngOffset: -0.0019,
    polygonHalfDeg: [0.00015, 0.00015],
    chamferPolygon: false,
    mediaLabels: ['6.8 Cent Plot Edappally', 'Level Compound Ground'],
    attributes: {
      area_value: 6.8,
      area_unit: 'cents',
      area_sqft_normalized: 2962,
      facing: 'E',
      road_access: true,
      road_width_ft: 18,
      water_source: 'municipal',
      electricity: true,
      ownership: 'freehold',
    },
  },
  {
    key: 're-ekm-poly-06',
    sellerIndex: 1,
    modeKey: 'real_estate',
    categoryKey: 'real_estate.land',
    localitySlug: 'kakkanad-infopark',
    listingType: 'SALE',
    language: 'ml',
    title: 'കാക്കനാട് സീപോർട്ട്-എയർപോർട്ട് റോഡിനടുത്ത് 5.5 സെന്റ് പ്ലോട്ട്',
    description: 'കാക്കനാട് കളക്ടറേറ്റിനും ഇൻഫോപാർക്കിനും മധ്യേ ടാർ റോഡ് ആക്സസ്സുള്ള 5.5 സെന്റ് പുരയിടം വിൽപ്പനയ്ക്ക്.',
    priceInr: 5_400_000,
    condition: null,
    locationPrecision: 'APPROXIMATE',
    latOffset: -0.0035,
    lngOffset: -0.0024,
    polygonHalfDeg: [0.00013, 0.00015],
    chamferPolygon: false,
    mediaLabels: ['5.5 Cent Plot Kakkanad', 'Tar Road Access'],
    attributes: {
      area_value: 5.5,
      area_unit: 'cents',
      area_sqft_normalized: 2396,
      facing: 'W',
      road_access: true,
      road_width_ft: 18,
      water_source: 'municipal',
      electricity: true,
      ownership: 'freehold',
    },
  },
  {
    key: 're-kkd-apt-01',
    sellerIndex: 2,
    modeKey: 'real_estate',
    categoryKey: 'real_estate.apartment',
    localitySlug: 'cyberpark-kozhikode',
    listingType: 'RENT',
    language: 'ml',
    title: 'കോഴിക്കോട് സൈബർപാർക്കിന് സമീപം 2BHK സെമി-ഫർണിഷ്ഡ് ഫ്ലാറ്റ് വാടകയ്ക്ക്',
    description:
      'ഹൈലൈറ്റ് മാളിനും യു.എൽ സൈബർപാർക്കിനും അടുത്തുള്ള ഗേറ്റഡ് അപ്പാർട്ട്മെന്റിൽ കവേർഡ് പാർക്കിംഗോടെ 2BHK ഫ്ലാറ്റ് കുടുംബത്തിന് വാടകയ്ക്ക്.',
    priceInr: 21_000,
    previousPriceInr: 23_000,
    condition: null,
    locationPrecision: 'APPROXIMATE',
    latOffset: 0.0022,
    lngOffset: -0.0018,
    mediaLabels: ['2BHK Flat Cyberpark KKD', 'Modular Kitchen & Balcony'],
    attributes: {
      area_value: 1180,
      area_unit: 'sqft',
      area_sqft_normalized: 1180,
      bedrooms: 2,
      bathrooms: 2,
      built_up_sqft: 1180,
      furnishing: 'semi',
      parking_slots: 1,
      deposit_inr: 60_000,
      tenant_preference: 'family',
      facing: 'E',
      road_access: true,
      electricity: true,
    },
  },
  {
    key: 're-blr-apt-02',
    sellerIndex: 3,
    modeKey: 'real_estate',
    categoryKey: 'real_estate.apartment',
    localitySlug: 'indiranagar-bengaluru',
    listingType: 'RENT',
    language: 'en',
    title: '2BHK Sunlit Furnished Apartment off 100 Feet Road, Indiranagar Bengaluru',
    description:
      'Boutique 1260 sqft furnished 2BHK flat 500m from Indiranagar Namma Metro station with power backup, ergonomic study nook, and Basement car slot.',
    priceInr: 46_000,
    previousPriceInr: 48_500,
    condition: null,
    locationPrecision: 'APPROXIMATE',
    latOffset: 0.0018,
    lngOffset: -0.0021,
    mediaLabels: ['2BHK Flat Indiranagar BLR', 'Balcony & WFH Study'],
    attributes: {
      area_value: 1260,
      area_unit: 'sqft',
      area_sqft_normalized: 1260,
      bedrooms: 2,
      bathrooms: 2,
      built_up_sqft: 1260,
      furnishing: 'full',
      parking_slots: 1,
      deposit_inr: 150_000,
      tenant_preference: 'any',
      facing: 'N',
      road_access: true,
      electricity: true,
    },
  },

  // --------------------------------------------------------------------------
  // B. MOTORS (8 listings: 6 `motors.car` peers + 1 `motors.bike` + 1 `motors.scooter`)
  // --------------------------------------------------------------------------
  {
    key: 'mot-car-01',
    sellerIndex: 0,
    modeKey: 'motors',
    categoryKey: 'motors.car',
    localitySlug: 'kazhakkoottam',
    listingType: 'SALE',
    language: 'en',
    title: '2022 Maruti Suzuki Brezza ZXi+ Smart Hybrid Automatic — Single Owner',
    description:
      'KL-01 registered single-owner Maruti Brezza ZXi+ AT with 360 camera, sunroof, Nexa service history, zero insurance claims, and 24,500 km.',
    priceInr: 1_120_000,
    previousPriceInr: 1_165_000,
    condition: 'LIKE_NEW',
    locationPrecision: 'APPROXIMATE',
    latOffset: -0.0018,
    lngOffset: 0.0022,
    mediaLabels: ['2022 Brezza ZXi+ AT', '360 Cam & Sunroof Cabin', 'Nexa Service History'],
    attributes: {
      brand: 'Maruti Suzuki',
      model: 'Brezza',
      year: 2022,
      km_driven: 24_500,
      fuel: 'petrol',
      transmission: 'automatic',
      owners: 1,
      registration_state: 'KL',
      body_type: 'suv',
    },
  },
  {
    key: 'mot-car-02',
    sellerIndex: 0,
    modeKey: 'motors',
    categoryKey: 'motors.car',
    localitySlug: 'pattom',
    listingType: 'SALE',
    language: 'ml',
    title: '2021 ഹ്യുണ്ടായ് ക്രേറ്റ SX പെട്രോൾ ഓട്ടോമാറ്റിക് — സിംഗിൾ ഓണർ പട്ടം',
    description:
      'തിരുവനന്തപുരം രജിസ്ട്രേഷൻ സിംഗിൾ ഓണർ Hyundai Creta SX IVT. കമ്പനി സർവീസ് ഹിസ്റ്ററിയും പനോരമിക് സൺറൂഫും പുതിയ ടയറുകളുമുണ്ട്.',
    priceInr: 1_240_000,
    previousPriceInr: 1_290_000,
    condition: 'GOOD',
    locationPrecision: 'APPROXIMATE',
    latOffset: 0.0015,
    lngOffset: -0.0019,
    mediaLabels: ['2021 Hyundai Creta SX IVT', 'Panoramic Sunroof Interior'],
    attributes: {
      brand: 'Hyundai',
      model: 'Creta',
      year: 2021,
      km_driven: 31_200,
      fuel: 'petrol',
      transmission: 'automatic',
      owners: 1,
      registration_state: 'KL',
      body_type: 'suv',
    },
  },
  {
    key: 'mot-car-03',
    sellerIndex: 0,
    modeKey: 'motors',
    categoryKey: 'motors.car',
    localitySlug: 'sreekaryam',
    listingType: 'SALE',
    language: 'en',
    title: '2021 Honda City ZX CVT Petrol in Sreekaryam — Showroom Maintained',
    description:
      'Doctor-owned KL-01 Honda City 5th Gen ZX CVT in Lunar Silver. Leather upholstery, lane-watch camera, comprehensive insurance valid till Nov.',
    priceInr: 1_060_000,
    previousPriceInr: 1_100_000,
    condition: 'LIKE_NEW',
    locationPrecision: 'APPROXIMATE',
    latOffset: 0.0021,
    lngOffset: 0.0018,
    mediaLabels: ['2021 Honda City ZX CVT', 'Leather Cabin & Sunroof'],
    attributes: {
      brand: 'Honda',
      model: 'City',
      year: 2021,
      km_driven: 27_800,
      fuel: 'petrol',
      transmission: 'automatic',
      owners: 1,
      registration_state: 'KL',
      body_type: 'sedan',
    },
  },
  {
    key: 'mot-car-04',
    sellerIndex: 1,
    modeKey: 'motors',
    categoryKey: 'motors.car',
    localitySlug: 'edappally',
    listingType: 'SALE',
    language: 'en',
    title: '2022 Tata Nexon XZ+ Dark Edition Petrol Manual in Edappally Kochi',
    description:
      'KL-07 single-owner Tata Nexon XZ+ with ventilated seats, Harman 8-speaker audio, full dealership records, and 29,000 genuine km.',
    priceInr: 945_000,
    previousPriceInr: 980_000,
    condition: 'GOOD',
    locationPrecision: 'APPROXIMATE',
    latOffset: 0.0022,
    lngOffset: 0.0016,
    mediaLabels: ['2022 Tata Nexon XZ+ Dark', 'Harman Console & Cabin'],
    attributes: {
      brand: 'Tata',
      model: 'Nexon',
      year: 2022,
      km_driven: 29_000,
      fuel: 'petrol',
      transmission: 'manual',
      owners: 1,
      registration_state: 'KL',
      body_type: 'suv',
    },
  },
  {
    key: 'mot-car-05',
    sellerIndex: 2,
    modeKey: 'motors',
    categoryKey: 'motors.car',
    localitySlug: 'swaraj-round',
    listingType: 'SALE',
    language: 'ml',
    title: '2020 മാരുതി സ്വിഫ്റ്റ് ZXi AMT ഓട്ടോമാറ്റിക് — തൃശ്ശൂർ സിംഗിൾ ഓണർ',
    description:
      'തൃശ്ശൂർ KL-08 രജിസ്ട്രേഷൻ സിംഗിൾ ഓണർ Maruti Swift ZXi AMT. 34,000 km മാത്രം ഓടിയത്, മികച്ച മൈലേജും പുത്തൻ ബാറ്ററിയും.',
    priceInr: 625_000,
    previousPriceInr: 650_000,
    condition: 'GOOD',
    locationPrecision: 'APPROXIMATE',
    latOffset: -0.0019,
    lngOffset: 0.0021,
    mediaLabels: ['2020 Maruti Swift ZXi AMT', 'Clean Hatchback Interior'],
    attributes: {
      brand: 'Maruti Suzuki',
      model: 'Swift',
      year: 2020,
      km_driven: 34_000,
      fuel: 'petrol',
      transmission: 'automatic',
      owners: 1,
      registration_state: 'KL',
      body_type: 'hatchback',
    },
  },
  {
    key: 'mot-car-06',
    sellerIndex: 3,
    modeKey: 'motors',
    categoryKey: 'motors.car',
    localitySlug: 'hsr-layout',
    listingType: 'SALE',
    language: 'en',
    title: '2023 Hyundai i20 Asta (O) IVT Automatic in HSR Layout Bengaluru',
    description:
      'KA-01 registered 2023 Hyundai i20 Asta Optional IVT with Bose sound system, wireless CarPlay, and extended Hyundai warranty.',
    priceInr: 915_000,
    previousPriceInr: 950_000,
    condition: 'LIKE_NEW',
    locationPrecision: 'APPROXIMATE',
    latOffset: 0.0023,
    lngOffset: -0.0017,
    mediaLabels: ['2023 Hyundai i20 Asta IVT', 'Bose Audio & Digital Cluster'],
    attributes: {
      brand: 'Hyundai',
      model: 'i20',
      year: 2023,
      km_driven: 14_800,
      fuel: 'petrol',
      transmission: 'automatic',
      owners: 1,
      registration_state: 'KA',
      body_type: 'hatchback',
    },
  },
  {
    key: 'mot-bike-07',
    sellerIndex: 2,
    modeKey: 'motors',
    categoryKey: 'motors.bike',
    localitySlug: 'mavoor-road',
    listingType: 'SALE',
    language: 'en',
    title: '2023 Royal Enfield Classic 350 Halcyon Green — Dual-Channel ABS',
    description:
      'KL-11 Kozhikode registered J-series Classic 350 Reborn with Tripper navigation pod, OEM sump guard, and 8,900 km.',
    priceInr: 178_000,
    previousPriceInr: 185_000,
    condition: 'LIKE_NEW',
    locationPrecision: 'APPROXIMATE',
    latOffset: 0.0016,
    lngOffset: 0.0019,
    mediaLabels: ['RE Classic 350 Halcyon Green', 'Dual ABS & Tripper Pod'],
    attributes: {
      brand: 'Royal Enfield',
      model: 'Classic 350',
      year: 2023,
      km_driven: 8_900,
      fuel: 'petrol',
      transmission: 'manual',
      owners: 1,
      registration_state: 'KL',
      engine_cc: 349,
    },
  },
  {
    key: 'mot-scoot-08',
    sellerIndex: 3,
    modeKey: 'motors',
    categoryKey: 'motors.scooter',
    localitySlug: 'peelamedu',
    listingType: 'SALE',
    language: 'en',
    title: '2023 Ather 450X Gen-3 Pro Pack Electric Scooter in Peelamedu Coimbatore',
    description:
      'TN-37 single-owner Ather 450X 3.7kWh with portable home charger, Google Maps dashboard, 98% battery health report, and 7,400 km.',
    priceInr: 112_000,
    previousPriceInr: 118_000,
    condition: 'LIKE_NEW',
    locationPrecision: 'APPROXIMATE',
    latOffset: -0.0021,
    lngOffset: 0.0017,
    mediaLabels: ['Ather 450X Gen-3 EV', '7-Inch Touch Dash & Charger'],
    attributes: {
      brand: 'Ather',
      model: '450X',
      year: 2023,
      km_driven: 7_400,
      fuel: 'electric',
      transmission: 'automatic',
      owners: 1,
      registration_state: 'TN',
      engine_cc: 125,
    },
  },

  // --------------------------------------------------------------------------
  // C. GADGETS (8 listings: 6 `gadgets.mobile` peers + 2 `gadgets.laptop`)
  // --------------------------------------------------------------------------
  {
    key: 'gad-mob-01',
    sellerIndex: 1,
    modeKey: 'gadgets',
    categoryKey: 'gadgets.mobile',
    localitySlug: 'kakkanad-infopark',
    listingType: 'SALE',
    language: 'en',
    title: 'Apple iPhone 15 Pro 256GB Natural Titanium — 94% Battery, Indian GST Bill',
    description:
      'Spotless iPhone 15 Pro 256GB purchased from Imagine Lulu Kochi. Tempered glass from day one, original USB-C braided cable, and retail box.',
    priceInr: 82_000,
    previousPriceInr: 86_000,
    condition: 'LIKE_NEW',
    locationPrecision: 'APPROXIMATE',
    latOffset: 0.0012,
    lngOffset: 0.0018,
    mediaLabels: ['iPhone 15 Pro 256GB Titanium', '94% Battery & Retail Box'],
    attributes: {
      brand: 'Apple',
      model: 'iPhone 15 Pro',
      storage_gb: 256,
      ram_gb: 8,
      battery_health_pct: 94,
      bill_available: true,
      box_available: true,
    },
  },
  {
    key: 'gad-mob-02',
    sellerIndex: 1,
    modeKey: 'gadgets',
    categoryKey: 'gadgets.mobile',
    localitySlug: 'edappally',
    listingType: 'SALE',
    language: 'ml',
    title: 'സാംസങ് ഗാലക്സി S24 അൾട്രാ 256GB ടൈറ്റാനിയം ഗ്രേ — ബിൽ & ബോക്സ് സഹിതം',
    description:
      'ഇടപ്പള്ളി ലുലു മാളിൽ നിന്നും വാങ്ങിയ Samsung Galaxy S24 Ultra 256GB. S-Pen, ഒറിജിനൽ ബോക്സ്, വാറന്റി ബിൽ എന്നിവ സഹിതം.',
    priceInr: 79_500,
    previousPriceInr: 84_000,
    condition: 'LIKE_NEW',
    locationPrecision: 'APPROXIMATE',
    latOffset: -0.0015,
    lngOffset: 0.0014,
    mediaLabels: ['Galaxy S24 Ultra 256GB', 'S-Pen & GST Invoice'],
    attributes: {
      brand: 'Samsung',
      model: 'Galaxy S24 Ultra',
      storage_gb: 256,
      ram_gb: 12,
      bill_available: true,
      box_available: true,
    },
  },
  {
    key: 'gad-mob-03',
    sellerIndex: 1,
    modeKey: 'gadgets',
    categoryKey: 'gadgets.mobile',
    localitySlug: 'kaloor',
    listingType: 'SALE',
    language: 'en',
    title: 'Apple iPhone 14 128GB Midnight — 89% Battery Health with Box & Bill',
    description:
      'Never repaired, TrueTone & FaceID 100% working iPhone 14 128GB. Handover at JLN Stadium Metro concourse SafeMeetSpot.',
    priceInr: 43_500,
    previousPriceInr: 46_000,
    condition: 'GOOD',
    locationPrecision: 'APPROXIMATE',
    latOffset: 0.0017,
    lngOffset: -0.0013,
    mediaLabels: ['iPhone 14 128GB Midnight', 'FaceID & Battery 89%'],
    attributes: {
      brand: 'Apple',
      model: 'iPhone 14',
      storage_gb: 128,
      ram_gb: 6,
      battery_health_pct: 89,
      bill_available: true,
      box_available: true,
    },
  },
  {
    key: 'gad-mob-04',
    sellerIndex: 1,
    modeKey: 'gadgets',
    categoryKey: 'gadgets.mobile',
    localitySlug: 'panampilly-nagar',
    listingType: 'SALE',
    language: 'en',
    title: 'Google Pixel 8 Pro 128GB Obsidian — Clean Stock Android & Box',
    description:
      'Flipkart India unit Pixel 8 Pro 128GB with Spigen MagFit case, zero scratches on camera visor, and original retail box.',
    priceInr: 54_000,
    previousPriceInr: 57_500,
    condition: 'LIKE_NEW',
    locationPrecision: 'APPROXIMATE',
    latOffset: -0.0014,
    lngOffset: 0.0016,
    mediaLabels: ['Google Pixel 8 Pro 128GB', 'Camera Bar & Spigen Case'],
    attributes: {
      brand: 'Google',
      model: 'Pixel 8 Pro',
      storage_gb: 128,
      ram_gb: 12,
      bill_available: true,
      box_available: true,
    },
  },
  {
    key: 'gad-mob-05',
    sellerIndex: 1,
    modeKey: 'gadgets',
    categoryKey: 'gadgets.mobile',
    localitySlug: 'vyttila',
    listingType: 'SALE',
    language: 'en',
    title: 'OnePlus 12 256GB Flowy Emerald — 100W SuperVOOC Charger & Box',
    description:
      '8-month-old OnePlus 12 (12GB/256GB) in mint condition with Hasselblad triple camera, 100W SuperVOOC brick, and GST invoice.',
    priceInr: 47_000,
    previousPriceInr: 49_500,
    condition: 'LIKE_NEW',
    locationPrecision: 'APPROXIMATE',
    latOffset: 0.0018,
    lngOffset: 0.0015,
    mediaLabels: ['OnePlus 12 Flowy Emerald', '100W SuperVOOC & Box'],
    attributes: {
      brand: 'OnePlus',
      model: 'OnePlus 12',
      storage_gb: 256,
      ram_gb: 12,
      bill_available: true,
      box_available: true,
    },
  },
  {
    key: 'gad-mob-06',
    sellerIndex: 3,
    modeKey: 'gadgets',
    categoryKey: 'gadgets.mobile',
    localitySlug: 'indiranagar-bengaluru',
    listingType: 'SALE',
    language: 'en',
    title: 'Apple iPhone 15 128GB Blue — Under Apple Warranty, 97% Battery',
    description:
      'Lightly used secondary phone iPhone 15 128GB with 97% battery health, Apple Store invoice, and MagSafe silicone case.',
    priceInr: 55_500,
    previousPriceInr: 58_000,
    condition: 'LIKE_NEW',
    locationPrecision: 'APPROXIMATE',
    latOffset: -0.0019,
    lngOffset: 0.0018,
    mediaLabels: ['iPhone 15 128GB Blue', '97% Battery & Apple Invoice'],
    attributes: {
      brand: 'Apple',
      model: 'iPhone 15',
      storage_gb: 128,
      ram_gb: 6,
      battery_health_pct: 97,
      bill_available: true,
      box_available: true,
    },
  },
  {
    key: 'gad-lap-07',
    sellerIndex: 0,
    modeKey: 'gadgets',
    categoryKey: 'gadgets.laptop',
    localitySlug: 'technopark-phase-1',
    listingType: 'SALE',
    language: 'en',
    title: 'Apple MacBook Pro 14-inch M3 Pro (18GB RAM / 512GB SSD) Space Black',
    description:
      'Low cycle count (42 cycles) MacBook Pro 14 M3 Pro with 70W USB-C power adapter, MagSafe 3 cable, and original box. Handover at Technopark Main Gate.',
    priceInr: 138_000,
    previousPriceInr: 145_000,
    condition: 'LIKE_NEW',
    locationPrecision: 'APPROXIMATE',
    latOffset: 0.0014,
    lngOffset: -0.0012,
    mediaLabels: ['MacBook Pro 14 M3 Pro', '42 Battery Cycles & Box'],
    attributes: {
      brand: 'Apple',
      model: 'MacBook Pro 14 M3 Pro',
      processor: 'M3 Pro',
      ram_gb: 18,
      storage_gb: 512,
      bill_available: true,
      box_available: true,
    },
  },
  {
    key: 'gad-lap-08',
    sellerIndex: 3,
    modeKey: 'gadgets',
    categoryKey: 'gadgets.laptop',
    localitySlug: 'rs-puram-coimbatore',
    listingType: 'SALE',
    language: 'en',
    title: 'Lenovo ThinkPad X1 Carbon Gen 11 (Core i7 / 16GB / 512GB NVMe)',
    description:
      'Ultralight 1.12 kg business ultrabook with crisp 14" WUXGA IPS matte display, backlit keyboard, and Lenovo Premier onsite warranty.',
    priceInr: 84_000,
    previousPriceInr: 89_000,
    condition: 'LIKE_NEW',
    locationPrecision: 'APPROXIMATE',
    latOffset: 0.0019,
    lngOffset: 0.0016,
    mediaLabels: ['ThinkPad X1 Carbon Gen 11', 'Matte IPS & Backlit Keyboard'],
    attributes: {
      brand: 'Lenovo',
      model: 'ThinkPad X1 Carbon',
      processor: 'Intel Core i7-1355U',
      ram_gb: 16,
      storage_gb: 512,
      bill_available: true,
      box_available: false,
    },
  },

  // --------------------------------------------------------------------------
  // D. APPLIANCES (5 listings across Thrissur, Kozhikode, TVM, Kochi, Bengaluru)
  // --------------------------------------------------------------------------
  {
    key: 'app-01',
    sellerIndex: 2,
    modeKey: 'appliances',
    categoryKey: 'appliances.refrigerator',
    localitySlug: 'punkunnam',
    listingType: 'SALE',
    language: 'ml',
    title: 'എൽ.ജി 343 ലിറ്റർ ഫ്രോസ്റ്റ്-ഫ്രീ ഡബിൾ ഡോർ ഫ്രിഡ്ജ് — പൂങ്കുന്നം തൃശ്ശൂർ',
    description:
      '2 വർഷം മാത്രം പഴക്കമുള്ള LG 343L കൺവെർട്ടിബിൾ സ്മാർട്ട് ഇൻവെർട്ടർ ഫ്രിഡ്ജ്. 10 വർഷ കംപ്രസ്സർ വാറന്റി കാർഡ് ലഭ്യമാണ്.',
    priceInr: 22_500,
    previousPriceInr: 24_500,
    condition: 'LIKE_NEW',
    locationPrecision: 'APPROXIMATE',
    latOffset: 0.0018,
    lngOffset: -0.0015,
    mediaLabels: ['LG 343L Double Door Fridge', 'Convertible Freezer Interior'],
    attributes: {
      brand: 'LG',
      capacity_value: 343,
      capacity_unit: 'litres',
      energy_star: 3,
      age_years: 2,
      pickup_size: 'large',
    },
  },
  {
    key: 'app-02',
    sellerIndex: 2,
    modeKey: 'appliances',
    categoryKey: 'appliances.washing_machine',
    localitySlug: 'nadakkavu',
    listingType: 'SALE',
    language: 'en',
    title: 'Bosch Series-6 8kg 5-Star Front-Load Fully Automatic Washing Machine',
    description:
      'Whisper-quiet EcoSilence Drive Bosch 8kg front-load washer with inbuilt heater & anti-tangle drum in West Nadakkavu, Kozhikode.',
    priceInr: 21_000,
    previousPriceInr: 23_000,
    condition: 'GOOD',
    locationPrecision: 'APPROXIMATE',
    latOffset: 0.0015,
    lngOffset: 0.0022,
    mediaLabels: ['Bosch 8kg Front-Load Washer', 'Stainless Drum & Dial'],
    attributes: {
      brand: 'Bosch',
      capacity_value: 8,
      capacity_unit: 'kg',
      energy_star: 5,
      age_years: 2,
      pickup_size: 'large',
    },
  },
  {
    key: 'app-03',
    sellerIndex: 0,
    modeKey: 'appliances',
    categoryKey: 'appliances.air_conditioner',
    localitySlug: 'kulathoor',
    listingType: 'SALE',
    language: 'en',
    title: 'Daikin 1.5 Ton 5-Star Inverter Split AC (Copper Condenser) in Kulathoor',
    description:
      'Relocating from Kulathoor Technopark corridor — 1.5T Daikin 5-star inverter AC serviced quarterly, includes outdoor bracket & stabilizer.',
    priceInr: 26_500,
    previousPriceInr: 28_500,
    condition: 'LIKE_NEW',
    locationPrecision: 'APPROXIMATE',
    latOffset: -0.0017,
    lngOffset: 0.0018,
    mediaLabels: ['Daikin 1.5T 5-Star Split AC', 'Outdoor Copper Unit & Stabilizer'],
    attributes: {
      brand: 'Daikin',
      capacity_value: 1.5,
      capacity_unit: 'ton',
      energy_star: 5,
      age_years: 1,
      pickup_size: 'large',
    },
  },
  {
    key: 'app-04',
    sellerIndex: 1,
    modeKey: 'appliances',
    categoryKey: 'appliances.television',
    localitySlug: 'panampilly-nagar',
    listingType: 'SALE',
    language: 'en',
    title: 'Sony Bravia XR 55-inch 4K Dolby Vision Google TV in Panampilly Nagar',
    description:
      'Wall-mounted Sony Bravia 55" 4K HDR smart TV with original voice remote, tabletop stand, and zero dead pixels.',
    priceInr: 41_000,
    previousPriceInr: 44_000,
    condition: 'LIKE_NEW',
    locationPrecision: 'APPROXIMATE',
    latOffset: 0.0016,
    lngOffset: -0.0015,
    mediaLabels: ['Sony Bravia 55-inch 4K TV', 'Dolby Vision Panel & Remote'],
    attributes: {
      brand: 'Sony',
      capacity_value: 55,
      capacity_unit: 'inch',
      age_years: 2,
      pickup_size: 'large',
    },
  },
  {
    key: 'app-05',
    sellerIndex: 3,
    modeKey: 'appliances',
    categoryKey: 'appliances.water_purifier',
    localitySlug: 'hsr-layout',
    listingType: 'SALE',
    language: 'en',
    title: 'Aquaguard Aura RO+UV+UF Active Copper Water Purifier in HSR Layout',
    description:
      'Recently fitted with fresh genuine Eureka Forbes RO membrane & pre-filter cartridge (valid 11 months).',
    priceInr: 7_200,
    previousPriceInr: 8_000,
    condition: 'GOOD',
    locationPrecision: 'APPROXIMATE',
    latOffset: -0.0018,
    lngOffset: 0.0021,
    mediaLabels: ['Aquaguard Active Copper RO', 'Fresh Filter Service Tag'],
    attributes: {
      brand: 'Aquaguard',
      capacity_value: 7,
      capacity_unit: 'litres',
      age_years: 1,
      pickup_size: 'medium',
    },
  },

  // --------------------------------------------------------------------------
  // E. FURNITURE (5 listings across Kozhikode, Thrissur, Coimbatore, Kochi, TVM)
  // --------------------------------------------------------------------------
  {
    key: 'fur-01',
    sellerIndex: 2,
    modeKey: 'furniture',
    categoryKey: 'furniture.sofa',
    localitySlug: 'nadakkavu',
    listingType: 'SALE',
    language: 'ml',
    title: 'നിലമ്പൂർ തേക്ക് തടിയിൽ നിർമ്മിച്ച 5 സീറ്റർ സോഫ സെറ്റ് — കോഴിക്കോട്',
    description:
      'കഴുകി വൃത്തിയാക്കാവുന്ന ഹൈ-ഡെൻസിറ്റി ഫോം കുഷനുകളോടുകൂടിയ ഒറിജിനൽ നിലമ്പൂർ തേക്ക് 3+1+1 സോഫ സെറ്റ്.',
    priceInr: 29_500,
    previousPriceInr: 32_000,
    condition: 'LIKE_NEW',
    locationPrecision: 'APPROXIMATE',
    latOffset: -0.0014,
    lngOffset: 0.0024,
    mediaLabels: ['Nilambur Teak 5-Seater Sofa', 'Handcrafted Armrest Detail'],
    attributes: {
      material: 'wood',
      seating_capacity: 5,
      age_years: 2,
      assembly_required: false,
      pickup_size: 'xl',
    },
  },
  {
    key: 'fur-02',
    sellerIndex: 2,
    modeKey: 'furniture',
    categoryKey: 'furniture.bed',
    localitySlug: 'swaraj-round',
    listingType: 'SALE',
    language: 'en',
    title: 'Solid Teak King-Size Cot (6x6.5 ft) with Wakefit Orthopedic Mattress',
    description:
      'Heavy seasoned teakwood king bed frame with bolt-together side rails for easy apartment moving, paired with spotless Wakefit mattress.',
    priceInr: 24_000,
    previousPriceInr: 26_500,
    condition: 'GOOD',
    locationPrecision: 'APPROXIMATE',
    latOffset: 0.0019,
    lngOffset: -0.0017,
    mediaLabels: ['Solid Teak King-Size Bed', 'Bolt-Together Teak Headboard'],
    attributes: {
      material: 'wood',
      age_years: 3,
      assembly_required: true,
      pickup_size: 'xl',
    },
  },
  {
    key: 'fur-03',
    sellerIndex: 3,
    modeKey: 'furniture',
    categoryKey: 'furniture.dining',
    localitySlug: 'rs-puram-coimbatore',
    listingType: 'SALE',
    language: 'en',
    title: 'Urban Ladder 6-Seater Sheesham Wood Dining Table Set in RS Puram',
    description:
      'Honey-oak finish solid Sheesham wood 6-seater dining table with 4 chairs and a 2-person bench. Scratch-free tempered glass top included.',
    priceInr: 23_500,
    previousPriceInr: 25_000,
    condition: 'LIKE_NEW',
    locationPrecision: 'APPROXIMATE',
    latOffset: -0.0016,
    lngOffset: 0.0019,
    mediaLabels: ['Sheesham 6-Seater Dining Set', 'Bench & Glass Top View'],
    attributes: {
      material: 'wood',
      seating_capacity: 6,
      age_years: 2,
      assembly_required: true,
      pickup_size: 'xl',
    },
  },
  {
    key: 'fur-04',
    sellerIndex: 1,
    modeKey: 'furniture',
    categoryKey: 'furniture.office',
    localitySlug: 'kaloor',
    listingType: 'SALE',
    language: 'en',
    title: 'Featherlite Liberate High-Back Mesh Ergonomic WFH Chair in Kaloor',
    description:
      'Dynamic lumbar support, 3D adjustable armrests, and multi-lock synchro tilt. Purchased from Featherlite Kochi showroom.',
    priceInr: 9_800,
    previousPriceInr: 11_000,
    condition: 'LIKE_NEW',
    locationPrecision: 'APPROXIMATE',
    latOffset: -0.0016,
    lngOffset: 0.0017,
    mediaLabels: ['Featherlite Liberate WFH Chair', 'Dynamic Mesh & 3D Armrests'],
    attributes: {
      material: 'metal',
      seating_capacity: 1,
      age_years: 1,
      assembly_required: false,
      pickup_size: 'medium',
    },
  },
  {
    key: 'fur-05',
    sellerIndex: 0,
    modeKey: 'furniture',
    categoryKey: 'furniture.wardrobe',
    localitySlug: 'pattom',
    listingType: 'SALE',
    language: 'en',
    title: 'Godrej Interio 3-Door Steel Wardrobe with Full-Length Mirror & Locker',
    description:
      'Rust-free matte ivory powder-coated Godrej Interio 3-door almirah with internal safe locker and hanging organizer.',
    priceInr: 14_500,
    previousPriceInr: 16_000,
    condition: 'GOOD',
    locationPrecision: 'APPROXIMATE',
    latOffset: -0.0021,
    lngOffset: 0.0015,
    mediaLabels: ['Godrej 3-Door Steel Wardrobe', 'Interior Shelves & Safe Locker'],
    attributes: {
      material: 'metal',
      age_years: 2,
      assembly_required: false,
      pickup_size: 'large',
    },
  },

  // --------------------------------------------------------------------------
  // F. FASHION (4 listings across Thrissur, Kochi, Coimbatore, Bengaluru)
  // --------------------------------------------------------------------------
  {
    key: 'fash-01',
    sellerIndex: 2,
    modeKey: 'fashion',
    categoryKey: 'fashion.womens',
    localitySlug: 'guruvayur',
    listingType: 'SALE',
    language: 'ml',
    title: 'കുത്താമ്പുള്ളി കൈത്തറി ടിഷ്യൂ കസവ് സാരി (പുതിയത്, വിത്ത് ബ്ലൗസ് പീസ്)',
    description:
      'ഗിഫ്റ്റായി ലഭിച്ച ഉപയോഗിക്കാത്ത ഒറിജിനൽ കുത്താമ്പുള്ളി കൈത്തറി ടിഷ്യൂ കസവ് സാരി ഒറിജിനൽ ഹാൻഡ്‌ലൂം ടാഗോടെ.',
    priceInr: 3_800,
    previousPriceInr: 4_400,
    condition: 'NEW',
    locationPrecision: 'APPROXIMATE',
    latOffset: 0.0015,
    lngOffset: 0.0018,
    mediaLabels: ['Kuthampully Tissue Kasavu Saree', 'Handloom Zari Border'],
    attributes: {
      brand: 'Kuthampully Handloom',
      size: 'Free Size (6.25m)',
      gender: 'women',
    },
  },
  {
    key: 'fash-02',
    sellerIndex: 1,
    modeKey: 'fashion',
    categoryKey: 'fashion.watches',
    localitySlug: 'panampilly-nagar',
    listingType: 'SALE',
    language: 'en',
    title: 'Tissot PRX Powermatic 80 Ice-Blue 40mm Automatic Watch — Full Set',
    description:
      'Swiss automatic Tissot PRX 40mm with waffle dial, exhibition sapphire caseback, extra bracelet links, and stamped Ethos warranty card.',
    priceInr: 42_000,
    previousPriceInr: 45_500,
    condition: 'LIKE_NEW',
    locationPrecision: 'APPROXIMATE',
    latOffset: 0.0013,
    lngOffset: 0.0015,
    mediaLabels: ['Tissot PRX Powermatic 80', 'Box & Ethos Warranty Card'],
    attributes: {
      brand: 'Tissot',
      size: '40mm',
      gender: 'unisex',
    },
  },
  {
    key: 'fash-03',
    sellerIndex: 3,
    modeKey: 'fashion',
    categoryKey: 'fashion.footwear',
    localitySlug: 'peelamedu',
    listingType: 'SALE',
    language: 'en',
    title: 'Asics Gel-Kayano 30 Stability Running Shoes (UK 9 / EU 43.5) — Worn Once',
    description:
      'Ordered slightly snug size; worn for a single 3km indoor treadmill test. Original Asics box and invoice available.',
    priceInr: 6_900,
    previousPriceInr: 7_800,
    condition: 'LIKE_NEW',
    locationPrecision: 'APPROXIMATE',
    latOffset: 0.0017,
    lngOffset: -0.0019,
    mediaLabels: ['Asics Gel-Kayano 30 UK 9', 'Mint Outsole & Retail Box'],
    attributes: {
      brand: 'Asics',
      size: 'UK 9',
      gender: 'men',
    },
  },
  {
    key: 'fash-04',
    sellerIndex: 3,
    modeKey: 'fashion',
    categoryKey: 'fashion.mens',
    localitySlug: 'indiranagar-bengaluru',
    listingType: 'SALE',
    language: 'en',
    title: 'Raymond Custom-Tailored 2-Piece Charcoal Merino Wool Blazer Suit (Size 40R)',
    description:
      'Dry-cleaned pure Australian merino wool formal suit worn once for a reception, includes breathable garment bag.',
    priceInr: 5_400,
    previousPriceInr: 6_200,
    condition: 'LIKE_NEW',
    locationPrecision: 'APPROXIMATE',
    latOffset: 0.0014,
    lngOffset: 0.0016,
    mediaLabels: ['Raymond Merino Wool Suit 40R', 'Garment Cover & Label'],
    attributes: {
      brand: 'Raymond',
      size: '40R (L)',
      gender: 'men',
    },
  },

  // --------------------------------------------------------------------------
  // G. HOBBIES (4 listings across Kozhikode, Thrissur, TVM, Bengaluru)
  // --------------------------------------------------------------------------
  {
    key: 'hob-01',
    sellerIndex: 2,
    modeKey: 'hobbies',
    categoryKey: 'hobbies.musical_instruments',
    localitySlug: 'mavoor-road',
    listingType: 'SALE',
    language: 'en',
    title: 'Yamaha F310 Dreadnought Acoustic Guitar with Padded Gig Bag & Tuner',
    description:
      'Freshly restrung with D’Addario phosphor bronze .011s, low comfortable action, includes clip-on tuner and stand.',
    priceInr: 6_800,
    previousPriceInr: 7_500,
    condition: 'LIKE_NEW',
    locationPrecision: 'APPROXIMATE',
    latOffset: -0.0017,
    lngOffset: -0.0016,
    mediaLabels: ['Yamaha F310 Acoustic Guitar', 'Padded Gig Bag & Tuner'],
    attributes: {
      brand: 'Yamaha',
      age_years: 1,
      pickup_size: 'medium',
    },
  },
  {
    key: 'hob-02',
    sellerIndex: 2,
    modeKey: 'hobbies',
    categoryKey: 'hobbies.books',
    localitySlug: 'punkunnam',
    listingType: 'SALE',
    language: 'ml',
    title: 'മലയാളം ക്ലാസിക് സാഹിത്യ പുസ്തക ശേഖരം (ബഷീർ, എം.ടി, ഒ.വി വിജയൻ — 18 പുസ്തകങ്ങൾ)',
    description:
      'ഡി.സി ബുക്സ് & മാതൃഭൂമി പതിപ്പുകളിലുള്ള 18 മലയാളം ക്ലാസിക് നോവലുകളുടെയും കഥാസമാഹാരങ്ങളുടെയും വൃത്തിയായി സൂക്ഷിച്ച സെറ്റ്.',
    priceInr: 2_100,
    previousPriceInr: 2_500,
    condition: 'LIKE_NEW',
    locationPrecision: 'APPROXIMATE',
    latOffset: -0.0014,
    lngOffset: 0.0019,
    mediaLabels: ['18 Malayalam Literary Classics', 'DC Books Hardcover Spines'],
    attributes: {
      brand: 'DC Books / Mathrubhumi',
      age_years: 2,
      pickup_size: 'small',
    },
  },
  {
    key: 'hob-03',
    sellerIndex: 0,
    modeKey: 'hobbies',
    categoryKey: 'hobbies.sports_fitness',
    localitySlug: 'technopark-phase-1',
    listingType: 'SALE',
    language: 'en',
    title: 'Yonex Astrox 88D Play Graphite Badminton Racquet Pair + Kitbag',
    description:
      'Strung at 26 lbs with BG65 Titanium, zero frame cracks, includes 6-racquet thermal Yonex kitbag.',
    priceInr: 5_200,
    previousPriceInr: 5_900,
    condition: 'GOOD',
    locationPrecision: 'APPROXIMATE',
    latOffset: -0.0012,
    lngOffset: 0.0015,
    mediaLabels: ['Yonex Astrox 88D Pair', 'Thermal Kitbag & Grip'],
    attributes: {
      brand: 'Yonex',
      age_years: 1,
      pickup_size: 'small',
    },
  },
  {
    key: 'hob-04',
    sellerIndex: 3,
    modeKey: 'hobbies',
    categoryKey: 'hobbies.musical_instruments',
    localitySlug: 'hsr-layout',
    listingType: 'SALE',
    language: 'en',
    title: 'Roland FP-10 88-Key PHA-4 Weighted Hammer-Action Digital Piano',
    description:
      'Authentic weighted piano touch with Bluetooth MIDI, sustain pedal, music rest, and heavy-duty X-stand in HSR Sector 2.',
    priceInr: 28_500,
    previousPriceInr: 31_000,
    condition: 'LIKE_NEW',
    locationPrecision: 'APPROXIMATE',
    latOffset: 0.0016,
    lngOffset: 0.0018,
    mediaLabels: ['Roland FP-10 88-Key Piano', 'Sustain Pedal & Stand'],
    attributes: {
      brand: 'Roland',
      age_years: 1,
      pickup_size: 'large',
    },
  },

  // --------------------------------------------------------------------------
  // H. PETS (4 listings — ALL strictly >= 8 weeks legal domestic species / supplies)
  // --------------------------------------------------------------------------
  {
    key: 'pet-01',
    sellerIndex: 1,
    modeKey: 'pets',
    categoryKey: 'pets.dogs',
    localitySlug: 'vyttila',
    listingType: 'GIVEAWAY',
    language: 'en',
    title: 'Vaccinated Friendly Indie Companion Puppy for Loving Home Adoption (18 Weeks)',
    description:
      'Playful 18-week-old domestic Indian Pariah (Indie) puppy with complete 9-in-1 + anti-rabies vet vaccination record card. Free ethical home adoption only.',
    priceInr: 0,
    condition: 'GOOD',
    locationPrecision: 'APPROXIMATE',
    latOffset: -0.0017,
    lngOffset: -0.0014,
    mediaLabels: ['18-Week Vaccinated Indie Pup', 'Vet Vaccination Card'],
    attributes: {
      species: 'dog',
      breed: 'Indian Pariah (Indie)',
      age_weeks: 18,
      vaccinated: true,
      is_adoption: true,
    },
  },
  {
    key: 'pet-02',
    sellerIndex: 2,
    modeKey: 'pets',
    categoryKey: 'pets.cats',
    localitySlug: 'punkunnam',
    listingType: 'GIVEAWAY',
    language: 'ml',
    title: 'വാക്സിനേഷൻ എടുത്ത ഇണക്കമുള്ള പൂച്ചക്കുട്ടി അഡോപ്ഷന് (14 ആഴ്ച, ലിറ്റർ ട്രെയിൻഡ്)',
    description:
      '14 ആഴ്ച പ്രായമുള്ള ആരോഗ്യവാനായ നാടൻ പൂച്ചക്കുട്ടി. വെറ്ററിനറി വാക്സിനേഷൻ കാർഡ് ലഭ്യമാണ്, സ്നേഹമുള്ള കുടുംബത്തിന് സൗജന്യ അഡോപ്ഷൻ.',
    priceInr: 0,
    condition: 'GOOD',
    locationPrecision: 'APPROXIMATE',
    latOffset: 0.0014,
    lngOffset: 0.0016,
    mediaLabels: ['14-Week Domestic Kitten', 'Litter Trained & Vet Checked'],
    attributes: {
      species: 'cat',
      breed: 'Indian Domestic Shorthair',
      age_weeks: 14,
      vaccinated: true,
      is_adoption: true,
    },
  },
  {
    key: 'pet-03',
    sellerIndex: 0,
    modeKey: 'pets',
    categoryKey: 'pets.fish_aquarium',
    localitySlug: 'kulathoor',
    listingType: 'SALE',
    language: 'en',
    title: '3-Foot Low-Iron Planted Aquascape Tank with SunSun Canister Filter & Tetras',
    description:
      'Mature Java fern & Anubias planted aquarium with full-spectrum LED bar, silent external canister filter, and peaceful school of adult Cardinal Tetras (16 weeks).',
    priceInr: 7_500,
    previousPriceInr: 8_500,
    condition: 'LIKE_NEW',
    locationPrecision: 'APPROXIMATE',
    latOffset: 0.0016,
    lngOffset: -0.0018,
    mediaLabels: ['3ft Planted Aquascape Tank', 'Canister Filter & LED Bar'],
    attributes: {
      species: 'ornamental_fish',
      breed: 'Cardinal Tetra & Planted Setup',
      age_weeks: 16,
      vaccinated: true,
      is_adoption: false,
    },
  },
  {
    key: 'pet-04',
    sellerIndex: 3,
    modeKey: 'pets',
    categoryKey: 'pets.food_accessories',
    localitySlug: 'rs-puram-coimbatore',
    listingType: 'SALE',
    language: 'en',
    title: 'IATA Airline-Approved Medium Pet Travel Crate + Stainless Bowls',
    description:
      'Sturdy Savic Trotter-3 airline-compliant pet carrier used for a single domestic relocation flight, sanitized and like new.',
    priceInr: 3_200,
    previousPriceInr: 3_800,
    condition: 'LIKE_NEW',
    locationPrecision: 'APPROXIMATE',
    latOffset: 0.0015,
    lngOffset: -0.0016,
    mediaLabels: ['IATA Approved Pet Carrier', 'Spring-Lock Metal Door'],
    attributes: {
      species: 'pet_supply',
      breed: 'Medium Travel Carrier',
      age_weeks: 12,
      vaccinated: true,
      is_adoption: false,
    },
  },

  // --------------------------------------------------------------------------
  // I. COMMERCIAL (4 listings across Coimbatore, Kozhikode, Kochi, Thrissur)
  // --------------------------------------------------------------------------
  {
    key: 'com-01',
    sellerIndex: 3,
    modeKey: 'commercial',
    categoryKey: 'commercial.restaurant_kitchen',
    localitySlug: 'peelamedu',
    listingType: 'SALE',
    language: 'en',
    title: 'La Marzocco / Simonelli Appia Life 2-Group Commercial Espresso Machine',
    description:
      'Specialty cafe upgrade sale — Nuova Simonelli Appia Life 2-group volumetric espresso machine with water softener & GST invoice available.',
    priceInr: 145_000,
    previousPriceInr: 158_000,
    condition: 'GOOD',
    locationPrecision: 'APPROXIMATE',
    latOffset: -0.0015,
    lngOffset: -0.0018,
    mediaLabels: ['2-Group Commercial Espresso', 'Steam Wands & Softener'],
    attributes: {
      brand: 'Nuova Simonelli',
      year: 2022,
      gst_invoice_available: true,
      pickup_size: 'large',
    },
  },
  {
    key: 'com-02',
    sellerIndex: 2,
    modeKey: 'commercial',
    categoryKey: 'commercial.office_pos',
    localitySlug: 'cyberpark-kozhikode',
    listingType: 'SALE',
    language: 'en',
    title: 'Posiflex Capacitive Touchscreen POS Terminal + Epson Thermal Receipt Printer',
    description:
      'Complete retail billing bundle: fanless 15" touch POS terminal, Epson TM-T82 auto-cutter printer, cash drawer, and 2D QR barcode scanner.',
    priceInr: 22_000,
    previousPriceInr: 25_000,
    condition: 'LIKE_NEW',
    locationPrecision: 'APPROXIMATE',
    latOffset: -0.0019,
    lngOffset: 0.0016,
    mediaLabels: ['15-Inch Touch POS Terminal', 'Epson Printer & Scanner'],
    attributes: {
      brand: 'Posiflex',
      year: 2023,
      gst_invoice_available: true,
      pickup_size: 'medium',
    },
  },
  {
    key: 'com-03',
    sellerIndex: 1,
    modeKey: 'commercial',
    categoryKey: 'commercial.machinery',
    localitySlug: 'kaloor',
    listingType: 'SALE',
    language: 'ml',
    title: 'കിർലോസ്കർ 10 kVA സൈലന്റ് കനോപ്പി ഡീസൽ ജനറേറ്റർ — കലൂർ കൊച്ചി',
    description:
      'ക്ലിനിക്കിനും ചെറുകിട ഓഫീസുകൾക്കും അനുയോജ്യമായ കുറഞ്ഞ മണിക്കൂർ മാത്രം പ്രവർത്തിച്ച Kirloskar Green 10 kVA സൈലന്റ് ജനറേറ്റർ.',
    priceInr: 118_000,
    previousPriceInr: 126_000,
    condition: 'GOOD',
    locationPrecision: 'APPROXIMATE',
    latOffset: 0.0014,
    lngOffset: 0.0019,
    mediaLabels: ['Kirloskar 10kVA Silent DG', 'Acoustic Canopy & Hour Meter'],
    attributes: {
      brand: 'Kirloskar',
      year: 2021,
      gst_invoice_available: true,
      pickup_size: 'xl',
    },
  },
  {
    key: 'com-04',
    sellerIndex: 2,
    modeKey: 'commercial',
    categoryKey: 'commercial.restaurant_kitchen',
    localitySlug: 'swaraj-round',
    listingType: 'SALE',
    language: 'en',
    title: 'Blue Star 400L Stainless Dual-Compartment Commercial Deep Freezer',
    description:
      'Energy-efficient heavy-duty commercial chest chiller/freezer in clean odour-free condition near Swaraj Round Thrissur.',
    priceInr: 24_500,
    previousPriceInr: 27_000,
    condition: 'GOOD',
    locationPrecision: 'APPROXIMATE',
    latOffset: -0.0016,
    lngOffset: -0.0018,
    mediaLabels: ['Blue Star 400L Deep Freezer', 'Dual Lid Interior Basket'],
    attributes: {
      brand: 'Blue Star',
      year: 2022,
      gst_invoice_available: false,
      pickup_size: 'large',
    },
  },

  // --------------------------------------------------------------------------
  // J. FREE GIVEAWAYS (4 listings — strictly `GIVEAWAY` at `priceInr: 0`)
  // --------------------------------------------------------------------------
  {
    key: 'free-01',
    sellerIndex: 0,
    modeKey: 'free',
    categoryKey: 'free.books_study',
    localitySlug: 'sreekaryam',
    listingType: 'GIVEAWAY',
    language: 'en',
    title: 'Free GATE CS & Engineering Mathematics Reference Textbooks (8 Volumes)',
    description:
      'Giving away clean standard B.Tech / GATE Computer Science textbooks (Cormen CLRS, Tanenbaum, Kreyszig) to students near CET Sreekaryam.',
    priceInr: 0,
    condition: 'GOOD',
    locationPrecision: 'APPROXIMATE',
    latOffset: -0.0014,
    lngOffset: -0.0017,
    mediaLabels: ['Free GATE CS Books Set', 'CLRS & Engineering Math'],
    attributes: {
      item_category_tag: 'books',
      pickup_size: 'small',
      pickup_by: '2027-06-30',
    },
  },
  {
    key: 'free-02',
    sellerIndex: 1,
    modeKey: 'free',
    categoryKey: 'free.household',
    localitySlug: 'edappally',
    listingType: 'GIVEAWAY',
    language: 'ml',
    title: 'സൗജന്യം: ടെറാക്കോട്ട ചെടിച്ചട്ടികളും ബാൽക്കണി പ്ലാന്റ് സ്റ്റാൻഡും (ഇടപ്പള്ളി)',
    description:
      'വീട് മാറുന്നതിനാൽ 10 മൺചട്ടികളും ഇരുമ്പ് പ്ലാന്റ് സ്റ്റാൻഡും സൗജന്യമായി നൽകുന്നു. ഇടപ്പള്ളിയിൽ നിന്നും സ്വയം എടുക്കണം.',
    priceInr: 0,
    condition: 'GOOD',
    locationPrecision: 'APPROXIMATE',
    latOffset: 0.0016,
    lngOffset: -0.0015,
    mediaLabels: ['Free Terracotta Planters', 'Balcony Iron Stand'],
    attributes: {
      item_category_tag: 'household',
      pickup_size: 'medium',
      pickup_by: '2027-06-30',
    },
  },
  {
    key: 'free-03',
    sellerIndex: 2,
    modeKey: 'free',
    categoryKey: 'free.furniture',
    localitySlug: 'cyberpark-kozhikode',
    listingType: 'GIVEAWAY',
    language: 'en',
    title: 'Free Compact 4-Shelf Engineered-Wood Bookcase — Self Pickup Palazhi',
    description:
      'Sturdy 4-tier open bookshelf in walnut laminate finish. Free to anyone who can pick up near HiLITE / Cyberpark gate.',
    priceInr: 0,
    condition: 'FAIR',
    locationPrecision: 'APPROXIMATE',
    latOffset: 0.0015,
    lngOffset: 0.0018,
    mediaLabels: ['Free 4-Shelf Bookcase', 'Walnut Finish Shelves'],
    attributes: {
      item_category_tag: 'furniture',
      pickup_size: 'medium',
      pickup_by: '2027-06-30',
    },
  },
  {
    key: 'free-04',
    sellerIndex: 3,
    modeKey: 'free',
    categoryKey: 'free.household',
    localitySlug: 'indiranagar-bengaluru',
    listingType: 'GIVEAWAY',
    language: 'en',
    title: 'Free Heavy-Duty Moving Cartons & Bubble-Wrap Roll (15 Boxes) in Indiranagar',
    description:
      'Just finished unpacking — 15 clean double-walled relocation boxes and leftover bubble wrap free for immediate pickup near Indiranagar Metro.',
    priceInr: 0,
    condition: 'GOOD',
    locationPrecision: 'APPROXIMATE',
    latOffset: -0.0013,
    lngOffset: -0.0015,
    mediaLabels: ['Free Moving Boxes Bundle', 'Flat-Folded Cartons'],
    attributes: {
      item_category_tag: 'household',
      pickup_size: 'medium',
      pickup_by: '2027-06-30',
    },
  },
];

function computeContinuousPercentile(sortedAsc: readonly number[], p: number): number {
  if (sortedAsc.length === 0) {
    return 0;
  }
  if (sortedAsc.length === 1) {
    return sortedAsc[0]!;
  }
  const pos = (sortedAsc.length - 1) * p;
  const lo = Math.floor(pos);
  const hi = Math.ceil(pos);
  const frac = pos - lo;
  return Math.round(sortedAsc[lo]! * (1 - frac) + sortedAsc[hi]! * frac);
}

function buildPlaceholdUrls(
  modeKey: ShowcaseListingSpec['modeKey'],
  label: string,
): {
  readonly urlThumb: string;
  readonly urlCard: string;
  readonly urlFull: string;
} {
  const [bgHex, fgHex] = MODE_PALETTE[modeKey];
  const encodedText = encodeURIComponent(label);
  return {
    urlThumb: `https://placehold.co/400x300/${bgHex}/${fgHex}/png?text=${encodedText}`,
    urlCard: `https://placehold.co/800x600/${bgHex}/${fgHex}/png?text=${encodedText}`,
    urlFull: `https://placehold.co/1200x900/${bgHex}/${fgHex}/png?text=${encodedText}`,
  };
}

export interface SeedStagingCatalogSummary {
  readonly showcaseSellers: number;
  readonly showcaseListings: number;
  readonly exactPolygons: number;
  readonly approximatePolygons: number;
  readonly modesCovered: number;
  readonly citiesCovered: number;
  readonly tokenLeakCount: number;
}

export async function runSeedStagingCatalog(
  existingClient?: PrismaClient,
): Promise<SeedStagingCatalogSummary> {
  if (SHOWCASE_LISTINGS.length !== 60) {
    throw new Error(
      `Expected exactly 60 showcase listings, defined ${String(SHOWCASE_LISTINGS.length)}`,
    );
  }

  const secret =
    process.env.LOCATION_FUZZ_SECRET && process.env.LOCATION_FUZZ_SECRET.length >= 32
      ? process.env.LOCATION_FUZZ_SECRET
      : DEV_FALLBACK_FUZZ_SECRET;
  if (secret === DEV_FALLBACK_FUZZ_SECRET) {
    console.warn(
      '[seed_staging_catalog] LOCATION_FUZZ_SECRET missing/short; using dev-only fallback secret',
    );
  }

  const db = existingClient ?? new PrismaClient();
  try {
    // 1. Ensure all reference Modes, Categories, Localities (6 cities) & SafeMeetSpots exist
    await runSeedReferenceAll(db);

    const dbLocalities = await db.$queryRaw<
      Array<{
        id: string;
        slug: string;
        name_en: string;
        district: string;
        lat: number;
        lng: number;
      }>
    >`
      SELECT id::text AS id, slug, name_en, district, lat, lng
      FROM public.localities`;
    const localityBySlug = new Map(dbLocalities.map((l) => [l.slug, l]));

    const dbCategories = await db.category.findMany({
      select: { id: true, key: true, modeKey: true, listingValidityDays: true },
    });
    const categoryByKey = new Map(dbCategories.map((c) => [c.key, c]));

    // 2. Upsert 4 non-login showcase seller User rows + Verification badges (ZERO tokens/OTP/keys!)
    const now = Date.now();
    for (const seller of SHOWCASE_SELLERS) {
      const homeLoc = localityBySlug.get(seller.homeLocalitySlug);
      const userData = {
        phoneE164: seller.phoneE164,
        email: seller.email,
        displayName: seller.displayName,
        bio: seller.bio,
        role: 'USER' as const,
        status: 'ACTIVE' as const,
        language: seller.language,
        preferredModeKey: 'all',
        homeLocalityId: homeLoc?.id ?? null,
        isDealer: false,
        quotaTier: 'FREE' as const,
        phoneVerified: true,
        emailVerified: true,
        govtIdVerified: seller.govtIdVerified,
        ratingAvg: seller.ratingAvg,
        ratingCount: seller.ratingCount,
        soldCount: seller.soldCount,
        responseTimeMedianS: 420,
        responseRatePct: 96,
        trustScore: seller.trustScore,
      };

      await db.user.upsert({
        where: { id: seller.id },
        create: { id: seller.id, ...userData },
        update: userData,
      });

      const verifications: Array<{
        readonly key: string;
        readonly type: 'PHONE' | 'EMAIL' | 'GOVT_ID';
        readonly maskedTarget: string;
      }> = [
        {
          key: `staging_verif:${seller.id}:PHONE`,
          type: 'PHONE',
          maskedTarget: `+91 ******000${seller.phoneE164.slice(-1)}`,
        },
        {
          key: `staging_verif:${seller.id}:EMAIL`,
          type: 'EMAIL',
          maskedTarget: 's***@invalid.sellox.local',
        },
      ];
      if (seller.govtIdVerified) {
        verifications.push({
          key: `staging_verif:${seller.id}:GOVT_ID`,
          type: 'GOVT_ID',
          maskedTarget: 'KYC-VERIFIED',
        });
      }

      for (const v of verifications) {
        const verifId = seedUuid(v.key);
        await db.verification.upsert({
          where: { id: verifId },
          create: {
            id: verifId,
            userId: seller.id,
            type: v.type,
            status: 'VERIFIED',
            maskedTarget: v.maskedTarget,
            verifiedAt: new Date(now - 30 * DAY_MS),
          },
          update: {
            status: 'VERIFIED',
            maskedTarget: v.maskedTarget,
          },
        });
      }
    }

    // 3. Precompute peer groups across showcase SALE listings for accurate IQR verdicts
    const salePricesByCategory = new Map<string, Array<{ listingId: string; priceInr: number }>>();
    const listingIdByKey = new Map<string, string>();
    for (const item of SHOWCASE_LISTINGS) {
      const id = seedUuid(`staging_showcase_listing:${item.key}`);
      listingIdByKey.set(item.key, id);
      if (item.listingType === 'SALE' && item.priceInr > 0) {
        const list = salePricesByCategory.get(item.categoryKey) ?? [];
        list.push({ listingId: id, priceInr: item.priceInr });
        salePricesByCategory.set(item.categoryKey, list);
      }
    }

    const existingCodesRows = await db.$queryRaw<Array<{ id: string; public_code: string }>>`
      SELECT id::text AS id, public_code FROM public.listings`;
    const existingCodeById = new Map(existingCodesRows.map((r) => [r.id, r.public_code]));
    const usedCodes = new Set(existingCodesRows.map((r) => r.public_code));

    let exactPolygons = 0;
    let approximatePolygons = 0;

    // 4. Upsert all 60 showcase listings, media, embeddings, price history, and valuations
    const showcasePhotos = loadShowcasePhotos();
    for (let idx = 0; idx < SHOWCASE_LISTINGS.length; idx += 1) {
      const item = SHOWCASE_LISTINGS[idx]!;
      const listingId = listingIdByKey.get(item.key)!;
      const seller = SHOWCASE_SELLERS[item.sellerIndex]!;

      const cat = categoryByKey.get(item.categoryKey);
      if (!cat) {
        throw new Error(`Missing category '${item.categoryKey}' in database`);
      }
      const loc = localityBySlug.get(item.localitySlug);
      if (!loc) {
        throw new Error(`Missing locality '${item.localitySlug}' in database`);
      }

      if (item.modeKey === 'free' && (item.listingType !== 'GIVEAWAY' || item.priceInr !== 0)) {
        throw new Error(`Free listing '${item.key}' must be GIVEAWAY at 0 INR`);
      }
      if (item.modeKey === 'pets') {
        const ageWeeks = Number(item.attributes.age_weeks ?? 0);
        if (!Number.isFinite(ageWeeks) || ageWeeks < 8) {
          throw new Error(`Pet listing '${item.key}' must have age_weeks >= 8`);
        }
      }

      let publicCode = existingCodeById.get(listingId);
      if (!publicCode) {
        const seedKey = `staging_showcase:${item.key}`;
        let attempt = 0;
        do {
          publicCode = generateDeterministicPublicCode(seedKey, attempt);
          attempt += 1;
        } while (usedCodes.has(publicCode));
        usedCodes.add(publicCode);
      }

      const exactLat = Number((loc.lat + item.latOffset).toFixed(6));
      const exactLng = Number((loc.lng + item.lngOffset).toFixed(6));
      const fuzzEpoch = 0;
      const pub =
        item.locationPrecision === 'EXACT'
          ? { publicLat: exactLat, publicLng: exactLng }
          : computeFuzzedLocation(exactLat, exactLng, listingId, secret, fuzzEpoch);

      let boundaryWkt: string | null = null;
      if (item.polygonHalfDeg) {
        const geoJson = buildPlotPolygonGeoJson(
          exactLat,
          exactLng,
          item.polygonHalfDeg[0],
          item.polygonHalfDeg[1],
          item.chamferPolygon ?? false,
        );
        boundaryWkt = polygonWkt(geoJson);
        if (item.locationPrecision === 'EXACT') {
          exactPolygons += 1;
        } else {
          approximatePolygons += 1;
        }
      }

      // Compute IQR verdict when >= 5 peers exist in category
      const categoryPeers = salePricesByCategory.get(item.categoryKey) ?? [];
      let priceVerdict: PriceVerdict = 'UNKNOWN';
      let p25Inr: number | null = null;
      let medianInr: number | null = null;
      let p75Inr: number | null = null;

      if (item.listingType === 'SALE' && item.priceInr > 0 && categoryPeers.length >= 5) {
        const sortedPrices = categoryPeers.map((p) => p.priceInr).sort((a, b) => a - b);
        p25Inr = computeContinuousPercentile(sortedPrices, 0.25);
        medianInr = computeContinuousPercentile(sortedPrices, 0.5);
        p75Inr = computeContinuousPercentile(sortedPrices, 0.75);
        priceVerdict = item.priceInr <= p25Inr ? 'GOOD' : item.priceInr <= p75Inr ? 'FAIR' : 'HIGH';
      }

      const publishedDaysAgo = 1 + (idx % 14);
      const publishedAt = new Date(now - publishedDaysAgo * DAY_MS);
      const expiresAt = new Date(publishedAt.getTime() + cat.listingValidityDays * DAY_MS);
      const negotiable = item.listingType !== 'GIVEAWAY' && idx % 4 !== 3;
      const openToExchange = item.listingType === 'SALE' && idx % 6 === 0;
      const viewsCount = 24 + ((idx * 11) % 165);
      const savesCount = 3 + (idx % 19);
      const attrsJson = JSON.stringify(item.attributes);

      await db.$executeRaw`
        INSERT INTO public.listings (
          id, public_code, seller_id, mode_key, category_id, category_key,
          locality_id, locality_name, district, listing_type, status,
          title, description, language, price_inr, negotiable, open_to_exchange,
          condition, attributes, location, public_location, location_precision,
          public_lat, public_lng, fuzz_epoch, boundary,
          price_verdict, risk_score, risk_level, views_count, saves_count,
          published_at, expires_at, sold_at, reserved_until, deleted_at
        ) VALUES (
          ${listingId}::uuid,
          ${publicCode},
          ${seller.id}::uuid,
          ${item.modeKey},
          ${cat.id}::uuid,
          ${item.categoryKey},
          ${loc.id}::uuid,
          ${loc.name_en},
          ${loc.district},
          ${item.listingType}::"ListingType",
          'ACTIVE'::"ListingStatus",
          ${item.title},
          ${item.description},
          ${item.language}::"Language",
          ${item.priceInr},
          ${negotiable},
          ${openToExchange},
          ${item.condition}::"ItemCondition",
          ${attrsJson}::jsonb,
          ST_GeogFromText(${pointWkt(exactLat, exactLng)}),
          ST_GeogFromText(${pointWkt(pub.publicLat, pub.publicLng)}),
          ${item.locationPrecision}::"LocationPrecision",
          ${pub.publicLat},
          ${pub.publicLng},
          ${fuzzEpoch},
          CASE WHEN ${boundaryWkt}::text IS NULL THEN NULL ELSE ST_GeogFromText(${boundaryWkt}::text) END,
          ${priceVerdict}::"PriceVerdict",
          ${idx % 9},
          'LOW'::"RiskLevel",
          ${viewsCount},
          ${savesCount},
          ${publishedAt},
          ${expiresAt},
          NULL,
          NULL,
          NULL
        )
        ON CONFLICT (id) DO UPDATE SET
          seller_id = EXCLUDED.seller_id,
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
          negotiable = EXCLUDED.negotiable,
          open_to_exchange = EXCLUDED.open_to_exchange,
          condition = EXCLUDED.condition,
          attributes = EXCLUDED.attributes,
          location = EXCLUDED.location,
          public_location = EXCLUDED.public_location,
          location_precision = EXCLUDED.location_precision,
          public_lat = EXCLUDED.public_lat,
          public_lng = EXCLUDED.public_lng,
          fuzz_epoch = EXCLUDED.fuzz_epoch,
          boundary = EXCLUDED.boundary,
          price_verdict = EXCLUDED.price_verdict,
          published_at = EXCLUDED.published_at,
          expires_at = EXCLUDED.expires_at,
          deleted_at = NULL,
          updated_at = NOW()`;

      // Media rows: crisp `https://placehold.co/` PNG URLs + signed 64-bit pHash (`0x5354` = "ST")
      const labels = item.mediaLabels.filter((lbl): lbl is string => Boolean(lbl));
      for (let mIdx = 0; mIdx < labels.length; mIdx += 1) {
        const label = labels[mIdx]!;
        const mediaId = seedUuid(`staging_showcase_media:${item.key}:${String(mIdx)}`);
        // Real photos when published for this slot, text placeholders otherwise.
        const photo: ShowcasePhoto | undefined = showcasePhotos.get(
          showcasePhotoKey(item.key, mIdx),
        );
        const urls = photo ?? buildPlaceholdUrls(item.modeKey, label);
        const unsignedPhash =
          0x5354_0000_0000_0000n | (BigInt(idx + 1) << 16n) | BigInt((mIdx + 1) * 269);
        const phash = photo ? BigInt(photo.phash) : BigInt.asIntN(64, unsignedPhash);
        const objectKeyRaw = `staging-showcase/${item.modeKey}/${listingId}/${String(mIdx)}.png`;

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
            ${objectKeyRaw},
            ${urls.urlThumb},
            ${urls.urlCard},
            ${urls.urlFull},
            ${photo ? 'image/webp' : 'image/png'},
            ${photo?.sizeBytes ?? 92_000 + mIdx * 14_000},
            ${photo?.width ?? 1200},
            ${photo?.height ?? 900},
            ${phash}::bigint,
            ${photo ? false : mIdx === 0},
            ${photo?.blurhash ?? BLURHASH}
          )
          ON CONFLICT (id) DO UPDATE SET
            sort_order = EXCLUDED.sort_order,
            url_thumb = EXCLUDED.url_thumb,
            url_card = EXCLUDED.url_card,
            url_full = EXCLUDED.url_full,
            mime_type = EXCLUDED.mime_type,
            size_bytes = EXCLUDED.size_bytes,
            width = EXCLUDED.width,
            height = EXCLUDED.height,
            taken_in_app = EXCLUDED.taken_in_app,
            phash = EXCLUDED.phash,
            blurhash = EXCLUDED.blurhash,
            status = 'READY'::"MediaStatus",
            updated_at = NOW()`;
      }

      // 768-dim unit-norm embedding for Hybrid RRF Search
      const vec = vectorLiteral(buildEmbedding(item.categoryKey, 30_000 + idx));
      await db.$executeRaw`
        INSERT INTO public.listing_embeddings (listing_id, model_name, text_vec, text_hash)
        VALUES (
          ${listingId}::uuid,
          'text-embedding-004',
          ${vec}::vector,
          ${`staging-showcase-${item.key}`}
        )
        ON CONFLICT (listing_id) DO UPDATE SET
          text_vec = EXCLUDED.text_vec,
          text_hash = EXCLUDED.text_hash,
          updated_at = NOW()`;

      // Price history row(s) for price-drop & valuation trend display
      if (item.previousPriceInr !== undefined && item.previousPriceInr > 0) {
        const histId = seedUuid(`staging_showcase_price_hist:${item.key}:drop`);
        const changedAt = new Date(publishedAt.getTime() + 12 * 3_600_000);
        await db.listingPriceHistory.upsert({
          where: { id: histId },
          create: {
            id: histId,
            listingId,
            oldPriceInr: item.previousPriceInr,
            newPriceInr: item.priceInr,
            changedById: seller.id,
            source: 'SELLER',
            changedAt,
          },
          update: {
            oldPriceInr: item.previousPriceInr,
            newPriceInr: item.priceInr,
            changedAt,
          },
        });
      }

      // Precomputed PriceValuation row for peer-rich categories (`real_estate.land`, `motors.car`, `gadgets.mobile`)
      if (p25Inr !== null && medianInr !== null && p75Inr !== null) {
        const peerIds = categoryPeers
          .filter((p) => p.listingId !== listingId)
          .slice(0, 8)
          .map((p) => p.listingId);
        const explanationEn = `Compared against ${String(categoryPeers.length)} active peers in ${item.categoryKey} (IQR ₹${p25Inr.toLocaleString('en-IN')} – ₹${p75Inr.toLocaleString('en-IN')}).`;
        const explanationMl = `${item.categoryKey} വിഭാഗത്തിലെ ${String(categoryPeers.length)} സമാന ലിസ്റ്റിംഗുകളുമായി താരതമ്യം ചെയ്ത വില നിലവാരം.`;

        await db.priceValuation.upsert({
          where: { listingId },
          create: {
            listingId,
            verdict: priceVerdict,
            p25Inr,
            medianInr,
            p75Inr,
            sampleSize: categoryPeers.length,
            radiusUsedM: 15_000,
            peerListingIds: peerIds,
            explanationEn,
            explanationMl,
            methodVersion: 'iqr_v1',
          },
          update: {
            verdict: priceVerdict,
            p25Inr,
            medianInr,
            p75Inr,
            sampleSize: categoryPeers.length,
            peerListingIds: peerIds,
            explanationEn,
            explanationMl,
          },
        });
      }
    }

    // 5. Post-seed security & coverage verification
    const showcaseSellerIds = SHOWCASE_SELLERS.map((s) => s.id);
    const showcaseListingIds = Array.from(listingIdByKey.values());

    const securityAudit = await db.$queryRaw<
      Array<{
        api_tokens: bigint;
        public_api_keys: bigint;
        mcp_clients: bigint;
        otp_challenges: bigint;
        refresh_tokens: bigint;
        auth_identities: bigint;
      }>
    >`
      SELECT
        (SELECT COUNT(*) FROM public.api_tokens WHERE user_id = ANY(${showcaseSellerIds}::uuid[])) AS api_tokens,
        (SELECT COUNT(*) FROM public.public_api_keys WHERE owner_user_id = ANY(${showcaseSellerIds}::uuid[])) AS public_api_keys,
        (SELECT COUNT(*) FROM public.mcp_clients WHERE owner_user_id = ANY(${showcaseSellerIds}::uuid[])) AS mcp_clients,
        (SELECT COUNT(*) FROM public.otp_challenges WHERE user_id = ANY(${showcaseSellerIds}::uuid[]) OR phone_e164 LIKE '+91000000000%') AS otp_challenges,
        (SELECT COUNT(*) FROM public.refresh_tokens WHERE user_id = ANY(${showcaseSellerIds}::uuid[])) AS refresh_tokens,
        (SELECT COUNT(*) FROM public.auth_identities WHERE user_id = ANY(${showcaseSellerIds}::uuid[])) AS auth_identities`;

    const sec = securityAudit[0];
    const tokenLeakCount =
      Number(sec?.api_tokens ?? 0n) +
      Number(sec?.public_api_keys ?? 0n) +
      Number(sec?.mcp_clients ?? 0n) +
      Number(sec?.otp_challenges ?? 0n) +
      Number(sec?.refresh_tokens ?? 0n) +
      Number(sec?.auth_identities ?? 0n);

    if (tokenLeakCount !== 0) {
      throw new Error(
        `SECURITY VIOLATION: expected 0 token/auth rows on showcase sellers, found ${String(tokenLeakCount)}`,
      );
    }

    const catalogAudit = await db.$queryRaw<
      Array<{
        active_listings: bigint;
        distinct_modes: bigint;
        distinct_districts: bigint;
        polygons_total: bigint;
        polygons_exact: bigint;
        polygons_approx: bigint;
      }>
    >`
      SELECT
        COUNT(*) FILTER (WHERE status = 'ACTIVE' AND deleted_at IS NULL) AS active_listings,
        COUNT(DISTINCT mode_key) AS distinct_modes,
        COUNT(DISTINCT district) AS distinct_districts,
        COUNT(*) FILTER (WHERE boundary IS NOT NULL) AS polygons_total,
        COUNT(*) FILTER (WHERE boundary IS NOT NULL AND location_precision = 'EXACT') AS polygons_exact,
        COUNT(*) FILTER (WHERE boundary IS NOT NULL AND location_precision = 'APPROXIMATE') AS polygons_approx
      FROM public.listings
      WHERE id = ANY(${showcaseListingIds}::uuid[])`;

    const catRow = catalogAudit[0];
    const summary: SeedStagingCatalogSummary = {
      showcaseSellers: SHOWCASE_SELLERS.length,
      showcaseListings: Number(catRow?.active_listings ?? 0n),
      exactPolygons: Number(catRow?.polygons_exact ?? 0n),
      approximatePolygons: Number(catRow?.polygons_approx ?? 0n),
      modesCovered: Number(catRow?.distinct_modes ?? 0n),
      citiesCovered: Number(catRow?.distinct_districts ?? 0n),
      tokenLeakCount,
    };

    console.log(
      `[seed_staging_catalog] done: sellers=${String(summary.showcaseSellers)} active_listings=${String(summary.showcaseListings)} modes=${String(summary.modesCovered)} cities=${String(summary.citiesCovered)} polygons_exact=${String(summary.exactPolygons)} polygons_approx=${String(summary.approximatePolygons)} token_rows=${String(summary.tokenLeakCount)} (expected exact=${String(exactPolygons)} approx=${String(approximatePolygons)})`,
    );

    return summary;
  } finally {
    if (!existingClient) {
      await db.$disconnect();
    }
  }
}

const isDirectExecution =
  typeof process.argv[1] === 'string' && process.argv[1].endsWith('seed_staging_catalog.ts');

if (isDirectExecution) {
  runSeedStagingCatalog().catch((err: unknown) => {
    console.error('[seed_staging_catalog] failed:', err);
    process.exit(1);
  });
}
