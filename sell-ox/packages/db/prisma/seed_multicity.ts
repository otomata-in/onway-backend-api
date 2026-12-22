/**
 * Sell-Ox Phase 4 Multi-City Kerala & South India Expansion Seed Runner (`P4-DB-01`, `01 §3`, `01 §5`).
 *
 * Strictly additive & idempotent (preserves all existing >= 1,075 Thiruvananthapuram + Kochi
 * users, localities, safe-meet spots, categories, and listings):
 * 1. Upserts 12 active Phase 4 (`is_service_active = true`, `launch_phase = 4`) localities across:
 *    - Kozhikode (`Cyberpark Kozhikode`, `Mavoor Road`, `Nadakkavu`, `Feroke`)
 *    - Thrissur (`Swaraj Round`, `Punkunnam`, `Ollur`, `Guruvayur`)
 *    - Coimbatore & Bengaluru South India corridor (`RS Puram Coimbatore`, `Peelamedu`,
 *      `Indiranagar Bengaluru`, `HSR Layout`)
 * 2. Upserts verified `SafeMeetSpot` rows in Kozhikode & Thrissur (plus Coimbatore & Bengaluru
 *    corridor transit/techpark/mall/police-aid hubs).
 * 3. Upserts 144 (`>= 120`) `ACTIVE` multi-city bilingual (`~75% en`, `~25% ml`) listings across
 *    all 10 concrete modes (including `pets` strictly `>= 8 weeks` legal domestic species, and
 *    `free` strictly `GIVEAWAY` at `price_inr = 0`) with `computeFuzzedLocation`, 3 `READY`
 *    `listing_media` rows, and 768-dim `listing_embeddings`.
 */
import {
  Prisma,
  PrismaClient,
  type ItemCondition,
  type ListingType,
  type LocationPrecision,
} from '@prisma/client';
import { computeFuzzedLocation } from '../src/utils/fuzz.js';
import { generateDeterministicPublicCode } from '../src/utils/publicCode.js';
import { SEED_CATEGORIES, SEED_MODES } from './seed_data/categories.js';
import { buildEmbedding } from './seed_data/listings.js';
import {
  buildCcwPolygonGeoJson,
  createMulberry32,
  seedUuid,
} from './seed_data/localities.js';
import { SEED_USERS } from './seed_data/users.js';
import { PHASE3_SEED_CATEGORIES } from './seed_kochi.js';

const DEV_FALLBACK_FUZZ_SECRET = 'sellox-dev-only-location-fuzz-secret-0123456789';
const MULTICITY_PRNG_SEED = 0x50344d43; // "P4MC"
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
// 1. PHASE 4 MULTI-CITY KERALA & SOUTH INDIA LOCALITIES (12 localities)
// ============================================================================

export interface MultiCityLocalitySeedDef {
  readonly id: string;
  readonly slug: string;
  readonly nameEn: string;
  readonly nameMl: string;
  readonly aliases: readonly string[];
  readonly district: 'Kozhikode' | 'Thrissur' | 'Coimbatore' | 'Bengaluru';
  readonly state: 'Kerala' | 'Tamil Nadu' | 'Karnataka';
  readonly registrationState: 'KL' | 'TN' | 'KA';
  readonly pincode: string;
  readonly lat: number;
  readonly lng: number;
  readonly defaultRadiusM: number;
  readonly popularityRank: number;
  readonly polygonGeoJson: string;
}

const RAW_MULTICITY_LOCALITIES: ReadonlyArray<Omit<MultiCityLocalitySeedDef, 'id'>> = [
  // Kozhikode (Kerala)
  {
    slug: 'cyberpark-kozhikode',
    nameEn: 'Cyberpark Kozhikode',
    nameMl: 'സൈബർപാർക്ക് കോഴിക്കോട്',
    aliases: ['UL CyberPark', 'Govt Cyberpark', 'Palazhi', 'Hilite City', 'Calicut Cyberpark', 'kkd-cyberpark'],
    district: 'Kozhikode',
    state: 'Kerala',
    registrationState: 'KL',
    pincode: '673016',
    lat: 11.2476,
    lng: 75.8341,
    defaultRadiusM: 3500,
    popularityRank: 40,
    polygonGeoJson: makeNeighborhoodBoxGeoJson(11.2476, 75.8341, 0.018, 0.018),
  },
  {
    slug: 'mavoor-road',
    nameEn: 'Mavoor Road',
    nameMl: 'മാവൂർ റോഡ്',
    aliases: ['Mavoor Rd', 'Arayidathupalam', 'Focus Mall Calicut', 'KSRTC Kozhikode', 'Calicut City', 'kkd-mavoor-road'],
    district: 'Kozhikode',
    state: 'Kerala',
    registrationState: 'KL',
    pincode: '673004',
    lat: 11.2588,
    lng: 75.7865,
    defaultRadiusM: 3000,
    popularityRank: 41,
    polygonGeoJson: makeNeighborhoodBoxGeoJson(11.2588, 75.7865, 0.015, 0.015),
  },
  {
    slug: 'nadakkavu',
    nameEn: 'Nadakkavu',
    nameMl: 'നടക്കാവ്',
    aliases: ['West Nadakkavu', 'East Nadakkavu', 'Bilathikulam', 'Eranhipalam', 'Calicut Nadakkavu', 'kkd-nadakkavu'],
    district: 'Kozhikode',
    state: 'Kerala',
    registrationState: 'KL',
    pincode: '673011',
    lat: 11.2721,
    lng: 75.7765,
    defaultRadiusM: 2800,
    popularityRank: 42,
    polygonGeoJson: makeNeighborhoodBoxGeoJson(11.2721, 75.7795, 0.014, 0.012),
  },
  {
    slug: 'feroke',
    nameEn: 'Feroke',
    nameMl: 'ഫറോക്ക്',
    aliases: ['Farook', 'Feroke Chungam', 'Ramanattukara', 'Cheruvannur', 'Meenchanda', 'kkd-feroke'],
    district: 'Kozhikode',
    state: 'Kerala',
    registrationState: 'KL',
    pincode: '673631',
    lat: 11.1833,
    lng: 75.8336,
    defaultRadiusM: 4000,
    popularityRank: 43,
    polygonGeoJson: makeNeighborhoodBoxGeoJson(11.1833, 75.8336, 0.018, 0.018),
  },
  // Thrissur (Kerala)
  {
    slug: 'swaraj-round',
    nameEn: 'Swaraj Round',
    nameMl: 'സ്വരാജ് റൗണ്ട്',
    aliases: ['Thrissur Round', 'Vadakkumnathan', 'MG Road Thrissur', 'East Fort Thrissur', 'Trichur Round', 'tcr-swaraj-round'],
    district: 'Thrissur',
    state: 'Kerala',
    registrationState: 'KL',
    pincode: '680001',
    lat: 10.5276,
    lng: 76.2144,
    defaultRadiusM: 3000,
    popularityRank: 44,
    polygonGeoJson: makeNeighborhoodBoxGeoJson(10.5276, 76.2144, 0.015, 0.015),
  },
  {
    slug: 'punkunnam',
    nameEn: 'Punkunnam',
    nameMl: 'പൂങ്കുന്നം',
    aliases: ['Poonkunnam', 'Ayyanthole', 'Patturaikkal', 'Puzhakkal', 'Sobha City Thrissur', 'tcr-punkunnam'],
    district: 'Thrissur',
    state: 'Kerala',
    registrationState: 'KL',
    pincode: '680002',
    lat: 10.5398,
    lng: 76.2016,
    defaultRadiusM: 3000,
    popularityRank: 45,
    polygonGeoJson: makeNeighborhoodBoxGeoJson(10.5398, 76.2016, 0.015, 0.015),
  },
  {
    slug: 'ollur',
    nameEn: 'Ollur',
    nameMl: 'ഒല്ലൂർ',
    aliases: ['Kuttanellur', 'Mannuthy Bypass', 'Edakkunni', 'Ollur Industrial Estate', 'tcr-ollur'],
    district: 'Thrissur',
    state: 'Kerala',
    registrationState: 'KL',
    pincode: '680306',
    lat: 10.4789,
    lng: 76.2348,
    defaultRadiusM: 3500,
    popularityRank: 46,
    polygonGeoJson: makeNeighborhoodBoxGeoJson(10.4789, 76.2348, 0.017, 0.017),
  },
  {
    slug: 'guruvayur',
    nameEn: 'Guruvayur',
    nameMl: 'ഗുരുവായൂർ',
    aliases: ['Guruvayoor', 'East Nada', 'Mammiyoor', 'Chavakkad', 'Kunnamkulam Corridor', 'tcr-guruvayur'],
    district: 'Thrissur',
    state: 'Kerala',
    registrationState: 'KL',
    pincode: '680101',
    lat: 10.5946,
    lng: 76.0411,
    defaultRadiusM: 3500,
    popularityRank: 47,
    polygonGeoJson: makeNeighborhoodBoxGeoJson(10.5946, 76.0411, 0.017, 0.017),
  },
  // Coimbatore & Bengaluru South India Corridor
  {
    slug: 'rs-puram-coimbatore',
    nameEn: 'RS Puram Coimbatore',
    nameMl: 'ആർ.എസ്. പുരം കോയമ്പത്തൂർ',
    aliases: ['RS Puram', 'R.S. Puram', 'DB Road Coimbatore', 'Brookefields', 'Gandhipuram', 'cbe-rs-puram'],
    district: 'Coimbatore',
    state: 'Tamil Nadu',
    registrationState: 'TN',
    pincode: '641002',
    lat: 11.0085,
    lng: 76.9516,
    defaultRadiusM: 3500,
    popularityRank: 50,
    polygonGeoJson: makeNeighborhoodBoxGeoJson(11.0085, 76.9516, 0.018, 0.018),
  },
  {
    slug: 'peelamedu',
    nameEn: 'Peelamedu',
    nameMl: 'പീലമേട്',
    aliases: ['Peelamedu Coimbatore', 'TIDEL Park Coimbatore', 'Avinashi Road', 'PSG Tech', 'Saravanampatti Corridor', 'cbe-peelamedu'],
    district: 'Coimbatore',
    state: 'Tamil Nadu',
    registrationState: 'TN',
    pincode: '641004',
    lat: 11.0283,
    lng: 77.0028,
    defaultRadiusM: 4000,
    popularityRank: 51,
    polygonGeoJson: makeNeighborhoodBoxGeoJson(11.0283, 77.0028, 0.02, 0.02),
  },
  {
    slug: 'indiranagar-bengaluru',
    nameEn: 'Indiranagar Bengaluru',
    nameMl: 'ഇന്ദിരാനഗർ ബെംഗളൂരു',
    aliases: ['Indiranagar', '100 Feet Road Indiranagar', 'CMH Road', 'Domlur', 'Bangalore Indiranagar', 'Bengaluru Urban', 'blr-indiranagar'],
    district: 'Bengaluru',
    state: 'Karnataka',
    registrationState: 'KA',
    pincode: '560038',
    lat: 12.9784,
    lng: 77.6408,
    defaultRadiusM: 3500,
    popularityRank: 52,
    polygonGeoJson: makeNeighborhoodBoxGeoJson(12.9784, 77.6408, 0.018, 0.018),
  },
  {
    slug: 'hsr-layout',
    nameEn: 'HSR Layout',
    nameMl: 'എച്ച്.എസ്.ആർ ലേഔട്ട്',
    aliases: ['HSR Layout Bengaluru', 'HSR Sector 1', 'HSR 27th Main', 'Koramangala HSR', 'Bangalore HSR', 'Bengaluru Urban', 'blr-hsr-layout'],
    district: 'Bengaluru',
    state: 'Karnataka',
    registrationState: 'KA',
    pincode: '560102',
    lat: 12.9121,
    lng: 77.6446,
    defaultRadiusM: 3500,
    popularityRank: 53,
    polygonGeoJson: makeNeighborhoodBoxGeoJson(12.9121, 77.6446, 0.018, 0.018),
  },
];

export const MULTICITY_SEED_LOCALITIES: readonly MultiCityLocalitySeedDef[] =
  RAW_MULTICITY_LOCALITIES.map((loc) => ({
    ...loc,
    id: seedUuid(`locality:${loc.slug}`),
  }));

// ============================================================================
// 2. PHASE 4 VERIFIED SAFE MEET SPOTS (KOZHIKODE, THRISSUR & CORRIDOR)
// ============================================================================

export interface Phase4SafeMeetSpotSeedDef {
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

const RAW_PHASE4_SAFE_MEET_SPOTS: ReadonlyArray<Omit<Phase4SafeMeetSpotSeedDef, 'id'>> = [
  // Kozhikode SafeMeetSpots
  {
    slug: 'cyberpark-kozhikode-main-gate',
    localitySlug: 'cyberpark-kozhikode',
    nameEn: 'Govt Cyberpark & UL CyberPark Main Security Gate, Kozhikode',
    nameMl: 'സൈബർപാർക്ക് മെയിൻ സെക്യൂരിറ്റി ഗേറ്റ്, കോഴിക്കോട്',
    spotType: 'TECHPARK_GATE',
    address: 'Cyberpark Park Rd Visitor Security Plaza, Nellikode / Palazhi, Kozhikode 673016',
    lat: 11.2481,
    lng: 75.8344,
    hasCctv: true,
    is24Hours: true,
  },
  {
    slug: 'hilite-mall-kozhikode-atrium',
    localitySlug: 'cyberpark-kozhikode',
    nameEn: 'HiLITE Mall Ground Atrium, Palazhi Bypass, Kozhikode',
    nameMl: 'ഹൈലൈറ്റ് മാൾ ഗ്രൗണ്ട് ഏട്രിയം, കോഴിക്കോട്',
    spotType: 'MALL',
    address: 'NH-66 Thondayad-Palazhi Bypass, HiLITE City, Kozhikode 673014',
    lat: 11.2488,
    lng: 75.8332,
    hasCctv: true,
    is24Hours: false,
  },
  {
    slug: 'mavoor-road-ksrtc-police-aid',
    localitySlug: 'mavoor-road',
    nameEn: 'Mavoor Road KSRTC Terminal Police Aid Post, Kozhikode',
    nameMl: 'മാവൂർ റോഡ് കെ.എസ്.ആർ.ടി.സി പോലീസ് എയ്ഡ് പോസ്റ്റ്, കോഴിക്കോട്',
    spotType: 'POLICE_AID',
    address: 'Mavoor Rd KSRTC Bus Terminal Forecourt Police Booth, Kozhikode 673001',
    lat: 11.2584,
    lng: 75.7814,
    hasCctv: true,
    is24Hours: true,
  },
  {
    slug: 'nadakkavu-traffic-police-aid',
    localitySlug: 'nadakkavu',
    nameEn: 'West Nadakkavu Police Station Public Aid Plaza, Kozhikode',
    nameMl: 'നടക്കാവ് പോലീസ് എയ്ഡ് പോസ്റ്റ്, കോഴിക്കോട്',
    spotType: 'POLICE_AID',
    address: 'Kannur Rd, West Nadakkavu Junction Police Aid Booth, Kozhikode 673011',
    lat: 11.2715,
    lng: 75.7758,
    hasCctv: true,
    is24Hours: true,
  },
  // Thrissur SafeMeetSpots
  {
    slug: 'swaraj-round-north-police-aid',
    localitySlug: 'swaraj-round',
    nameEn: 'Swaraj Round North Nada Police Aid Post, Thrissur',
    nameMl: 'സ്വരാജ് റൗണ്ട് നോർത്ത് നട പോലീസ് എയ്ഡ് പോസ്റ്റ്, തൃശ്ശൂർ',
    spotType: 'POLICE_AID',
    address: 'Swaraj Round North / Palace Rd Junction Police Aid Booth, Thrissur 680001',
    lat: 10.5284,
    lng: 76.2148,
    hasCctv: true,
    is24Hours: true,
  },
  {
    slug: 'sobha-city-mall-thrissur-atrium',
    localitySlug: 'punkunnam',
    nameEn: 'Sobha City Mall Ground Atrium, Punkunnam-Puzhakkal, Thrissur',
    nameMl: 'ശോഭ സിറ്റി മാൾ ഗ്രൗണ്ട് ഏട്രിയം, തൃശ്ശൂർ',
    spotType: 'MALL',
    address: 'Thrissur-Kunnamkulam Rd, Puzhakkal / Punkunnam Corridor, Thrissur 680553',
    lat: 10.5512,
    lng: 76.1835,
    hasCctv: true,
    is24Hours: false,
  },
  {
    slug: 'ollur-junction-police-aid',
    localitySlug: 'ollur',
    nameEn: 'Ollur Center Traffic Police Aid Post, Thrissur',
    nameMl: 'ഒല്ലൂർ ജംഗ്ഷൻ പോലീസ് എയ്ഡ് പോസ്റ്റ്, തൃശ്ശൂർ',
    spotType: 'POLICE_AID',
    address: 'Ollur Main Rd / Kuttanellur Link Police Aid Booth, Thrissur 680306',
    lat: 10.4792,
    lng: 76.2352,
    hasCctv: true,
    is24Hours: true,
  },
  {
    slug: 'guruvayur-east-nada-police-aid',
    localitySlug: 'guruvayur',
    nameEn: 'Guruvayur East Nada Pilgrim Police Aid Post',
    nameMl: 'ഗുരുവായൂർ കിഴക്കേ നട പോലീസ് എയ്ഡ് പോസ്റ്റ്',
    spotType: 'POLICE_AID',
    address: 'East Nada Pedestrian Plaza Police Aid Booth, Guruvayur, Thrissur 680101',
    lat: 10.5948,
    lng: 76.0415,
    hasCctv: true,
    is24Hours: true,
  },
  // Coimbatore & Bengaluru Corridor SafeMeetSpots
  {
    slug: 'brookefields-mall-rs-puram-atrium',
    localitySlug: 'rs-puram-coimbatore',
    nameEn: 'Brookefields Mall Main Atrium, RS Puram, Coimbatore',
    nameMl: 'ബ്രൂക്ക്ഫീൽഡ്സ് മാൾ ഏട്രിയം, ആർ.എസ്. പുരം, കോയമ്പത്തൂർ',
    spotType: 'MALL',
    address: '67-71 Dr Krishnasamy Mudaliyar Rd, RS Puram, Coimbatore, Tamil Nadu 641001',
    lat: 11.0089,
    lng: 76.9592,
    hasCctv: true,
    is24Hours: false,
  },
  {
    slug: 'tidel-park-peelamedu-main-gate',
    localitySlug: 'peelamedu',
    nameEn: 'TIDEL Park Coimbatore Main Security Gate, Peelamedu',
    nameMl: 'ടൈഡൽ പാർക്ക് മെയിൻ ഗേറ്റ്, പീലമേട്, കോയമ്പത്തൂർ',
    spotType: 'TECHPARK_GATE',
    address: 'ELCOT SEZ, Aerodrome Post, Peelamedu, Coimbatore, Tamil Nadu 641014',
    lat: 11.0286,
    lng: 77.0221,
    hasCctv: true,
    is24Hours: true,
  },
  {
    slug: 'indiranagar-metro-concourse-blr',
    localitySlug: 'indiranagar-bengaluru',
    nameEn: 'Indiranagar Namma Metro Station Concourse, Bengaluru',
    nameMl: 'ഇന്ദിരാനഗർ നമ്മ മെട്രോ സ്റ്റേഷൻ, ബെംഗളൂരു',
    spotType: 'METRO',
    address: 'CMH Rd & 100 Feet Rd Junction, BMRCL Indiranagar Concourse, Bengaluru 560038',
    lat: 12.9783,
    lng: 77.6386,
    hasCctv: true,
    is24Hours: false,
  },
  {
    slug: 'hsr-layout-bda-police-aid-blr',
    localitySlug: 'hsr-layout',
    nameEn: 'HSR Layout BDA Complex Police Aid Booth, Bengaluru',
    nameMl: 'എച്ച്.എസ്.ആർ ലേഔട്ട് ബി.ഡി.എ കോംപ്ലക്സ് പോലീസ് എയ്ഡ് ബൂത്ത്',
    spotType: 'POLICE_AID',
    address: '14th Main Rd, Sector 6 BDA Shopping Complex Plaza, HSR Layout, Bengaluru 560102',
    lat: 12.9136,
    lng: 77.6381,
    hasCctv: true,
    is24Hours: true,
  },
];

export const PHASE4_SAFE_MEET_SPOTS: readonly Phase4SafeMeetSpotSeedDef[] =
  RAW_PHASE4_SAFE_MEET_SPOTS.map((spot) => ({
    ...spot,
    id: seedUuid(`safe_meet_spot:${spot.slug}`),
  }));

// ============================================================================
// 3. 144 (>= 120) MULTI-CITY ACTIVE LISTINGS ACROSS ALL 10 MODES
// ============================================================================

interface ModeListingQuota {
  readonly modeKey: string;
  readonly count: number;
  readonly categoryKeys: readonly string[];
}

const MULTICITY_MODE_QUOTAS: readonly ModeListingQuota[] = [
  {
    modeKey: 'real_estate',
    count: 20,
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
    count: 18,
    categoryKeys: ['motors.car', 'motors.bike', 'motors.scooter', 'motors.bicycle'],
  },
  {
    modeKey: 'gadgets',
    count: 18,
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
    count: 14,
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
    count: 14,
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
    count: 12,
    categoryKeys: ['fashion.mens', 'fashion.womens', 'fashion.footwear', 'fashion.watches'],
  },
  {
    modeKey: 'hobbies',
    count: 12,
    categoryKeys: ['hobbies.books', 'hobbies.musical_instruments', 'hobbies.sports_fitness'],
  },
  {
    modeKey: 'pets',
    count: 12,
    categoryKeys: ['pets.dogs', 'pets.cats', 'pets.fish_aquarium', 'pets.food_accessories'],
  },
  {
    modeKey: 'commercial',
    count: 12,
    categoryKeys: [
      'commercial.restaurant_kitchen',
      'commercial.office_pos',
      'commercial.machinery',
    ],
  },
  {
    modeKey: 'free',
    count: 12,
    categoryKeys: ['free.household', 'free.books_study', 'free.furniture'],
  },
];

interface MultiCityTemplate {
  readonly titlesEn: readonly string[];
  readonly titlesMl: readonly string[];
  readonly priceMin: number;
  readonly priceMax: number;
  readonly step: number;
}

const MULTICITY_TEMPLATES: Readonly<Record<string, MultiCityTemplate>> = {
  'real_estate.land': {
    titlesEn: ['Clear-Title Residential Plot', 'Corner Villa Plot with Tar Road Access'],
    titlesMl: ['നിരപ്പായ ഹൗസ് പ്ലോട്ട് വിൽപ്പനയ്ക്ക്', 'ടാർ റോഡ് സൗകര്യമുള്ള പ്ലോട്ട്'],
    priceMin: 2_200_000,
    priceMax: 15_000_000,
    step: 100_000,
  },
  'real_estate.house': {
    titlesEn: ['3BHK Independent House with Covered Car Porch', '4BHK Architect-Designed Home'],
    titlesMl: ['3BHK സ്വതന്ത്ര വീട് വിൽപ്പനയ്ക്ക്', '4BHK ആധുനിക വീട്'],
    priceMin: 5_800_000,
    priceMax: 19_500_000,
    step: 250_000,
  },
  'real_estate.apartment': {
    titlesEn: ['2BHK Gated Apartment near Tech Corridor', '3BHK Semi-Furnished High-Rise Flat'],
    titlesMl: ['2BHK സെമി-ഫർണിഷ്ഡ് ഫ്ലാറ്റ്', '3BHK അപ്പാർട്ട്മെന്റ് വിൽപ്പനയ്ക്ക്'],
    priceMin: 3_800_000,
    priceMax: 14_000_000,
    step: 100_000,
  },
  'real_estate.villa': {
    titlesEn: ['4BHK Gated Community Duplex Villa', '3BHK Courtyard Villa'],
    titlesMl: ['ഗേറ്റഡ് കമ്മ്യൂണിറ്റി 4BHK വില്ല', '3BHK ഡ്യൂപ്ലെക്സ് വില്ല'],
    priceMin: 8_500_000,
    priceMax: 25_000_000,
    step: 250_000,
  },
  'real_estate.commercial_space': {
    titlesEn: ['Main Road Retail & Co-Working Office 1400 sqft', 'Fitted IT Suite 1800 sqft'],
    titlesMl: ['മെയിൻ റോഡ് കൊമേഴ്സ്യൽ ഷോപ്പ് സ്പേസ്', '1400 ച.അടി ഓഫീസ് സ്പേസ്'],
    priceMin: 40_000,
    priceMax: 165_000,
    step: 5_000,
  },
  'real_estate.pg_hostel': {
    titlesEn: ['Executive AC Co-Living / PG near Tech Park', 'Single/Twin Sharing Ladies PG'],
    titlesMl: ['ടെക് പാർക്കിനടുത്ത് എ.സി പി.ജി', 'സുരക്ഷിതമായ ലേഡീസ് ഹോസ്റ്റൽ'],
    priceMin: 6_000,
    priceMax: 14_000,
    step: 500,
  },
  'motors.car': {
    titlesEn: ['Single-Owner Maruti Brezza ZXi+', 'Hyundai Creta SX Automatic', 'Honda City ZX CVT'],
    titlesMl: ['സിംഗിൾ ഓണർ ഫാമിലി കാർ വിൽപ്പനയ്ക്ക്', 'ഹ്യുണ്ടായ് ക്രേറ്റ ഓട്ടോമാറ്റിക്'],
    priceMin: 480_000,
    priceMax: 1_580_000,
    step: 10_000,
  },
  'motors.bike': {
    titlesEn: ['Royal Enfield Classic 350 Reborn', 'Honda CB350RS Single Owner'],
    titlesMl: ['റോയൽ എൻഫീൽഡ് ക്ലാസിക് 350', 'ഹോണ്ട CB350 നല്ല കണ്ടീഷൻ'],
    priceMin: 72_000,
    priceMax: 205_000,
    step: 2_500,
  },
  'motors.scooter': {
    titlesEn: ['Ather 450X Pro Pack EV Scooter', 'Honda Activa 125 Disc'],
    titlesMl: ['ഏഥർ 450X ഇലക്ട്രിക് സ്കൂട്ടർ', 'ഹോണ്ട ആക്ടിവ 125 സിംഗിൾ ഓണർ'],
    priceMin: 50_000,
    priceMax: 132_000,
    step: 2_000,
  },
  'motors.bicycle': {
    titlesEn: ['Trek FX-2 Hybrid Commuter Cycle', 'Decathlon Triban RC100 Road Bike'],
    titlesMl: ['ഹൈബ്രിഡ് ഗിയർ സൈക്കിൾ', 'ഡെക്കാത്‌ലോൺ റോഡ് സൈക്കിൾ'],
    priceMin: 7_000,
    priceMax: 26_000,
    step: 500,
  },
  'gadgets.mobile': {
    titlesEn: ['iPhone 15 Pro 256GB Natural Titanium', 'Samsung Galaxy S24 Ultra 256GB'],
    titlesMl: ['ഐഫോൺ 15 പ്രോ 256GB ബിൽ സഹിതം', 'സാംസങ് ഗാലക്സി S24 അൾട്രാ'],
    priceMin: 28_000,
    priceMax: 95_000,
    step: 1_000,
  },
  'gadgets.laptop': {
    titlesEn: ['MacBook Pro 14 M3 16GB/512GB', 'Lenovo ThinkPad X1 Carbon Core i7'],
    titlesMl: ['മാക്ബുക്ക് പ്രോ M3 16GB ലാപ്ടോപ്പ്', 'ലെനോവോ തിങ്ക്പാഡ് ലാപ്ടോപ്പ്'],
    priceMin: 42_000,
    priceMax: 128_000,
    step: 2_000,
  },
  'gadgets.tablet': {
    titlesEn: ['iPad Air M2 11-inch 128GB Wi-Fi', 'Samsung Galaxy Tab S9 with S-Pen'],
    titlesMl: ['ഐപാഡ് എയർ M2 നല്ല കണ്ടീഷൻ', 'സാംസങ് ടാബ് S9 S-Pen സഹിതം'],
    priceMin: 24_000,
    priceMax: 62_000,
    step: 1_000,
  },
  'gadgets.audio': {
    titlesEn: ['Sony WH-1000XM5 Wireless ANC Headphones', 'Bose QuietComfort Ultra Earbuds'],
    titlesMl: ['സോണി XM5 നോയ്സ് ക്യാൻസലിംഗ് ഹെഡ്ഫോൺ', 'ബോസ് വയർലെസ്സ് ഇയർബഡ്സ്'],
    priceMin: 9_500,
    priceMax: 25_000,
    step: 500,
  },
  'gadgets.camera': {
    titlesEn: ['Sony Alpha A6700 Mirrorless Body + 16-50mm', 'Fujifilm X-S20 Creator Kit'],
    titlesMl: ['സോണി ആൽഫ മിറർലെസ്സ് ക്യാമറ', 'ഫ്യുജിഫിലിം മിറർലെസ്സ് ക്യാമറ'],
    priceMin: 45_000,
    priceMax: 98_000,
    step: 2_000,
  },
  'appliances.refrigerator': {
    titlesEn: ['LG 343L Smart Inverter Frost-Free Fridge', 'Samsung 253L Convertible Fridge'],
    titlesMl: ['എൽ.ജി 343L ഡബിൾ ഡോർ ഫ്രിഡ്ജ്', 'സാംസങ് കൺവെർട്ടിബിൾ ഫ്രിഡ്ജ്'],
    priceMin: 11_500,
    priceMax: 29_000,
    step: 500,
  },
  'appliances.washing_machine': {
    titlesEn: ['Bosch 8kg Series-6 Front-Load Washer', 'LG 7kg Direct-Drive Front Load'],
    titlesMl: ['ബോഷ് 8kg ഫ്രണ്ട് ലോഡ് വാഷിംഗ് മെഷീൻ', 'എൽ.ജി ഫ്രണ്ട് ലോഡ് വാഷർ'],
    priceMin: 11_000,
    priceMax: 26_500,
    step: 500,
  },
  'appliances.air_conditioner': {
    titlesEn: ['Daikin 1.5 Ton 5-Star Inverter Split AC', 'Mitsubishi Heavy Duty 1.5T Split AC'],
    titlesMl: ['ഡൈക്കിൻ 1.5 ടൺ 5-സ്റ്റാർ സ്പ്ലിറ്റ് എ.സി', 'മിത്സുബിഷി 1.5 ടൺ എ.സി'],
    priceMin: 19_000,
    priceMax: 36_000,
    step: 1_000,
  },
  'appliances.television': {
    titlesEn: ['LG C3 55-inch 4K OLED Smart TV', 'Sony Bravia XR 55-inch 4K Google TV'],
    titlesMl: ['എൽ.ജി 55 ഇഞ്ച് 4K സ്മാർട്ട് ടി.വി', 'സോണി ബ്രാവിയ 55 ഇഞ്ച് 4K ടി.വി'],
    priceMin: 18_000,
    priceMax: 52_000,
    step: 1_000,
  },
  'appliances.water_purifier': {
    titlesEn: ['Aquaguard Active Copper RO+UV Purifier', 'Livpure Bolt+ Smart RO Water Purifier'],
    titlesMl: ['അക്വാഗാർഡ് കോപ്പർ RO പ്യൂരിഫയർ', 'ലിവ്പ്യൂർ RO വാട്ടർ പ്യൂരിഫയർ'],
    priceMin: 4_500,
    priceMax: 10_500,
    step: 500,
  },
  'furniture.sofa': {
    titlesEn: ['Nilambur Solid Teak 5-Seater Sofa Set', 'Urban Ladder L-Shaped Lounger Sofa'],
    titlesMl: ['നിലമ്പൂർ തേക്ക് 5 സീറ്റർ സോഫ', 'അർബൻ ലാഡർ എൽ-ഷേപ്പ് സോഫ'],
    priceMin: 13_000,
    priceMax: 44_000,
    step: 1_000,
  },
  'furniture.bed': {
    titlesEn: ['Kallai Teak King-Size Cot with Hydraulic Storage', 'Wakefit Queen Bed + Latex Mattress'],
    titlesMl: ['കല്ലായി തേക്ക് കിംഗ് സൈസ് കട്ടിൽ', 'ക്വീൻ സൈസ് കട്ടിലും മെത്തയും'],
    priceMin: 11_000,
    priceMax: 38_000,
    step: 1_000,
  },
  'furniture.wardrobe': {
    titlesEn: ['3-Door Sliding Wardrobe with Full Mirror', 'Godrej Interio Slimline Steel Almirah'],
    titlesMl: ['3 ഡോർ സ്ലൈഡിംഗ് വാർഡ്രോബ്', 'ഗോദ്റെജ് സ്റ്റീൽ അലമാര'],
    priceMin: 8_000,
    priceMax: 24_500,
    step: 500,
  },
  'furniture.dining': {
    titlesEn: ['6-Seater Solid Teak Dining Table & Chairs', '4-Seater Compact Apartment Dining Set'],
    titlesMl: ['6 സീറ്റർ തേക്ക് ഡൈനിംഗ് ടേബിൾ സെറ്റ്', '4 സീറ്റർ ഡൈനിംഗ് സെറ്റ്'],
    priceMin: 12_000,
    priceMax: 39_000,
    step: 1_000,
  },
  'furniture.office': {
    titlesEn: ['Herman Miller / Featherlite Ergonomic WFH Chair', 'Dual-Motor Standing Desk 150cm'],
    titlesMl: ['എർഗണോമിക് ഓഫീസ് ചെയർ', 'ഹൈറ്റ് അഡ്ജസ്റ്റബിൾ വർക്ക് ഡെസ്ക്'],
    priceMin: 5_000,
    priceMax: 22_000,
    step: 500,
  },
  'fashion.mens': {
    titlesEn: ['Uniqlo Ultra-Light Down & Linen Jacket', 'Peter England Tailored Wedding Suit'],
    titlesMl: ['ലിനൻ ജാക്കറ്റ് (പുതിയ കണ്ടീഷൻ)', 'പീറ്റർ ഇംഗ്ലണ്ട് ബ്ലേസർ സ്യൂട്ട്'],
    priceMin: 1_400,
    priceMax: 5_800,
    step: 200,
  },
  'fashion.womens': {
    titlesEn: ['Kuthampully Handloom Tissue Kasavu Saree', 'Fabindia Pure Silk Kurta Dupatta Set'],
    titlesMl: ['കുത്താമ്പുള്ളി കൈത്തറി കസവ് സാരി', 'ഫാബ് ഇന്ത്യ സിൽക്ക് കുർത്ത സെറ്റ്'],
    priceMin: 1_600,
    priceMax: 7_800,
    step: 200,
  },
  'fashion.footwear': {
    titlesEn: ['Asics Gel-Kayano 30 Running Shoes UK 9', 'Clarks Leather Chelsea Boots UK 8'],
    titlesMl: ['അസിക്സ് റണ്ണിംഗ് ഷൂസ് UK 9', 'ക്ലാർക്സ് ലെതർ ബൂട്ട്സ്'],
    priceMin: 2_000,
    priceMax: 7_200,
    step: 200,
  },
  'fashion.watches': {
    titlesEn: ['Tissot PRX Quartz 40mm with Warranty Card', 'Seiko 5 Sports Automatic SRPD'],
    titlesMl: ['ടിസോട്ട് PRX വാച്ച് ബോക്സ് സഹിതം', 'സെയ്ക്കോ 5 സ്പോർട്സ് ഓട്ടോമാറ്റിക്'],
    priceMin: 4_500,
    priceMax: 19_500,
    step: 500,
  },
  'hobbies.books': {
    titlesEn: ['GATE / CAT Complete Quantitative Prep Set', 'Malayalam & English Literary Classics Box'],
    titlesMl: ['മത്സരപരീക്ഷാ പഠന പുസ്തക സെറ്റ്', 'മലയാളം ക്ലാസിക് നോവൽ ശേഖരം'],
    priceMin: 450,
    priceMax: 2_600,
    step: 100,
  },
  'hobbies.musical_instruments': {
    titlesEn: ['Yamaha FS80C Concert Acoustic Guitar', 'Roland FP-10 88-Key Weighted Digital Piano'],
    titlesMl: ['യമഹ അക്കൗസ്റ്റിക് ഗിറ്റാർ ബാഗ് സഹിതം', 'ഡിജിറ്റൽ പിയാനോ കീബോർഡ്'],
    priceMin: 5_000,
    priceMax: 24_000,
    step: 500,
  },
  'hobbies.sports_fitness': {
    titlesEn: ['Yonex Astrox 99 Badminton Racquet Pair', 'Adjustable Cast-Iron Dumbbell & Bench Kit'],
    titlesMl: ['യോനെക്സ് ബാഡ്മിന്റൺ റാക്കറ്റ് സെറ്റ്', 'ഹോം ജിം ഡംബൽ & ബെഞ്ച് കിറ്റ്'],
    priceMin: 2_200,
    priceMax: 18_000,
    step: 400,
  },
  'pets.dogs': {
    titlesEn: [
      'Vaccinated Beagle Puppy (14 Weeks, Vet Health Record)',
      'Friendly Indie Companion Dog Adoption (22 Weeks, Vaccinated)',
    ],
    titlesMl: [
      'വാക്സിനേഷൻ എടുത്ത ബീഗിൾ പപ്പി (14 ആഴ്ച)',
      'വാക്സിനേറ്റ് ചെയ്ത ഇൻഡി നായ അഡോപ്ഷന് (22 ആഴ്ച)',
    ],
    priceMin: 6_500,
    priceMax: 17_500,
    step: 1_000,
  },
  'pets.cats': {
    titlesEn: [
      'Vaccinated Domestic Calico Kitten (12 Weeks, Litter Trained)',
      'Persian Domestic Cat Rehoming (20 Weeks, Vaccinated)',
    ],
    titlesMl: [
      'വാക്സിനേറ്റ് ചെയ്ത പൂച്ചക്കുട്ടി (12 ആഴ്ച)',
      'പേർഷ്യൻ പൂച്ച അഡോപ്ഷൻ / വിൽപ്പന (20 ആഴ്ച)',
    ],
    priceMin: 4_500,
    priceMax: 13_500,
    step: 1_000,
  },
  'pets.fish_aquarium': {
    titlesEn: ['Planted Aquascape Tank with Canister Filter & Tetras', '2.5ft Ornamental Guppy Setup'],
    titlesMl: ['പ്ലാന്റഡ് അക്വേറിയം ഫിൽറ്റർ സഹിതം', 'അലങ്കാര ഗപ്പി അക്വേറിയം സെറ്റ്'],
    priceMin: 2_000,
    priceMax: 9_000,
    step: 500,
  },
  'pets.food_accessories': {
    titlesEn: ['IATA Approved Pet Carrier + Scratching Post', 'Sealed Farmina N&D Puppy Starter 7kg'],
    titlesMl: ['പെറ്റ് ട്രാവൽ ക്രേറ്റും ആക്സസറികളും', 'പെറ്റ് ഫുഡ് സീൽഡ് പായ്ക്ക്'],
    priceMin: 1_200,
    priceMax: 5_200,
    step: 200,
  },
  'commercial.restaurant_kitchen': {
    titlesEn: ['Commercial Bakery Convection Oven + Dough Mixer', 'Blue Star 500L Glass-Top Freezer'],
    titlesMl: ['കൊമേഴ്സ്യൽ ബേക്കറി ഓവനും മിക്സറും', 'ബ്ലൂ സ്റ്റാർ 500L ഡീപ്പ് ഫ്രീസർ'],
    priceMin: 20_000,
    priceMax: 92_000,
    step: 2_000,
  },
  'commercial.office_pos': {
    titlesEn: ['Android Touchscreen POS Billing System + Barcode Gun', 'Retail Gondola Display Shelving'],
    titlesMl: ['ടച്ച്സ്ക്രീൻ പി.ഒ.എസ് ബില്ലിംഗ് സിസ്റ്റം', 'സൂപ്പർമാർക്കറ്റ് ഡിസ്പ്ലേ റാക്കുകൾ'],
    priceMin: 9_000,
    priceMax: 36_000,
    step: 500,
  },
  'commercial.machinery': {
    titlesEn: ['Kirloskar 7.5kVA Silent Canopy Generator', 'Heavy-Duty Inverter Welding & Compressor Unit'],
    titlesMl: ['കിർലോസ്കർ 7.5kVA സൈലന്റ് ജനറേറ്റർ', 'വർക്ക്ഷോപ്പ് എയർ കംപ്രസ്സർ യൂണിറ്റ്'],
    priceMin: 24_000,
    priceMax: 115_000,
    step: 2_500,
  },
  'free.household': {
    titlesEn: ['Free Relocation Kitchen Storage Jars & Drying Rack', 'Free planters & Curtain Rods'],
    titlesMl: ['സൗജന്യമായി നൽകുന്നു: അടുക്കള സ്റ്റോറേജ് ബോക്സുകൾ', 'സൗജന്യം: ചെടിച്ചട്ടികളും സ്റ്റാൻഡും'],
    priceMin: 0,
    priceMax: 0,
    step: 0,
  },
  'free.books_study': {
    titlesEn: ['Free Engineering & Coding Reference Books', 'Free NCERT High School Textbooks'],
    titlesMl: ['സൗജന്യമായി നൽകുന്നു: എഞ്ചിനീയറിംഗ് പുസ്തകങ്ങൾ', 'സൗജന്യം: ഹൈസ്കൂൾ പഠന പുസ്തകങ്ങൾ'],
    priceMin: 0,
    priceMax: 0,
    step: 0,
  },
  'free.furniture': {
    titlesEn: ['Free Engineered-Wood Bookshelf (Self Pickup)', 'Free Compact Study Desk & Stool'],
    titlesMl: ['സൗജന്യമായി നൽകുന്നു: ബുക്ക്ഷെൽഫ് റാക്ക്', 'സൗജന്യം: സ്റ്റഡി ടേബിളും സ്റ്റൂളും'],
    priceMin: 0,
    priceMax: 0,
    step: 0,
  },
};

function buildMultiCityAttributes(
  modeKey: string,
  categoryKey: string,
  idx: number,
  listingType: ListingType,
  registrationState: 'KL' | 'TN' | 'KA',
): Record<string, string | number | boolean> {
  switch (modeKey) {
    case 'real_estate': {
      const cents = 5 + (idx % 10);
      const base: Record<string, string | number | boolean> = {
        area_value: categoryKey === 'real_estate.apartment' ? 1050 + (idx % 6) * 150 : cents,
        area_unit: categoryKey === 'real_estate.apartment' ? 'sqft' : 'cents',
        area_sqft_normalized:
          categoryKey === 'real_estate.apartment'
            ? 1050 + (idx % 6) * 150
            : Math.round(cents * 435.56),
        facing: (['E', 'N', 'NE', 'W'] as const)[idx % 4]!,
        road_access: true,
        road_width_ft: 18 + (idx % 4) * 4,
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
        base.built_up_sqft = 1150 + (idx % 6) * 175;
        base.furnishing = (['semi', 'full', 'unfurnished'] as const)[idx % 3]!;
        base.parking_slots = 1 + (idx % 2);
      }
      if (listingType === 'RENT') {
        base.deposit_inr = 30_000 + (idx % 5) * 10_000;
        base.tenant_preference = (['family', 'bachelors', 'any'] as const)[idx % 3]!;
        base.furnishing = base.furnishing ?? 'semi';
      }
      return base;
    }
    case 'motors':
      return {
        brand: (['Maruti Suzuki', 'Hyundai', 'Honda', 'Royal Enfield', 'Ather'] as const)[idx % 5]!,
        model: (['Brezza', 'Creta', 'City', 'Classic 350', '450X'] as const)[idx % 5]!,
        year: 2020 + (idx % 5),
        km_driven: 9_500 + (idx % 10) * 4_500,
        fuel: categoryKey === 'motors.scooter' && idx % 2 === 0 ? 'electric' : 'petrol',
        transmission: idx % 2 === 0 ? 'manual' : 'automatic',
        owners: 1 + (idx % 2),
        registration_state: registrationState,
        ...(categoryKey === 'motors.car' ? { body_type: idx % 2 === 0 ? 'suv' : 'sedan' } : {}),
        ...(categoryKey === 'motors.bike' || categoryKey === 'motors.scooter'
          ? { engine_cc: 125 + (idx % 3) * 110 }
          : {}),
      };
    case 'gadgets':
      return {
        brand: (['Apple', 'Samsung', 'Sony', 'Lenovo', 'Fujifilm'] as const)[idx % 5]!,
        model: `Pro-${String(14 + (idx % 4))}`,
        bill_available: true,
        box_available: idx % 3 !== 0,
        storage_gb: idx % 2 === 0 ? 256 : 512,
        ram_gb: idx % 2 === 0 ? 16 : 8,
        ...(categoryKey === 'gadgets.laptop' ? { processor: 'Apple M3 / Core i7' } : {}),
      };
    case 'appliances':
      return {
        brand: (['LG', 'Samsung', 'Bosch', 'Daikin', 'Sony'] as const)[idx % 5]!,
        capacity_value: categoryKey === 'appliances.air_conditioner' ? 1.5 : 7 + (idx % 4),
        capacity_unit:
          categoryKey === 'appliances.air_conditioner'
            ? 'ton'
            : categoryKey === 'appliances.television'
              ? 'inch'
              : 'kg',
        age_years: 1 + (idx % 3),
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
        brand: (['Uniqlo', 'Fabindia', 'Asics', 'Tissot', 'Peter England'] as const)[idx % 5]!,
        size: (['M', 'L', 'XL', 'UK 9', '40mm'] as const)[idx % 5]!,
        gender: (['men', 'women', 'unisex'] as const)[idx % 3]!,
      };
    case 'hobbies':
      return {
        brand: (['Yamaha', 'Roland', 'Yonex', 'DC Books'] as const)[idx % 4]!,
        age_years: 1 + (idx % 3),
        pickup_size: idx % 2 === 0 ? 'small' : 'medium',
      };
    case 'pets': {
      // Strictly >= 8 weeks legal domestic species!
      const ageWeeks = 12 + (idx % 16) * 2; // 12..42 weeks (always >= 8)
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
          ? (['Beagle', 'Indian Pariah (Indie)', 'Labrador Retriever'] as const)[idx % 3]!
          : categoryKey === 'pets.cats'
            ? (['Indian Domestic Shorthair', 'Persian Domestic'] as const)[idx % 2]!
            : categoryKey === 'pets.fish_aquarium'
              ? 'Neon Tetra & Fancy Guppy'
              : 'IATA Travel Crate / Farmina N&D';
      return {
        species,
        breed,
        age_weeks: ageWeeks,
        age_months: Math.max(3, Math.floor(ageWeeks / 4)),
        vaccinated: true,
        is_adoption: !isSupply && idx % 2 === 1,
        legal_domestic: true,
      };
    }
    case 'commercial':
      return {
        brand: (['Blue Star', 'Kirloskar', 'Posiflex', 'Bosch'] as const)[idx % 4]!,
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
        pickup_by: '2027-06-30',
      };
  }
}

async function ensureReferenceCatalogAndUsers(db: PrismaClient): Promise<readonly string[]> {
  // Ensure all 11 canonical modes exist and are active
  for (const m of SEED_MODES) {
    const enabled = m.launchPhase <= 3 ? true : m.enabled;
    await db.mode.upsert({
      where: { key: m.key },
      create: {
        key: m.key,
        nameEn: m.nameEn,
        nameMl: m.nameMl,
        themePrimaryHex: m.themePrimaryHex,
        iconKey: m.iconKey,
        defaultRadiusKm: m.defaultRadiusKm,
        sortOrder: m.sortOrder,
        isVirtual: m.isVirtual,
        enabled,
        launchPhase: m.launchPhase,
      },
      update: { enabled },
    });
  }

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

  for (const c of PHASE3_SEED_CATEGORIES) {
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
        schemaVersion: 1,
        schemaJson: c.schemaJson as unknown as Prisma.InputJsonValue,
      },
      update: {},
    });
  }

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

interface ResolvedMultiCityLocality {
  readonly id: string;
  readonly slug: string;
  readonly nameEn: string;
  readonly district: string;
  readonly state: string;
  readonly registrationState: 'KL' | 'TN' | 'KA';
  readonly lat: number;
  readonly lng: number;
}

async function seedMultiCityLocalitiesAndSafeMeetSpots(
  db: PrismaClient,
): Promise<readonly ResolvedMultiCityLocality[]> {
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

  const targetSlugs = MULTICITY_SEED_LOCALITIES.map((l) => l.slug);
  const dbLocs = await db.$queryRaw<
    Array<{
      id: string;
      slug: string;
      name_en: string;
      district: string;
      state: string;
      lat: number;
      lng: number;
    }>
  >`
    SELECT id::text AS id, slug, name_en, district, state, lat, lng
    FROM public.localities
    WHERE slug = ANY(${targetSlugs}::text[])`;

  const bySlug = new Map(dbLocs.map((r) => [r.slug, r]));

  for (const spot of PHASE4_SAFE_MEET_SPOTS) {
    const loc = bySlug.get(spot.localitySlug);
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

  return MULTICITY_SEED_LOCALITIES.map((def) => {
    const row = bySlug.get(def.slug);
    if (!row) {
      throw new Error(`Missing multi-city locality '${def.slug}' after upsert`);
    }
    return {
      id: row.id,
      slug: row.slug,
      nameEn: row.name_en,
      district: row.district,
      state: row.state,
      registrationState: def.registrationState,
      lat: row.lat,
      lng: row.lng,
    };
  });
}

async function seedMultiCityListings(
  db: PrismaClient,
  sellerIds: readonly string[],
  localities: readonly ResolvedMultiCityLocality[],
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

  const rng = createMulberry32(MULTICITY_PRNG_SEED);
  const now = Date.now();
  const conditions: readonly ItemCondition[] = ['NEW', 'LIKE_NEW', 'GOOD', 'FAIR'];
  const verdicts = ['GOOD', 'FAIR', 'FAIR', 'HIGH', 'UNKNOWN'] as const;

  let globalIndex = 0;

  for (const quota of MULTICITY_MODE_QUOTAS) {
    for (let i = 0; i < quota.count; i += 1) {
      globalIndex += 1;
      const seedKey = `multicity_listing:${String(globalIndex).padStart(4, '0')}`;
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

      const loc = localities[(globalIndex - 1) % localities.length]!;
      const sellerId = sellerIds[(globalIndex + i) % sellerIds.length]!;
      const template = MULTICITY_TEMPLATES[categoryKey];
      if (!template) {
        throw new Error(`Missing multi-city template for '${categoryKey}'`);
      }

      const language: 'en' | 'ml' =
        loc.state === 'Kerala' && globalIndex % 4 === 0 ? 'ml' : 'en';

      const isFreeGiveaway =
        quota.modeKey === 'free' ||
        (quota.modeKey === 'pets' && categoryKey !== 'pets.food_accessories' && i % 2 === 1);
      const isRent =
        categoryKey === 'real_estate.pg_hostel' ||
        (categoryKey === 'real_estate.commercial_space' && i % 2 === 0) ||
        (categoryKey === 'real_estate.apartment' && i % 3 === 0);

      const listingType: ListingType = isFreeGiveaway
        ? 'GIVEAWAY'
        : isRent
          ? 'RENT'
          : 'SALE';

      let priceInr = 0;
      if (!isFreeGiveaway) {
        if (isRent && categoryKey === 'real_estate.apartment') {
          priceInr = 18_000 + (i % 7) * 3_500;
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

      // Small deterministic onshore offset strictly inside each locality's polygon
      const rawLatJitter = (rng() - 0.5) * 0.009;
      const rawLngJitter =
        loc.slug === 'nadakkavu' ? rng() * 0.006 : (rng() - 0.5) * 0.009;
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
          ? `${loc.district} (${loc.nameEn}) പരിസരത്ത് നേരിട്ട് പരിശോധിച്ച് വാങ്ങാവുന്നതാണ്. SafeMeetSpot വഴി സുരക്ഷിതമായി കാണാം.`
          : `Verified local listing in ${loc.nameEn} (${loc.district}, ${loc.state}). SafeMeetSpot handover and optional partner movers/inspection available.`;

      const attributes = buildMultiCityAttributes(
        quota.modeKey,
        categoryKey,
        globalIndex,
        listingType,
        loc.registrationState,
      );
      const attrsJson = JSON.stringify(attributes);
      const priceVerdict = isFreeGiveaway
        ? 'UNKNOWN'
        : verdicts[(globalIndex + i) % verdicts.length]!;

      const publishedDaysAgo = 1 + (globalIndex % 18);
      const publishedAt = new Date(now - publishedDaysAgo * DAY_MS);
      const expiresAt = new Date(publishedAt.getTime() + cat.listingValidityDays * DAY_MS);
      const viewsCount = 15 + ((globalIndex * 9) % 160);
      const savesCount = 1 + (globalIndex % 20);
      const negotiable = !isFreeGiveaway && globalIndex % 3 !== 0;
      const openToExchange = !isFreeGiveaway && globalIndex % 5 === 0;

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
          ${loc.district},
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
          ${globalIndex % 14},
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

      // 3 READY images per listing with unique signed 64-bit pHashes (high-bit prefix 0x4D43 = "MC")
      for (let mIdx = 0; mIdx < 3; mIdx += 1) {
        const mediaId = seedUuid(
          `multicity_media:${String(globalIndex).padStart(4, '0')}:${String(mIdx)}`,
        );
        const uniqueUnsigned =
          0x4d43_0000_0000_0000n |
          (BigInt(globalIndex) << 16n) |
          BigInt((mIdx + 1) * 263);
        const phash = BigInt.asIntN(64, uniqueUnsigned);
        const keyBase = `multicity/${quota.modeKey}/${listingId}/${String(mIdx)}`;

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
            ${148_000 + mIdx * 21_000},
            1440,
            1080,
            ${phash}::bigint,
            ${mIdx === 0 && globalIndex % 2 === 0},
            ${BLURHASH}
          )
          ON CONFLICT (id) DO NOTHING`;
      }

      const vec = vectorLiteral(buildEmbedding(categoryKey, 20_000 + globalIndex));
      await db.$executeRaw`
        INSERT INTO public.listing_embeddings (listing_id, model_name, text_vec, text_hash)
        VALUES (
          ${listingId}::uuid,
          'text-embedding-004',
          ${vec}::vector,
          ${`multicity-seed-${String(globalIndex)}`}
        )
        ON CONFLICT (listing_id) DO UPDATE SET
          text_vec = EXCLUDED.text_vec,
          text_hash = EXCLUDED.text_hash,
          updated_at = NOW()`;
    }
  }

  return globalIndex;
}

export async function runSeedMultiCity(existingClient?: PrismaClient): Promise<void> {
  const secret =
    process.env.LOCATION_FUZZ_SECRET && process.env.LOCATION_FUZZ_SECRET.length >= 32
      ? process.env.LOCATION_FUZZ_SECRET
      : DEV_FALLBACK_FUZZ_SECRET;
  if (secret === DEV_FALLBACK_FUZZ_SECRET) {
    console.warn(
      '[seed_multicity] LOCATION_FUZZ_SECRET missing/short; using dev-only fallback secret',
    );
  }

  const db = existingClient ?? new PrismaClient();
  try {
    const sellerIds = await ensureReferenceCatalogAndUsers(db);
    const localities = await seedMultiCityLocalitiesAndSafeMeetSpots(db);
    const seededCount = await seedMultiCityListings(db, sellerIds, localities, secret);

    const p4Slugs = MULTICITY_SEED_LOCALITIES.map((l) => l.slug);
    const summary = await db.$queryRaw<
      Array<{
        tvm_active: bigint;
        kochi_active: bigint;
        kozhikode_active: bigint;
        thrissur_active: bigint;
        coimbatore_active: bigint;
        bengaluru_active: bigint;
        p4_seeded_active: bigint;
        p4_active_localities: bigint;
        safe_spots: bigint;
      }>
    >`
      SELECT
        (SELECT COUNT(*) FROM public.listings WHERE district = 'Thiruvananthapuram' AND status = 'ACTIVE' AND deleted_at IS NULL) AS tvm_active,
        (SELECT COUNT(*) FROM public.listings WHERE district = 'Ernakulam' AND status = 'ACTIVE' AND deleted_at IS NULL) AS kochi_active,
        (SELECT COUNT(*) FROM public.listings WHERE district = 'Kozhikode' AND status = 'ACTIVE' AND deleted_at IS NULL) AS kozhikode_active,
        (SELECT COUNT(*) FROM public.listings WHERE district = 'Thrissur' AND status = 'ACTIVE' AND deleted_at IS NULL) AS thrissur_active,
        (SELECT COUNT(*) FROM public.listings WHERE district = 'Coimbatore' AND status = 'ACTIVE' AND deleted_at IS NULL) AS coimbatore_active,
        (SELECT COUNT(*) FROM public.listings WHERE district = 'Bengaluru' AND status = 'ACTIVE' AND deleted_at IS NULL) AS bengaluru_active,
        (
          SELECT COUNT(*)
          FROM public.listings l
          JOIN public.localities loc ON loc.id = l.locality_id
          WHERE loc.slug = ANY(${p4Slugs}::text[])
            AND l.status = 'ACTIVE'
            AND l.deleted_at IS NULL
        ) AS p4_seeded_active,
        (SELECT COUNT(*) FROM public.localities WHERE slug = ANY(${p4Slugs}::text[]) AND is_service_active = true) AS p4_active_localities,
        (SELECT COUNT(*) FROM public.safe_meet_spots WHERE enabled = true) AS safe_spots`;

    const s = summary[0];
    console.log(
      `[seed_multicity] done: upserted=${String(seededCount)} p4_seeded_active=${String(s?.p4_seeded_active ?? 0n)} tvm_active=${String(s?.tvm_active ?? 0n)} kochi_active=${String(s?.kochi_active ?? 0n)} kozhikode_active=${String(s?.kozhikode_active ?? 0n)} thrissur_active=${String(s?.thrissur_active ?? 0n)} coimbatore_active=${String(s?.coimbatore_active ?? 0n)} bengaluru_active=${String(s?.bengaluru_active ?? 0n)} p4_active_localities=${String(s?.p4_active_localities ?? 0n)} safe_meet_spots=${String(s?.safe_spots ?? 0n)}`,
    );
  } finally {
    if (!existingClient) {
      await db.$disconnect();
    }
  }
}

const isDirectExecution =
  typeof process.argv[1] === 'string' && process.argv[1].endsWith('seed_multicity.ts');

if (isDirectExecution) {
  runSeedMultiCity().catch((err: unknown) => {
    console.error('[seed_multicity] failed:', err);
    process.exit(1);
  });
}
