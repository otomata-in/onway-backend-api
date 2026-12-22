import crypto from 'node:crypto';

/**
 * Fixed Sell-Ox seed namespace UUID (`"SELL-OXKL-..."`) for RFC-4122 UUIDv5 derivation.
 */
export const SELLOX_SEED_NAMESPACE = '53454c4c-4f58-4b4c-8000-000000000001' as const;

const NAMESPACE_BYTES = Buffer.from(SELLOX_SEED_NAMESPACE.replace(/-/g, ''), 'hex');

/**
 * Deterministically derives a valid RFC-4122 UUIDv5 from a canonical seed key
 * (e.g. `seedUuid('locality:kazhakkoottam')`, `seedUuid('listing:001')`).
 */
export function seedUuid(name: string): string {
  const hash = crypto
    .createHash('sha1')
    .update(NAMESPACE_BYTES)
    .update(Buffer.from(name, 'utf8'))
    .digest();

  const bytes = Buffer.from(hash.subarray(0, 16));
  bytes[6] = ((bytes[6] ?? 0) & 0x0f) | 0x50; // version 5
  bytes[8] = ((bytes[8] ?? 0) & 0x3f) | 0x80; // RFC 4122 variant

  const hex = bytes.toString('hex');
  return `${hex.slice(0, 8)}-${hex.slice(8, 12)}-${hex.slice(12, 16)}-${hex.slice(16, 20)}-${hex.slice(20, 32)}`;
}

/**
 * Deterministic `Mulberry32` PRNG (`0x53454C4C` = `"SELL"`).
 */
export function createMulberry32(seed = 0x53454c4c): () => number {
  let state = seed >>> 0;
  return (): number => {
    state = (state + 0x6d2b79f5) >>> 0;
    let t = Math.imul(state ^ (state >>> 15), 1 | state);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4_294_967_296;
  };
}

export interface SeedLocalityDef {
  readonly id: string;
  readonly slug: string;
  readonly nameEn: string;
  readonly nameMl: string;
  readonly aliases: readonly string[];
  readonly district: 'Thiruvananthapuram' | 'Ernakulam';
  readonly state: 'Kerala';
  readonly pincode: string;
  readonly lat: number;
  readonly lng: number;
  readonly defaultRadiusM: number;
  readonly isServiceActive: boolean;
  readonly launchPhase: 1 | 3;
  readonly popularityRank: number;
  readonly polygonGeoJson: string;
}

export interface SeedSafeMeetSpotDef {
  readonly id: string;
  readonly slug: string;
  readonly localitySlug: string;
  readonly localityId: string;
  readonly nameEn: string;
  readonly nameMl: string;
  readonly spotType: 'TECHPARK_GATE' | 'POLICE_AID' | 'MALL' | 'FUEL_STATION' | 'METRO';
  readonly address: string;
  readonly lat: number;
  readonly lng: number;
  readonly hasCctv: boolean;
  readonly is24Hours: boolean;
}

/**
 * Builds a counter-clockwise (CCW) closed GeoJSON Polygon string from `[lng, lat]` vertices.
 */
export function buildCcwPolygonGeoJson(
  ringWithoutClose: readonly (readonly [number, number])[],
): string {
  if (ringWithoutClose.length < 3) {
    throw new Error('Polygon ring requires at least 3 vertices');
  }
  const first = ringWithoutClose[0]!;
  const coords: Array<[number, number]> = ringWithoutClose.map(([lng, lat]) => [
    Number(lng.toFixed(6)),
    Number(lat.toFixed(6)),
  ]);
  coords.push([Number(first[0].toFixed(6)), Number(first[1].toFixed(6))]);

  // Verify signed shoelace area; reverse interior order if CW so ring is strictly CCW
  let signed2Area = 0;
  for (let i = 0; i < coords.length - 1; i += 1) {
    const [x1, y1] = coords[i]!;
    const [x2, y2] = coords[i + 1]!;
    signed2Area += x1 * y2 - x2 * y1;
  }
  if (signed2Area < 0) {
    coords.reverse();
  }

  return JSON.stringify({
    type: 'Polygon',
    coordinates: [coords],
  });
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

/**
 * Onshore Thiruvananthapuram district launch polygon (`ST_Contains` boundary):
 * Follows the NW–SE coastline onshore from Varkala/Anchuthengu through
 * Perumathura, Menamkulam, Shangumugham, and Kovalam/Poovar, extending east
 * across the Thiruvananthapuram taluks while strictly excluding the Arabian Sea.
 */
export const THIRUVANANTHAPURAM_ONSHORE_DISTRICT_POLYGON_GEOJSON = buildCcwPolygonGeoJson([
  [76.685, 8.785], // NW Varkala onshore
  [76.748, 8.662], // Anchuthengu coast onshore
  [76.808, 8.596], // Perumathura / Kaniyapuram coast onshore
  [76.846, 8.556], // Menamkulam / Kazhakkoottam coast onshore
  [76.896, 8.484], // Shangumugham / Airport coast onshore
  [76.966, 8.392], // Kovalam / Vizhinjam coast onshore
  [77.082, 8.312], // SE Poovar / Kaliyikkavila border
  [77.245, 8.525], // East Western Ghats / Nedumangad border
  [77.115, 8.818], // NE Kilimanoor border
]);

/**
 * Onshore Ernakulam / Kochi metro envelope (Phase 3, `isServiceActive: false`).
 */
const ERNAKULAM_ONSHORE_METRO_POLYGON_GEOJSON = buildCcwPolygonGeoJson([
  [76.245, 9.915],
  [76.445, 9.915],
  [76.455, 10.165],
  [76.245, 10.165],
]);

const RAW_LOCALITIES: ReadonlyArray<Omit<SeedLocalityDef, 'id'>> = [
  // ==========================================================================
  // 16 Thiruvananthapuram Localities (Phase 1, isServiceActive = true)
  // ==========================================================================
  {
    slug: 'kazhakkoottam',
    nameEn: 'Kazhakkoottam',
    nameMl: 'കഴക്കൂട്ടം',
    aliases: ['Kazhakuttam', 'Kazhakoottam', 'KZK', 'Menamkulam', 'tvm-kazhakkoottam'],
    district: 'Thiruvananthapuram',
    state: 'Kerala',
    pincode: '695582',
    lat: 8.5681,
    lng: 76.8731,
    defaultRadiusM: 3500,
    isServiceActive: true,
    launchPhase: 1,
    popularityRank: 1,
    polygonGeoJson: makeNeighborhoodBoxGeoJson(8.5681, 76.8731, 0.016, 0.016),
  },
  {
    slug: 'technopark-phase-1',
    nameEn: 'Technopark Phase 1',
    nameMl: 'ടെക്നോപാർക്ക് ഫേസ് 1',
    aliases: ['Technopark', 'TP1', 'Thejaswini', 'Nila', 'Park Centre', 'tvm-technopark-p1'],
    district: 'Thiruvananthapuram',
    state: 'Kerala',
    pincode: '695581',
    lat: 8.5581,
    lng: 76.8816,
    defaultRadiusM: 1800,
    isServiceActive: true,
    launchPhase: 1,
    popularityRank: 2,
    polygonGeoJson: makeNeighborhoodBoxGeoJson(8.5581, 76.8816, 0.008, 0.009),
  },
  {
    slug: 'technopark-phase-2',
    nameEn: 'Technopark Phase 2',
    nameMl: 'ടെക്നോപാർക്ക് ഫേസ് 2',
    aliases: ['TP2', 'Infosys Campus', 'UST Campus', 'Technopark Ph 2', 'tvm-technopark-p2'],
    district: 'Thiruvananthapuram',
    state: 'Kerala',
    pincode: '695583',
    lat: 8.554,
    lng: 76.879,
    defaultRadiusM: 1500,
    isServiceActive: true,
    launchPhase: 1,
    popularityRank: 3,
    polygonGeoJson: makeNeighborhoodBoxGeoJson(8.554, 76.879, 0.007, 0.008),
  },
  {
    slug: 'technopark-phase-3',
    nameEn: 'Technopark Phase 3',
    nameMl: 'ടെക്നോപാർക്ക് ഫേസ് 3',
    aliases: ['TP3', 'Ganga', 'Yamuna', 'Taurus Downtown', 'tvm-technopark-p3'],
    district: 'Thiruvananthapuram',
    state: 'Kerala',
    pincode: '695583',
    lat: 8.5506,
    lng: 76.8796,
    defaultRadiusM: 1500,
    isServiceActive: true,
    launchPhase: 1,
    popularityRank: 4,
    polygonGeoJson: makeNeighborhoodBoxGeoJson(8.5506, 76.8796, 0.007, 0.008),
  },
  {
    slug: 'kulathoor',
    nameEn: 'Kulathoor',
    nameMl: 'കുളത്തൂർ',
    aliases: ['Kulathur', 'Arasumoodu', 'Poundukadavu', 'tvm-kulathoor'],
    district: 'Thiruvananthapuram',
    state: 'Kerala',
    pincode: '695583',
    lat: 8.5472,
    lng: 76.8837,
    defaultRadiusM: 2500,
    isServiceActive: true,
    launchPhase: 1,
    popularityRank: 5,
    polygonGeoJson: makeNeighborhoodBoxGeoJson(8.5472, 76.8837, 0.012, 0.012),
  },
  {
    slug: 'sreekaryam',
    nameEn: 'Sreekaryam',
    nameMl: 'ശ്രീകാര്യം',
    aliases: ['Sreekariyam', 'CET', 'College of Engineering Trivandrum', 'Chavadimukku', 'tvm-sreekaryam'],
    district: 'Thiruvananthapuram',
    state: 'Kerala',
    pincode: '695017',
    lat: 8.5458,
    lng: 76.9114,
    defaultRadiusM: 3000,
    isServiceActive: true,
    launchPhase: 1,
    popularityRank: 6,
    polygonGeoJson: makeNeighborhoodBoxGeoJson(8.5458, 76.9114, 0.014, 0.014),
  },
  {
    slug: 'pongumoodu',
    nameEn: 'Pongumoodu',
    nameMl: 'പോങ്ങുംമൂട്',
    aliases: ['Pongummoodu', 'Bapuji Nagar', 'Prasanth Nagar', 'tvm-pongumoodu'],
    district: 'Thiruvananthapuram',
    state: 'Kerala',
    pincode: '695011',
    lat: 8.5387,
    lng: 76.9234,
    defaultRadiusM: 2000,
    isServiceActive: true,
    launchPhase: 1,
    popularityRank: 9,
    polygonGeoJson: makeNeighborhoodBoxGeoJson(8.5387, 76.9234, 0.01, 0.01),
  },
  {
    slug: 'kariavattom',
    nameEn: 'Kariavattom',
    nameMl: 'കാര്യവട്ടം',
    aliases: ['Karyavattom', 'Greenfield', 'Sports Hub', 'University Campus', 'tvm-kariavattom'],
    district: 'Thiruvananthapuram',
    state: 'Kerala',
    pincode: '695581',
    lat: 8.5698,
    lng: 76.8883,
    defaultRadiusM: 3000,
    isServiceActive: true,
    launchPhase: 1,
    popularityRank: 7,
    polygonGeoJson: makeNeighborhoodBoxGeoJson(8.5698, 76.8883, 0.014, 0.014),
  },
  {
    slug: 'kaniyapuram',
    nameEn: 'Kaniyapuram',
    nameMl: 'കണിയാപുരം',
    aliases: ['Kaniapuram', 'Pallipuram', 'Technocity', 'tvm-kaniyapuram'],
    district: 'Thiruvananthapuram',
    state: 'Kerala',
    pincode: '695301',
    lat: 8.5961,
    lng: 76.8548,
    defaultRadiusM: 3500,
    isServiceActive: true,
    launchPhase: 1,
    popularityRank: 12,
    polygonGeoJson: makeNeighborhoodBoxGeoJson(8.5961, 76.8548, 0.016, 0.016),
  },
  {
    slug: 'attingal',
    nameEn: 'Attingal',
    nameMl: 'ആറ്റിങ്ങൽ',
    aliases: ['Attingal Town', 'Mamom', 'Kacherinada', 'tvm-attingal'],
    district: 'Thiruvananthapuram',
    state: 'Kerala',
    pincode: '695101',
    lat: 8.696,
    lng: 76.8152,
    defaultRadiusM: 5000,
    isServiceActive: true,
    launchPhase: 1,
    popularityRank: 14,
    polygonGeoJson: makeNeighborhoodBoxGeoJson(8.696, 76.8152, 0.022, 0.022),
  },
  {
    slug: 'ulloor',
    nameEn: 'Ulloor',
    nameMl: 'ഉള്ളൂർ',
    aliases: ['Ullur', 'Medical College', 'Akkulam', 'Kumarapuram', 'tvm-ulloor'],
    district: 'Thiruvananthapuram',
    state: 'Kerala',
    pincode: '695011',
    lat: 8.5318,
    lng: 76.9255,
    defaultRadiusM: 2500,
    isServiceActive: true,
    launchPhase: 1,
    popularityRank: 8,
    polygonGeoJson: makeNeighborhoodBoxGeoJson(8.5318, 76.9255, 0.012, 0.012),
  },
  {
    slug: 'pattom',
    nameEn: 'Pattom',
    nameMl: 'പട്ടം',
    aliases: ['Pattam', 'Kesavadasapuram', 'Plamoodu', 'Marappalam', 'tvm-pattom'],
    district: 'Thiruvananthapuram',
    state: 'Kerala',
    pincode: '695004',
    lat: 8.521,
    lng: 76.9422,
    defaultRadiusM: 2500,
    isServiceActive: true,
    launchPhase: 1,
    popularityRank: 10,
    polygonGeoJson: makeNeighborhoodBoxGeoJson(8.521, 76.9422, 0.012, 0.012),
  },
  {
    slug: 'kowdiar',
    nameEn: 'Kowdiar',
    nameMl: 'കവടിയാർ',
    aliases: ['Kawdiar', 'Kuravankonam', 'Vellayambalam', 'Sasthamangalam', 'tvm-kowdiar'],
    district: 'Thiruvananthapuram',
    state: 'Kerala',
    pincode: '695003',
    lat: 8.5249,
    lng: 76.9609,
    defaultRadiusM: 2500,
    isServiceActive: true,
    launchPhase: 1,
    popularityRank: 11,
    polygonGeoJson: makeNeighborhoodBoxGeoJson(8.5249, 76.9609, 0.013, 0.013),
  },
  {
    slug: 'vazhuthacaud',
    nameEn: 'Vazhuthacaud',
    nameMl: 'വഴുതക്കാട്',
    aliases: ['Vazhuthakkad', 'Thycaud', 'Bakery Junction', 'Jagathy', 'tvm-vazhuthacaud'],
    district: 'Thiruvananthapuram',
    state: 'Kerala',
    pincode: '695014',
    lat: 8.5008,
    lng: 76.9597,
    defaultRadiusM: 2000,
    isServiceActive: true,
    launchPhase: 1,
    popularityRank: 13,
    polygonGeoJson: makeNeighborhoodBoxGeoJson(8.5008, 76.9597, 0.01, 0.01),
  },
  {
    slug: 'thampanoor',
    nameEn: 'Thampanoor',
    nameMl: 'തമ്പാനൂർ',
    aliases: ['TVM Central', 'Trivandrum Central', 'East Fort', 'Statue', 'Overbridge', 'tvm-thampanoor'],
    district: 'Thiruvananthapuram',
    state: 'Kerala',
    pincode: '695001',
    lat: 8.4875,
    lng: 76.9525,
    defaultRadiusM: 2500,
    isServiceActive: true,
    launchPhase: 1,
    popularityRank: 15,
    // Carries the onshore Thiruvananthapuram district boundary so ST_Contains covers all onshore TVM points
    // while smaller neighborhood polygons win specificity via ST_Area ASC ordering.
    polygonGeoJson: THIRUVANANTHAPURAM_ONSHORE_DISTRICT_POLYGON_GEOJSON,
  },
  {
    slug: 'kovalam',
    nameEn: 'Kovalam',
    nameMl: 'കോവളം',
    aliases: ['Vizhinjam', 'Lighthouse Beach', 'Vellar', 'Thiruvallam', 'tvm-kovalam'],
    district: 'Thiruvananthapuram',
    state: 'Kerala',
    pincode: '695527',
    lat: 8.4004,
    lng: 76.9787,
    defaultRadiusM: 4000,
    isServiceActive: true,
    launchPhase: 1,
    popularityRank: 16,
    polygonGeoJson: makeNeighborhoodBoxGeoJson(8.404, 76.984, 0.011, 0.012),
  },

  // ==========================================================================
  // 5 Kochi / Ernakulam Localities (Phase 3, isServiceActive = false)
  // ==========================================================================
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
    isServiceActive: false,
    launchPhase: 3,
    popularityRank: 20,
    polygonGeoJson: makeNeighborhoodBoxGeoJson(10.0099, 76.3616, 0.018, 0.018),
  },
  {
    slug: 'edappally',
    nameEn: 'Edappally',
    nameMl: 'ഇടപ്പള്ളി',
    aliases: ['Edapally', 'Lulu Kochi', 'Palarivattom', 'Oberon', 'ekm-edappally'],
    district: 'Ernakulam',
    state: 'Kerala',
    pincode: '682024',
    lat: 10.0261,
    lng: 76.3125,
    defaultRadiusM: 3000,
    isServiceActive: false,
    launchPhase: 3,
    popularityRank: 21,
    polygonGeoJson: makeNeighborhoodBoxGeoJson(10.0261, 76.3125, 0.015, 0.015),
  },
  {
    slug: 'vyttila',
    nameEn: 'Vyttila',
    nameMl: 'വൈറ്റില',
    aliases: ['Vytilla', 'Mobility Hub', 'Kadavanthra', 'Elamkulam', 'ekm-vyttila'],
    district: 'Ernakulam',
    state: 'Kerala',
    pincode: '682019',
    lat: 9.9658,
    lng: 76.3183,
    defaultRadiusM: 3000,
    isServiceActive: false,
    launchPhase: 3,
    popularityRank: 22,
    polygonGeoJson: makeNeighborhoodBoxGeoJson(9.9658, 76.3183, 0.015, 0.015),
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
    isServiceActive: false,
    launchPhase: 3,
    popularityRank: 23,
    polygonGeoJson: makeNeighborhoodBoxGeoJson(10.1004, 76.357, 0.02, 0.02),
  },
  {
    slug: 'mg-road-kochi',
    nameEn: 'MG Road Kochi',
    nameMl: 'എം.ജി. റോഡ് കൊച്ചി',
    aliases: ['MG Road', 'Ernakulam South', 'Marine Drive', 'Shenoys', 'ekm-mg-road'],
    district: 'Ernakulam',
    state: 'Kerala',
    pincode: '682016',
    lat: 9.9746,
    lng: 76.2836,
    defaultRadiusM: 2500,
    isServiceActive: false,
    launchPhase: 3,
    popularityRank: 24,
    polygonGeoJson: ERNAKULAM_ONSHORE_METRO_POLYGON_GEOJSON,
  },
];

export const SEED_LOCALITIES: readonly SeedLocalityDef[] = RAW_LOCALITIES.map((loc) => ({
  ...loc,
  id: seedUuid(`locality:${loc.slug}`),
}));

export const LOCALITY_BY_SLUG: ReadonlyMap<string, SeedLocalityDef> = new Map(
  SEED_LOCALITIES.map((l) => [l.slug, l]),
);

const RAW_SAFE_MEET_SPOTS: ReadonlyArray<Omit<SeedSafeMeetSpotDef, 'id' | 'localityId'>> = [
  {
    slug: 'technopark-p1-main-gate',
    localitySlug: 'technopark-phase-1',
    nameEn: 'Technopark Phase 1 Main Gate',
    nameMl: 'ടെക്നോപാർക്ക് ഫേസ് 1 മെയിൻ ഗേറ്റ്',
    spotType: 'TECHPARK_GATE',
    address: 'NH-66 Service Road, Technopark Phase 1 Main Security Gate, Kazhakkoottam, TVM 695581',
    lat: 8.5581,
    lng: 76.8816,
    hasCctv: true,
    is24Hours: true,
  },
  {
    slug: 'kazhakkoottam-police-aid-post',
    localitySlug: 'kazhakkoottam',
    nameEn: 'Kazhakkoottam Police Aid Post, NH-66 Jn',
    nameMl: 'കഴക്കൂട്ടം പോലീസ് എയ്ഡ് പോസ്റ്റ്, NH-66 ജംഗ്ഷൻ',
    spotType: 'POLICE_AID',
    address: 'Kazhakkoottam Junction Police Aid Post, NH-66, Thiruvananthapuram 695582',
    lat: 8.5686,
    lng: 76.8732,
    hasCctv: true,
    is24Hours: true,
  },
  {
    slug: 'technopark-p3-central-atrium',
    localitySlug: 'technopark-phase-3',
    nameEn: 'Technopark Phase 3 Central Atrium',
    nameMl: 'ടെക്നോപാർക്ക് ഫേസ് 3 സെൻട്രൽ ഏട്രിയം',
    spotType: 'TECHPARK_GATE',
    address: 'Ganga-Yamuna Visitor Plaza, Technopark Phase 3, Kulathoor, TVM 695583',
    lat: 8.5508,
    lng: 76.8794,
    hasCctv: true,
    is24Hours: false,
  },
  {
    slug: 'lulu-mall-tvm-main-lobby',
    localitySlug: 'ulloor',
    nameEn: 'Lulu Mall Thiruvananthapuram Main Lobby',
    nameMl: 'ലുലു മാൾ തിരുവനന്തപുരം മെയിൻ ലോബി',
    spotType: 'MALL',
    address: 'Lulu International Shopping Mall Ground Entrance, Akkulam, TVM 695029',
    lat: 8.523,
    lng: 76.8998,
    hasCctv: true,
    is24Hours: false,
  },
  {
    slug: 'greenfield-stadium-kariavattom',
    localitySlug: 'kariavattom',
    nameEn: 'Greenfield Stadium Main Entrance, Kariavattom',
    nameMl: 'ഗ്രീൻഫീൽഡ് സ്റ്റേഡിയം മെയിൻ എൻട്രൻസ്, കാര്യവട്ടം',
    spotType: 'MALL',
    address: 'Sports Hub Trivandrum Gate 1 Plaza, Kariavattom, Thiruvananthapuram 695581',
    lat: 8.5718,
    lng: 76.8861,
    hasCctv: true,
    is24Hours: false,
  },
];

export const SEED_SAFE_MEET_SPOTS: readonly SeedSafeMeetSpotDef[] = RAW_SAFE_MEET_SPOTS.map(
  (spot) => {
    const loc = LOCALITY_BY_SLUG.get(spot.localitySlug);
    if (!loc) {
      throw new Error(`Missing locality '${spot.localitySlug}' for SafeMeetSpot '${spot.slug}'`);
    }
    return {
      ...spot,
      id: seedUuid(`safe_meet_spot:${spot.slug}`),
      localityId: loc.id,
    };
  },
);
