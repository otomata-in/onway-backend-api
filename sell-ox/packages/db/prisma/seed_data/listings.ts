import type { ItemCondition, ListingStatus, ListingType, LocationPrecision } from '@prisma/client';
import { generateDeterministicPublicCode } from '../../src/utils/publicCode.js';
import { SEED_CATEGORIES, CATEGORY_BY_KEY, type SeedCategoryDef } from './categories.js';
import { buildCcwPolygonGeoJson, createMulberry32, LOCALITY_BY_SLUG, seedUuid } from './localities.js';
import { SEED_USERS, USER_BY_SLUG } from './users.js';

/**
 * Deterministic listing catalog (P0-DB-04, 03 §9): >= 320 listings over all 36 MVP leaf
 * categories, 42 plot polygons in Kazhakkoottam–Sreekaryam, ~3 media rows per listing
 * (incl. 4 cross-seller duplicate pHash pairs) and deterministic 768-dim unit embeddings.
 * All randomness flows from `Mulberry32` (seed `0x53454C4C`); timestamps are expressed
 * as day-offsets relative to the seed run clock.
 */

export const EMBEDDING_DIM = 768 as const;
export const PLOT_POLYGON_COUNT = 42 as const;
export const DUPLICATE_PHASH_PAIR_COUNT = 4 as const;

export interface SeedMediaDef {
  readonly id: string;
  readonly listingId: string;
  readonly sortOrder: number;
  readonly objectKeyRaw: string;
  readonly urlThumb: string;
  readonly urlCard: string;
  readonly urlFull: string;
  readonly mimeType: string;
  readonly sizeBytes: number;
  readonly width: number;
  readonly height: number;
  /** Signed 64-bit pHash (BIGINT). */
  readonly phash: bigint;
  readonly takenInApp: boolean;
  readonly blurhash: string;
}

export interface SeedListingDef {
  readonly index: number;
  readonly id: string;
  readonly publicCode: string;
  readonly sellerSlug: string;
  readonly sellerId: string;
  readonly modeKey: string;
  readonly categoryId: string;
  readonly categoryKey: string;
  readonly localitySlug: string;
  readonly localityId: string;
  readonly localityName: string;
  readonly district: string;
  readonly listingType: ListingType;
  readonly status: ListingStatus;
  readonly title: string;
  readonly description: string;
  readonly language: 'en' | 'ml';
  readonly priceInr: number;
  readonly negotiable: boolean;
  readonly openToExchange: boolean;
  readonly condition: ItemCondition | null;
  readonly attributes: Readonly<Record<string, string | number | boolean>>;
  readonly lat: number;
  readonly lng: number;
  readonly locationPrecision: LocationPrecision;
  readonly fuzzEpoch: number;
  readonly boundaryGeoJson: string | null;
  readonly priceVerdict: 'GOOD' | 'FAIR' | 'HIGH' | 'UNKNOWN';
  readonly riskScore: number;
  readonly riskLevel: 'LOW' | 'MEDIUM' | 'HIGH';
  readonly viewsCount: number;
  readonly savesCount: number;
  readonly publishedDaysAgo: number;
  readonly validityDays: number;
  readonly media: readonly SeedMediaDef[];
}

interface CatalogEntry {
  readonly items: readonly string[];
  readonly price: readonly [number, number];
  readonly step: number;
}

const CATALOG: Readonly<Record<string, CatalogEntry>> = {
  'real_estate.land': { items: ['Residential Plot', 'Corner Plot', 'Gated Layout Plot'], price: [900000, 9000000], step: 50000 },
  'real_estate.house': { items: ['3BHK Independent House', '2BHK House with Garden', '4BHK Family Home'], price: [3500000, 18000000], step: 100000 },
  'real_estate.apartment': { items: ['2BHK Apartment', '3BHK Flat near Technopark', '1BHK Studio Flat'], price: [2500000, 9500000], step: 50000 },
  'real_estate.villa': { items: ['Gated Community Villa', '4BHK Luxury Villa', 'Duplex Villa'], price: [7500000, 32000000], step: 250000 },
  'real_estate.commercial_space': { items: ['Ground-floor Shop Space', 'Office Space 1200 sqft', 'Showroom on Main Road'], price: [2000000, 25000000], step: 100000 },
  'real_estate.pg_hostel': { items: ['PG for Working Women', 'Boys Hostel Single Room', 'Shared PG near Technopark'], price: [3500, 9000], step: 500 },
  'motors.car': { items: ['Maruti Swift VXi', 'Hyundai i20 Sportz', 'Honda City ZX', 'Tata Nexon XZ+'], price: [250000, 1800000], step: 5000 },
  'motors.bike': { items: ['Royal Enfield Classic 350', 'Bajaj Pulsar 150', 'Yamaha FZ-S', 'KTM Duke 200'], price: [35000, 220000], step: 1000 },
  'motors.scooter': { items: ['Honda Activa 6G', 'TVS Jupiter', 'Suzuki Access 125', 'Ather 450X'], price: [30000, 140000], step: 1000 },
  'motors.commercial_vehicle': { items: ['Tata Ace Mini Truck', 'Mahindra Bolero Pickup', 'Ashok Leyland Dost'], price: [200000, 900000], step: 5000 },
  'motors.bicycle': { items: ['Hero Sprint Cycle', 'Firefox Mountain Bike', 'Hercules Roadeo'], price: [1500, 25000], step: 500 },
  'motors.spare_parts': { items: ['Alloy Wheels Set', 'Car Music System', 'Bike Crash Guard'], price: [500, 20000], step: 100 },
  'gadgets.mobile': { items: ['iPhone 13 128GB', 'Samsung Galaxy S22', 'OnePlus 11R', 'Redmi Note 12 Pro'], price: [8000, 70000], step: 500 },
  'gadgets.tablet': { items: ['iPad 9th Gen', 'Samsung Galaxy Tab S8', 'Lenovo Tab M10'], price: [8000, 55000], step: 500 },
  'gadgets.laptop': { items: ['MacBook Air M1', 'Dell Inspiron 15', 'Lenovo ThinkPad T480', 'HP Pavilion Ryzen 5'], price: [15000, 90000], step: 1000 },
  'gadgets.camera': { items: ['Canon EOS 200D', 'Sony Alpha a6000', 'GoPro Hero 9'], price: [12000, 85000], step: 1000 },
  'gadgets.smartwatch': { items: ['Apple Watch SE', 'Samsung Galaxy Watch 4', 'Noise ColorFit Pro'], price: [2000, 25000], step: 500 },
  'gadgets.audio': { items: ['Sony WH-1000XM4', 'JBL Flip 5 Speaker', 'boAt Rockerz 450'], price: [800, 18000], step: 100 },
  'gadgets.gaming': { items: ['PlayStation 5 Console', 'Xbox Series S', 'Nintendo Switch OLED'], price: [10000, 48000], step: 500 },
  'gadgets.accessories': { items: ['Power Bank 20000mAh', 'Laptop Backpack', 'Mechanical Keyboard'], price: [300, 6000], step: 50 },
  'appliances.refrigerator': { items: ['Samsung Double Door Fridge', 'LG 260L Frost Free', 'Whirlpool Single Door'], price: [6000, 38000], step: 500 },
  'appliances.washing_machine': { items: ['IFB Front Load 7kg', 'LG Top Load 6.5kg', 'Samsung Semi-automatic'], price: [4000, 32000], step: 500 },
  'appliances.air_conditioner': { items: ['Daikin 1.5 Ton Split AC', 'Voltas 1 Ton Inverter', 'LG Dual Inverter AC'], price: [10000, 42000], step: 500 },
  'appliances.television': { items: ['Sony Bravia 43 inch', 'Mi 4K Smart TV 50 inch', 'LG 32 inch LED'], price: [5000, 48000], step: 500 },
  'appliances.microwave': { items: ['IFB 25L Convection Oven', 'Samsung Solo Microwave', 'LG Grill Microwave'], price: [2000, 11000], step: 250 },
  'appliances.water_purifier': { items: ['Kent Grand RO', 'Aquaguard Enhance UV', 'Pureit Classic'], price: [1500, 10000], step: 250 },
  'appliances.kitchen': { items: ['Preethi Mixer Grinder', 'Prestige Induction Cooktop', 'Philips Air Fryer'], price: [500, 7000], step: 100 },
  'appliances.other': { items: ['Bajaj Ceiling Fan', 'Havells Geyser 15L', 'Eureka Forbes Vacuum Cleaner'], price: [600, 9000], step: 100 },
  'furniture.sofa': { items: ['3-Seater Fabric Sofa', 'L-Shaped Sofa Set', 'Wooden Recliner Sofa'], price: [3000, 45000], step: 500 },
  'furniture.bed': { items: ['Queen Size Teak Cot', 'King Bed with Storage', 'Single Bed with Mattress'], price: [3500, 38000], step: 500 },
  'furniture.wardrobe': { items: ['3-Door Wardrobe', 'Sliding Door Wardrobe', 'Steel Almirah'], price: [2500, 30000], step: 500 },
  'furniture.dining': { items: ['6-Seater Dining Set', '4-Seater Glass Dining', 'Rosewood Dining Table'], price: [4000, 40000], step: 500 },
  'furniture.table_chair': { items: ['Study Table and Chair', 'Computer Desk', 'Office Visitor Chairs Set'], price: [800, 12000], step: 100 },
  'furniture.office': { items: ['Ergonomic Office Chair', 'Executive Desk', 'Filing Cabinet'], price: [1500, 20000], step: 250 },
  'furniture.decor': { items: ['Brass Uruli Decor', 'Floor Lamp', 'Wall Mirror with Frame'], price: [300, 8000], step: 50 },
  'furniture.other': { items: ['Wooden Shoe Rack', 'Wall Shelf Unit', 'Bookshelf 5-Tier'], price: [500, 9000], step: 100 },
};

const CONDITION_CYCLE: readonly ItemCondition[] = ['LIKE_NEW', 'GOOD', 'GOOD', 'FAIR', 'NEW', 'GOOD', 'FAIR', 'FOR_PARTS'];
const EN_OPENERS = ['Well maintained', 'Single owner', 'Genuine seller, no brokers', 'Urgent sale', 'Excellent condition', 'Lightly used'] as const;
const ML_OPENERS = ['നന്നായി സൂക്ഷിച്ചത്', 'ഒറ്റ ഉടമ', 'ബ്രോക്കർമാർ വേണ്ട', 'അത്യാവശ്യ വിൽപ്പന', 'മികച്ച അവസ്ഥ'] as const;

const PLOT_LOCALITIES = ['kazhakkoottam', 'kulathoor', 'kariavattom', 'sreekaryam'] as const;
const PLOT_COUNTS = [11, 11, 10, 10] as const; // sums to 42
const PER_CATEGORY_NON_LAND = 9;
const EXACT_PRECISION_EVERY = 3; // every 3rd plot is EXACT (boundary visible)

const BLURHASH = 'LEHV6nWB2yk8pyo0adR*.7kCMdnj';
const SEED_BASE = 0x53454c4c;

function pick<T>(rng: () => number, arr: readonly T[]): T {
  return arr[Math.floor(rng() * arr.length) % arr.length] as T;
}

function roundTo(value: number, step: number): number {
  return Math.max(step, Math.round(value / step) * step);
}

function randomPhash(rng: () => number): bigint {
  const hi = BigInt(Math.floor(rng() * 4_294_967_296));
  const lo = BigInt(Math.floor(rng() * 4_294_967_296));
  return BigInt.asIntN(64, (hi << 32n) | lo);
}

/** Deterministic unit-norm 768-dim vector with a per-category cluster component. */
export function buildEmbedding(categoryKey: string, listingIndex: number): number[] {
  const catRng = createMulberry32(SEED_BASE ^ hashString(categoryKey));
  const noiseRng = createMulberry32(SEED_BASE + 7919 * (listingIndex + 1));
  const v = new Array<number>(EMBEDDING_DIM);
  let norm = 0;
  for (let i = 0; i < EMBEDDING_DIM; i += 1) {
    const x = (catRng() * 2 - 1) * 0.85 + (noiseRng() * 2 - 1) * 0.55;
    v[i] = x;
    norm += x * x;
  }
  const inv = 1 / Math.sqrt(norm);
  return v.map((x) => Number((x * inv).toFixed(7)));
}

function hashString(s: string): number {
  let h = 2166136261;
  for (let i = 0; i < s.length; i += 1) {
    h ^= s.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  return h >>> 0;
}

function buildAttributes(
  cat: SeedCategoryDef,
  rng: () => number,
  listingType: ListingType,
  item: string,
): Record<string, string | number | boolean> {
  const brand = item.split(' ')[0] ?? 'Generic';
  switch (cat.modeKey) {
    case 'real_estate': {
      const base: Record<string, string | number | boolean> = {
        area_unit: 'cents',
        area_value: Math.round((3 + rng() * 40) * 10) / 10,
        facing: pick(rng, ['N', 'E', 'S', 'W']),
        road_width_ft: pick(rng, [10, 12, 16, 20, 24]),
        ownership: pick(rng, ['freehold', 'freehold', 'leasehold']),
      };
      if (cat.key !== 'real_estate.land' && cat.key !== 'real_estate.commercial_space') {
        base.bedrooms = 1 + Math.floor(rng() * 4);
        base.bathrooms = 1 + Math.floor(rng() * 3);
        base.built_up_sqft = 500 + Math.floor(rng() * 2200);
        base.furnishing = pick(rng, ['unfurnished', 'semi', 'full']);
      }
      if (listingType === 'RENT') base.deposit_inr = roundTo(20000 + rng() * 150000, 5000);
      return base;
    }
    case 'motors':
      return {
        brand,
        model: item.split(' ').slice(1).join(' ') || item,
        year: 2012 + Math.floor(rng() * 13),
        km_driven: roundTo(5000 + rng() * 90000, 500),
        fuel: pick(rng, ['petrol', 'diesel', 'electric', 'petrol']),
      };
    case 'gadgets':
      return { brand, warranty_months_left: Math.floor(rng() * 12), box_available: rng() > 0.4, age_years: Math.floor(rng() * 4) };
    case 'appliances':
      return { brand, age_years: Math.floor(rng() * 6), warranty_months_left: Math.floor(rng() * 18), energy_rating: pick(rng, ['3', '4', '5']) };
    default:
      return { material: pick(rng, ['teak', 'rosewood', 'engineered_wood', 'metal', 'fabric']), age_years: Math.floor(rng() * 8), assembly_required: rng() > 0.6 };
  }
}

interface ListingDraft {
  cat: SeedCategoryDef;
  plot?: { lat: number; lng: number; polygon: string; areaCents: number; localitySlug: string };
}

function buildPlotDrafts(rng: () => number): ListingDraft[] {
  const landCat = CATEGORY_BY_KEY.get('real_estate.land');
  if (!landCat) throw new Error('Missing real_estate.land category');
  const drafts: ListingDraft[] = [];
  PLOT_LOCALITIES.forEach((slug, li) => {
    const loc = LOCALITY_BY_SLUG.get(slug);
    if (!loc) throw new Error(`Missing locality ${slug}`);
    const count = PLOT_COUNTS[li] ?? 10;
    for (let k = 0; k < count; k += 1) {
      const col = k % 4;
      const row = Math.floor(k / 4);
      // Grid spacing 0.0014 deg (~155 m) keeps plots (<= 0.0004 deg half-size) disjoint.
      const cLat = loc.lat + (row - 1) * 0.0014 + (rng() - 0.5) * 0.0002;
      const cLng = loc.lng + (col - 1.5) * 0.0014 + (rng() - 0.5) * 0.0002;
      const hLat = 0.00014 + rng() * 0.00014;
      const hLng = 0.00014 + rng() * 0.00014;
      const j = (): number => (rng() - 0.5) * 0.00005;
      const ring: Array<readonly [number, number]> = [
        [cLng - hLng + j(), cLat - hLat + j()],
        [cLng + hLng + j(), cLat - hLat + j()],
        [cLng + hLng + j(), cLat + hLat + j()],
        [cLng - hLng + j(), cLat + hLat + j()],
      ];
      const widthM = 2 * hLng * 111_320 * Math.cos((cLat * Math.PI) / 180);
      const heightM = 2 * hLat * 110_574;
      drafts.push({
        cat: landCat,
        plot: {
          lat: Number(cLat.toFixed(6)),
          lng: Number(cLng.toFixed(6)),
          polygon: buildCcwPolygonGeoJson(ring),
          areaCents: Math.round((widthM * heightM) / 40.468564224),
          localitySlug: slug,
        },
      });
    }
  });
  return drafts;
}

function buildListings(): SeedListingDef[] {
  const rng = createMulberry32(SEED_BASE);
  const sellers = SEED_USERS.filter((u) => u.role === 'USER');
  const dealers = sellers.filter((u) => u.isDealer);
  const localities = Array.from(LOCALITY_BY_SLUG.values());
  // Weight toward the Technopark corridor (first 8 localities).
  const corridor = localities.filter((l) => l.launchPhase === 1).slice(0, 9);

  const drafts: ListingDraft[] = buildPlotDrafts(rng);
  for (const cat of SEED_CATEGORIES) {
    if (cat.key === 'real_estate.land') continue;
    for (let n = 0; n < PER_CATEGORY_NON_LAND; n += 1) drafts.push({ cat });
  }

  const out: SeedListingDef[] = [];
  drafts.forEach((draft, index) => {
    const { cat, plot } = draft;
    const entry = CATALOG[cat.key];
    if (!entry) throw new Error(`Missing catalog entry for ${cat.key}`);
    const language: 'en' | 'ml' = index % 4 === 3 ? 'ml' : 'en'; // exactly ~25% ml
    const item = pick(rng, entry.items);
    const sellerPool = (cat.modeKey === 'motors' || cat.modeKey === 'real_estate') && rng() < 0.35 && dealers.length > 0 ? dealers : sellers;
    const seller = sellerPool[index % sellerPool.length];
    if (!seller) throw new Error('No seller available');
    const localityDef = plot
      ? (LOCALITY_BY_SLUG.get(plot.localitySlug) as NonNullable<ReturnType<typeof LOCALITY_BY_SLUG.get>>)
      : rng() < 0.7
        ? (pick(rng, corridor) )
        : pick(rng, localities);

    // Listing type
    let listingType: ListingType = 'SALE';
    const roll = rng();
    if (cat.allowsRent && (!cat.allowsSale || roll < 0.3)) listingType = 'RENT';
    else if (cat.allowsGiveaway && roll > 0.94) listingType = 'GIVEAWAY';
    if (!cat.allowsSale && listingType === 'SALE') listingType = 'RENT';
    if (plot) listingType = 'SALE';

    // Price
    let priceInr: number;
    if (listingType === 'GIVEAWAY') priceInr = 0;
    else if (listingType === 'RENT') {
      priceInr = cat.key === 'real_estate.pg_hostel' ? roundTo(entry.price[0] + rng() * (entry.price[1] - entry.price[0]), entry.step) : roundTo(8000 + rng() * 45000, 500);
    } else if (plot) {
      priceInr = roundTo(plot.areaCents * (250000 + rng() * 650000), entry.step);
    } else {
      priceInr = roundTo(entry.price[0] + rng() * (entry.price[1] - entry.price[0]), entry.step);
    }

    // Status distribution: land plots always ACTIVE; others ~85% ACTIVE.
    let status: ListingStatus = 'ACTIVE';
    if (!plot) {
      const s = rng();
      if (s > 0.97) status = 'PENDING_REVIEW';
      else if (s > 0.94) status = 'EXPIRED';
      else if (s > 0.9) status = 'PAUSED';
      else if (s > 0.86) status = 'RESERVED';
      else if (s > 0.8) status = 'SOLD';
    }

    const precision: LocationPrecision = plot
      ? index % EXACT_PRECISION_EVERY === 0 ? 'EXACT' : 'APPROXIMATE'
      : cat.modeKey === 'real_estate' && rng() < 0.2 ? 'EXACT' : 'APPROXIMATE';

    const lat = plot ? plot.lat : Number((localityDef.lat + (rng() - 0.5) * 0.016).toFixed(6));
    const lng = plot ? plot.lng : Number((localityDef.lng + (rng() - 0.5) * 0.016).toFixed(6));

    const id = seedUuid(`listing:${String(index + 1).padStart(3, '0')}`);
    const attributes = buildAttributes(cat, rng, listingType, item);
    if (plot) {
      attributes.area_value = plot.areaCents;
      attributes.area_unit = 'cents';
      attributes.area_sqft_normalized = Math.round(plot.areaCents * 435.6);
    }
    const condition: ItemCondition | null = cat.modeKey === 'real_estate' ? null : CONDITION_CYCLE[(index + Math.floor(rng() * 3)) % CONDITION_CYCLE.length] ?? 'GOOD';

    const typeLabel = listingType === 'RENT' ? 'for rent' : listingType === 'GIVEAWAY' ? 'free to a good home' : 'for sale';
    const title =
      language === 'en'
        ? `${item} ${typeLabel} in ${localityDef.nameEn}`
        : `${item} - ${cat.nameMl} (${localityDef.nameMl})`;
    const description =
      language === 'en'
        ? `${pick(rng, EN_OPENERS)}. ${item} ${typeLabel} at ${localityDef.nameEn}, Thiruvananthapuram. Serious buyers only; visit by appointment. Listing ref #${String(index + 1)}.`
        : `${pick(rng, ML_OPENERS)}. ${item} ${localityDef.nameMl} പ്രദേശത്ത് ലഭ്യമാണ്. ഗൗരവമുള്ള വാങ്ങുന്നവർ മാത്രം ബന്ധപ്പെടുക. റഫറൻസ് #${String(index + 1)}.`;

    const mediaCount = 3;
    const media: SeedMediaDef[] = [];
    for (let m = 0; m < mediaCount; m += 1) {
      const mid = seedUuid(`media:${String(index + 1).padStart(3, '0')}:${String(m)}`);
      const key = `seed/listings/${id}/${String(m)}.jpg`;
      media.push({
        id: mid,
        listingId: id,
        sortOrder: m,
        objectKeyRaw: `raw/${key}`,
        urlThumb: `https://cdn.sellox.local/thumb/${key}`,
        urlCard: `https://cdn.sellox.local/card/${key}`,
        urlFull: `https://cdn.sellox.local/full/${key}`,
        mimeType: 'image/jpeg',
        sizeBytes: 180_000 + Math.floor(rng() * 900_000),
        width: 1280,
        height: 960,
        phash: randomPhash(rng),
        takenInApp: rng() > 0.5,
        blurhash: BLURHASH,
      });
    }

    const verdictRoll = rng();
    const riskScore = Math.floor(rng() * 25);
    out.push({
      index,
      id,
      publicCode: generateDeterministicPublicCode(`listing:${String(index + 1).padStart(3, '0')}`),
      sellerSlug: seller.slug,
      sellerId: seller.id,
      modeKey: cat.modeKey,
      categoryId: cat.id,
      categoryKey: cat.key,
      localitySlug: localityDef.slug,
      localityId: localityDef.id,
      localityName: localityDef.nameEn,
      district: localityDef.district,
      listingType,
      status,
      title,
      description,
      language,
      priceInr,
      negotiable: rng() > 0.3,
      openToExchange: cat.modeKey === 'gadgets' && rng() > 0.8,
      condition,
      attributes,
      lat,
      lng,
      locationPrecision: precision,
      fuzzEpoch: 0,
      boundaryGeoJson: plot ? plot.polygon : null,
      priceVerdict: listingType === 'GIVEAWAY' ? 'UNKNOWN' : verdictRoll < 0.35 ? 'GOOD' : verdictRoll < 0.75 ? 'FAIR' : verdictRoll < 0.92 ? 'HIGH' : 'UNKNOWN',
      riskScore,
      riskLevel: 'LOW',
      viewsCount: Math.floor(rng() * 400),
      savesCount: Math.floor(rng() * 25),
      publishedDaysAgo: 1 + Math.floor(rng() * Math.min(cat.listingValidityDays - 2, 25)),
      validityDays: cat.listingValidityDays,
      media,
    });
  });

  return applyDuplicatePhashPairs(out);
}

/** Overwrites media[0] pHash of 4 later listings with that of earlier listings from different sellers. */
function applyDuplicatePhashPairs(listings: SeedListingDef[]): SeedListingDef[] {
  const mutable = listings.map((l) => ({ ...l, media: l.media.map((m) => ({ ...m })) })) as Array<
    { -readonly [K in keyof SeedListingDef]: SeedListingDef[K] } & { media: Array<{ -readonly [K in keyof SeedMediaDef]: SeedMediaDef[K] }> }
  >;
  const pairs: Array<readonly [number, number]> = [];
  const used = new Set<number>();
  for (let a = 0; a < mutable.length && pairs.length < DUPLICATE_PHASH_PAIR_COUNT; a += 37) {
    const first = mutable[a];
    if (!first || used.has(a)) continue;
    for (let b = a + 101; b < mutable.length + 101; b += 1) {
      const bi = b % mutable.length;
      const second = mutable[bi];
      if (second && !used.has(bi) && bi !== a && second.sellerId !== first.sellerId) {
        pairs.push([a, bi]);
        used.add(a);
        used.add(bi);
        break;
      }
    }
  }
  for (const [a, b] of pairs) {
    const src = mutable[a]?.media[0];
    const dst = mutable[b]?.media[0];
    if (src && dst) dst.phash = src.phash;
  }
  DUPLICATE_PAIRS = pairs.map(([a, b]) => [mutable[a]?.id ?? '', mutable[b]?.id ?? ''] as const);
  return mutable;
}

let DUPLICATE_PAIRS: ReadonlyArray<readonly [string, string]> = [];

export const SEED_LISTINGS: readonly SeedListingDef[] = buildListings();

/** The 4 cross-seller duplicate-pHash listing pairs `[original, duplicate]` (listing ids). */
export const SEED_DUPLICATE_PHASH_LISTING_PAIRS: ReadonlyArray<readonly [string, string]> = DUPLICATE_PAIRS;

export const LISTING_BY_ID: ReadonlyMap<string, SeedListingDef> = new Map(SEED_LISTINGS.map((l) => [l.id, l]));

export { USER_BY_SLUG };
