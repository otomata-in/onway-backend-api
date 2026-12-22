import type { ItemCondition, ListingType, LocationPrecision } from '@prisma/client';
import { generateDeterministicPublicCode } from '../../src/utils/publicCode.js';
import { CATEGORY_BY_KEY, type SeedCategoryDef } from './categories.js';
import { buildEmbedding, type SeedListingDef, type SeedMediaDef } from './listings.js';
import { createMulberry32, LOCALITY_BY_SLUG, seedUuid } from './localities.js';
import { SEED_USERS } from './users.js';

/**
 * Deterministic Phase 1 Beta launch supply catalog (`P1-DB-02`, `01 §3`, `01 §13.2`).
 *
 * Generates 240 additional bilingual (`~75% en`, `~25% ml`) `ACTIVE` listings across the
 * Thiruvananthapuram launch corridor (Kazhakkoottam, Technopark Phase 1–3, Kulathoor,
 * Sreekaryam, Pongumoodu, Kariavattom, Kaniyapuram, Ulloor, Pattom, Kowdiar) so that
 * combined with `seed.ts` total `ACTIVE` listings are `>= 500` and EVERY concrete MVP
 * mode has `>= 50` `ACTIVE` listings.
 *
 * All randomness flows from `Mulberry32` (seed `0x42455441` = `"BETA"`).
 * All UUIDs use the `beta_listing:` / `beta_media:` key prefix so zero collisions occur
 * with `seed.ts`.
 */

const BETA_SEED_BASE = 0x42455441;
const BLURHASH = 'LEHV6nWB2yk8pyo0adR*.7kCMdnj';

const BETA_LOCALITY_SLUGS = [
  'kazhakkoottam',
  'technopark-phase-1',
  'technopark-phase-2',
  'technopark-phase-3',
  'kulathoor',
  'sreekaryam',
  'pongumoodu',
  'kariavattom',
  'kaniyapuram',
  'ulloor',
  'pattom',
  'kowdiar',
] as const;

const MODE_QUOTAS: ReadonlyArray<{
  readonly modeKey: 'real_estate' | 'motors' | 'gadgets' | 'appliances' | 'furniture';
  readonly count: number;
  readonly categoryKeys: readonly string[];
}> = [
  {
    modeKey: 'real_estate',
    count: 50,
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
    count: 50,
    categoryKeys: [
      'motors.car',
      'motors.bike',
      'motors.scooter',
      'motors.commercial_vehicle',
      'motors.bicycle',
      'motors.spare_parts',
    ],
  },
  {
    modeKey: 'gadgets',
    count: 50,
    categoryKeys: [
      'gadgets.mobile',
      'gadgets.tablet',
      'gadgets.laptop',
      'gadgets.camera',
      'gadgets.smartwatch',
      'gadgets.audio',
      'gadgets.gaming',
      'gadgets.accessories',
    ],
  },
  {
    modeKey: 'appliances',
    count: 45,
    categoryKeys: [
      'appliances.refrigerator',
      'appliances.washing_machine',
      'appliances.air_conditioner',
      'appliances.television',
      'appliances.microwave',
      'appliances.water_purifier',
      'appliances.kitchen',
      'appliances.other',
    ],
  },
  {
    modeKey: 'furniture',
    count: 45,
    categoryKeys: [
      'furniture.sofa',
      'furniture.bed',
      'furniture.wardrobe',
      'furniture.dining',
      'furniture.table_chair',
      'furniture.office',
      'furniture.decor',
      'furniture.other',
    ],
  },
];

interface BetaCatalogEntry {
  readonly items: readonly string[];
  readonly price: readonly [number, number];
  readonly step: number;
}

const BETA_CATALOG: Readonly<Record<string, BetaCatalogEntry>> = {
  'real_estate.land': {
    items: ['5 Cent Residential Plot', '7.5 Cent Corner Plot', '10 Cent Gated Plot', '6 Cent Ready-to-Build Plot'],
    price: [1800000, 8500000],
    step: 50000,
  },
  'real_estate.house': {
    items: ['3BHK Independent House', '2BHK Modern House', '4BHK Gated Home', '3BHK Two-Storey House'],
    price: [4200000, 16500000],
    step: 100000,
  },
  'real_estate.apartment': {
    items: ['2BHK Ready Apartment', '3BHK Semi-Furnished Flat', '2BHK Flat Walkable to TP', '1BHK Studio Apartment'],
    price: [2800000, 8800000],
    step: 50000,
  },
  'real_estate.villa': {
    items: ['4BHK Courtyard Villa', '3BHK Duplex Villa', 'Gated Community Villa'],
    price: [8000000, 28000000],
    step: 250000,
  },
  'real_estate.commercial_space': {
    items: ['NH-66 Retail Shop', 'IT Office Floor 1500 sqft', 'Corner Showroom Space'],
    price: [2500000, 22000000],
    step: 100000,
  },
  'real_estate.pg_hostel': {
    items: ['Ladies PG Single Room', 'Executive Hostel Double Sharing', 'Gents PG with Wi-Fi'],
    price: [4000, 9500],
    step: 500,
  },
  'motors.car': {
    items: ['Maruti Baleno Delta', 'Hyundai Creta SX', 'Toyota Glanza G', 'Honda Amaze VX', 'Tata Altroz XZ'],
    price: [320000, 1650000],
    step: 5000,
  },
  'motors.bike': {
    items: ['Royal Enfield Hunter 350', 'Honda CB350', 'Yamaha MT-15', 'TVS Apache RTR 160', 'Bajaj Dominar 400'],
    price: [45000, 240000],
    step: 1000,
  },
  'motors.scooter': {
    items: ['Honda Activa 125', 'Ather 450S', 'TVS Ntorq 125', 'Suzuki Burgman Street', 'Yamaha Fascino 125'],
    price: [32000, 145000],
    step: 1000,
  },
  'motors.commercial_vehicle': {
    items: ['Tata Ace Gold', 'Mahindra Supro Profit Truck', 'Piaggio Ape Cargo'],
    price: [180000, 820000],
    step: 5000,
  },
  'motors.bicycle': {
    items: ['Trek Marlin 5', 'Btwin Rockrider ST30', 'Montra Downtown Hybrid'],
    price: [3500, 28000],
    step: 500,
  },
  'motors.spare_parts': {
    items: ['15-Inch Alloy Wheel Set', 'LED Projector Headlamp Pair', 'Rear Disc Brake Kit'],
    price: [800, 18000],
    step: 100,
  },
  'gadgets.mobile': {
    items: ['iPhone 14 128GB', 'Google Pixel 7a', 'Samsung Galaxy S23', 'OnePlus Nord CE 3', 'Xiaomi 13 Pro'],
    price: [12000, 68000],
    step: 500,
  },
  'gadgets.tablet': {
    items: ['iPad Air M1', 'Samsung Galaxy Tab S9 FE', 'Xiaomi Pad 6'],
    price: [12000, 52000],
    step: 500,
  },
  'gadgets.laptop': {
    items: ['MacBook Air M2', 'ASUS Vivobook 15', 'Dell Latitude 5420', 'HP Envy x360', 'Lenovo Legion 5'],
    price: [22000, 95000],
    step: 1000,
  },
  'gadgets.camera': {
    items: ['Sony ZV-E10 Mirrorless', 'Nikon D5600 DSLR Kit', 'Canon EOS R50'],
    price: [18000, 82000],
    step: 1000,
  },
  'gadgets.smartwatch': {
    items: ['Apple Watch Series 8', 'Garmin Forerunner 55', 'Samsung Galaxy Watch 6'],
    price: [3500, 28000],
    step: 500,
  },
  'gadgets.audio': {
    items: ['AirPods Pro 2nd Gen', 'Bose QuietComfort 45', 'Marshall Emberton II'],
    price: [2500, 22000],
    step: 250,
  },
  'gadgets.gaming': {
    items: ['PlayStation 5 Slim', 'Xbox Series X', 'Steam Deck 256GB'],
    price: [18000, 49000],
    step: 500,
  },
  'gadgets.accessories': {
    items: ['Keychron K2 Mechanical Keyboard', 'Logitech MX Master 3S', 'Anker 65W GaN Charger'],
    price: [600, 7500],
    step: 100,
  },
  'appliances.refrigerator': {
    items: ['LG 260L Convertible Fridge', 'Samsung 324L Double Door', 'Haier 195L Direct Cool'],
    price: [7500, 36000],
    step: 500,
  },
  'appliances.washing_machine': {
    items: ['Bosch 7kg Front Load', 'IFB 6.5kg Fully Automatic', 'LG 7kg Top Load Inverter'],
    price: [5500, 31000],
    step: 500,
  },
  'appliances.air_conditioner': {
    items: ['Mitsubishi 1.5 Ton Split AC', 'Blue Star 1.5 Ton Inverter AC', 'LG 1 Ton Dual Inverter'],
    price: [12000, 44000],
    step: 500,
  },
  'appliances.television': {
    items: ['LG 55 inch 4K OLED', 'Samsung Crystal 43 inch', 'TCL 50 inch Google TV'],
    price: [8000, 52000],
    step: 500,
  },
  'appliances.microwave': {
    items: ['LG 28L Convection Microwave', 'Samsung 23L Solo Oven', 'IFB 20L Grill Microwave'],
    price: [2500, 12000],
    step: 250,
  },
  'appliances.water_purifier': {
    items: ['AO Smith Z5 RO+UV', 'Kent Pearl Mineral RO', 'Aquaguard Aura RO'],
    price: [2500, 12500],
    step: 250,
  },
  'appliances.kitchen': {
    items: ['Bosch Mixer Grinder 1000W', 'Philips Digital Air Fryer', 'Butterfly 3-Burner Glass Hob'],
    price: [1200, 8500],
    step: 100,
  },
  'appliances.other': {
    items: ['Atomberg BLDC Ceiling Fan', 'Racold 15L Storage Geyser', 'Dyson V8 Cordless Vacuum'],
    price: [1200, 19500],
    step: 100,
  },
  'furniture.sofa': {
    items: ['Urban Ladder 3-Seater Sofa', 'Teak Wood L-Shape Sofa', 'Single Leather Recliner'],
    price: [4500, 48000],
    step: 500,
  },
  'furniture.bed': {
    items: ['Nilambur Teak Queen Cot', 'King Size Box Bed', 'Wakefit Orthopedic Queen Mattress'],
    price: [4000, 39000],
    step: 500,
  },
  'furniture.wardrobe': {
    items: ['Godrej 3-Door Steel Almirah', 'Engineered Wood Sliding Wardrobe', '2-Door Teak Wardrobe'],
    price: [3500, 32000],
    step: 500,
  },
  'furniture.dining': {
    items: ['6-Seater Teak Dining Table', '4-Seater Compact Dining Set', 'Marble Top Dining Table'],
    price: [5500, 44000],
    step: 500,
  },
  'furniture.table_chair': {
    items: ['Height Adjustable Study Desk', 'Wooden Coffee Table', 'Foldable Dining Chairs Pair'],
    price: [1000, 14000],
    step: 100,
  },
  'furniture.office': {
    items: ['Featherlite Mesh Office Chair', 'Corner WFH Workstation', 'Steel Filing Cabinet 4-Drawer'],
    price: [2200, 22000],
    step: 250,
  },
  'furniture.decor': {
    items: ['Traditional Brass Nilavilakku', 'Wooden Wall Mirror', 'Minimalist Standing Lamp'],
    price: [500, 8500],
    step: 50,
  },
  'furniture.other': {
    items: ['5-Tier Wooden Bookshelf', 'Entryway Shoe Cabinet', 'Balcony Swing Chair'],
    price: [900, 11500],
    step: 100,
  },
};

const CONDITION_CYCLE: readonly ItemCondition[] = [
  'LIKE_NEW',
  'GOOD',
  'GOOD',
  'FAIR',
  'NEW',
  'LIKE_NEW',
  'GOOD',
  'FAIR',
];

const EN_OPENERS = [
  'Well maintained, relocating from Thiruvananthapuram',
  'Single owner, direct sale with zero brokerage',
  'Gently used near Technopark corridor',
  'Urgent sale — moving out next week',
  'Excellent working condition, bill/docs ready',
  'Clean item, inspection welcome in daylight',
] as const;

const ML_OPENERS = [
  'നന്നായി സൂക്ഷിച്ചതാണ്, സ്ഥലംമാറ്റം കാരണം വിൽക്കുന്നു',
  'ഒറ്റ ഉടമ, ബ്രോക്കർമാർ വേണ്ട',
  'ടെക്നോപാർക്ക് സമീപത്ത് ഉപയോഗിച്ചിരുന്നത്',
  'അത്യാവശ്യ വിൽപ്പന — ഉടൻ മാറുകയാണ്',
  'മികച്ച അവസ്ഥ, നേരിട്ട് കണ്ടു പരിശോധിക്കാം',
] as const;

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

function buildAttributes(
  cat: SeedCategoryDef,
  rng: () => number,
  listingType: ListingType,
  item: string,
): Record<string, string | number | boolean> {
  const brand = item.split(' ')[0] ?? 'Generic';
  switch (cat.modeKey) {
    case 'real_estate': {
      const attrs: Record<string, string | number | boolean> = {
        area_unit: 'cents',
        area_value: Math.round((3.5 + rng() * 18) * 10) / 10,
        facing: pick(rng, ['N', 'E', 'S', 'W']),
        road_width_ft: pick(rng, [12, 16, 20, 24]),
        ownership: 'freehold',
      };
      if (cat.key !== 'real_estate.land' && cat.key !== 'real_estate.commercial_space') {
        attrs.bedrooms = 1 + Math.floor(rng() * 4);
        attrs.bathrooms = 1 + Math.floor(rng() * 3);
        attrs.built_up_sqft = 600 + Math.floor(rng() * 2000);
        attrs.furnishing = pick(rng, ['unfurnished', 'semi', 'full']);
      }
      if (listingType === 'RENT') {
        attrs.deposit_inr = roundTo(20000 + rng() * 120000, 5000);
      }
      return attrs;
    }
    case 'motors':
      return {
        brand,
        model: item.split(' ').slice(1).join(' ') || item,
        year: 2016 + Math.floor(rng() * 9),
        km_driven: roundTo(4000 + rng() * 75000, 500),
        fuel: pick(rng, ['petrol', 'diesel', 'electric', 'petrol']),
      };
    case 'gadgets':
      return {
        brand,
        warranty_months_left: Math.floor(rng() * 12),
        box_available: rng() > 0.35,
        age_years: Math.floor(rng() * 4),
      };
    case 'appliances':
      return {
        brand,
        age_years: Math.floor(rng() * 5),
        warranty_months_left: Math.floor(rng() * 18),
        energy_rating: pick(rng, ['3', '4', '5']),
      };
    default:
      return {
        material: pick(rng, ['teak', 'rosewood', 'engineered_wood', 'metal', 'fabric']),
        age_years: Math.floor(rng() * 6),
        assembly_required: rng() > 0.65,
      };
  }
}

function buildBetaListings(): SeedListingDef[] {
  const rng = createMulberry32(BETA_SEED_BASE);
  const sellers = SEED_USERS.filter((u) => u.role === 'USER');
  const dealers = sellers.filter((u) => u.isDealer);
  const out: SeedListingDef[] = [];
  let globalIdx = 0;

  for (const quota of MODE_QUOTAS) {
    for (let k = 0; k < quota.count; k += 1) {
      const catKey = quota.categoryKeys[k % quota.categoryKeys.length]!;
      const cat = CATEGORY_BY_KEY.get(catKey);
      if (!cat) throw new Error(`Missing category ${catKey}`);
      const entry = BETA_CATALOG[cat.key];
      if (!entry) throw new Error(`Missing beta catalog entry for ${cat.key}`);

      const localitySlug = BETA_LOCALITY_SLUGS[globalIdx % BETA_LOCALITY_SLUGS.length]!;
      const localityDef = LOCALITY_BY_SLUG.get(localitySlug);
      if (!localityDef) throw new Error(`Missing locality ${localitySlug}`);

      const language: 'en' | 'ml' = globalIdx % 4 === 3 ? 'ml' : 'en'; // exact 75% en / 25% ml
      const item = pick(rng, entry.items);
      const sellerPool =
        (cat.modeKey === 'motors' || cat.modeKey === 'real_estate') && rng() < 0.35 && dealers.length > 0
          ? dealers
          : sellers;
      const seller = sellerPool[globalIdx % sellerPool.length];
      if (!seller) throw new Error('No seller available');

      let listingType: ListingType = 'SALE';
      const roll = rng();
      if (cat.allowsRent && (!cat.allowsSale || roll < 0.28)) listingType = 'RENT';
      else if (cat.allowsGiveaway && roll > 0.95) listingType = 'GIVEAWAY';
      if (!cat.allowsSale && listingType === 'SALE') listingType = 'RENT';

      let priceInr: number;
      if (listingType === 'GIVEAWAY') {
        priceInr = 0;
      } else if (listingType === 'RENT') {
        priceInr =
          cat.key === 'real_estate.pg_hostel'
            ? roundTo(entry.price[0] + rng() * (entry.price[1] - entry.price[0]), entry.step)
            : roundTo(9000 + rng() * 42000, 500);
      } else {
        priceInr = roundTo(entry.price[0] + rng() * (entry.price[1] - entry.price[0]), entry.step);
      }

      const precision: LocationPrecision =
        cat.modeKey === 'real_estate' && rng() < 0.2 ? 'EXACT' : 'APPROXIMATE';

      // Keep offset compact so every point remains strictly onshore inside TVM localities
      const lat = Number((localityDef.lat + (rng() - 0.5) * 0.012).toFixed(6));
      const lng = Number((localityDef.lng + (rng() - 0.5) * 0.012).toFixed(6));

      const seq = String(globalIdx + 1).padStart(3, '0');
      const id = seedUuid(`beta_listing:${seq}`);
      const condition: ItemCondition | null =
        cat.modeKey === 'real_estate'
          ? null
          : (CONDITION_CYCLE[(globalIdx + Math.floor(rng() * 3)) % CONDITION_CYCLE.length] ?? 'GOOD');

      const typeLabel =
        listingType === 'RENT' ? 'for rent' : listingType === 'GIVEAWAY' ? 'free giveaway' : 'for sale';
      const title =
        language === 'en'
          ? `${item} ${typeLabel} in ${localityDef.nameEn}`
          : `${item} - ${cat.nameMl} (${localityDef.nameMl})`;
      const description =
        language === 'en'
          ? `${pick(rng, EN_OPENERS)}. ${item} ${typeLabel} at ${localityDef.nameEn}, Thiruvananthapuram. Verified beta supply ref #B-${seq}.`
          : `${pick(rng, ML_OPENERS)}. ${item} ${localityDef.nameMl} പ്രദേശത്ത് ലഭ്യമാണ്. ബീറ്റ റഫറൻസ് #B-${seq}.`;

      const media: SeedMediaDef[] = [];
      for (let m = 0; m < 3; m += 1) {
        const key = `seed/beta/${id}/${String(m)}.jpg`;
        media.push({
          id: seedUuid(`beta_media:${seq}:${String(m)}`),
          listingId: id,
          sortOrder: m,
          objectKeyRaw: `raw/${key}`,
          urlThumb: `https://cdn.sellox.local/thumb/${key}`,
          urlCard: `https://cdn.sellox.local/card/${key}`,
          urlFull: `https://cdn.sellox.local/full/${key}`,
          mimeType: 'image/jpeg',
          sizeBytes: 190_000 + Math.floor(rng() * 820_000),
          width: 1280,
          height: 960,
          phash: randomPhash(rng),
          takenInApp: rng() > 0.45,
          blurhash: BLURHASH,
        });
      }

      const verdictRoll = rng();
      out.push({
        index: 1000 + globalIdx,
        id,
        publicCode: generateDeterministicPublicCode(`beta_listing:${seq}`),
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
        status: 'ACTIVE',
        title,
        description,
        language,
        priceInr,
        negotiable: rng() > 0.25,
        openToExchange: cat.modeKey === 'gadgets' && rng() > 0.78,
        condition,
        attributes: buildAttributes(cat, rng, listingType, item),
        lat,
        lng,
        locationPrecision: precision,
        fuzzEpoch: 0,
        boundaryGeoJson: null,
        priceVerdict:
          listingType === 'GIVEAWAY'
            ? 'UNKNOWN'
            : verdictRoll < 0.36
              ? 'GOOD'
              : verdictRoll < 0.76
                ? 'FAIR'
                : verdictRoll < 0.92
                  ? 'HIGH'
                  : 'UNKNOWN',
        riskScore: Math.floor(rng() * 20),
        riskLevel: 'LOW',
        viewsCount: Math.floor(rng() * 320),
        savesCount: Math.floor(rng() * 22),
        publishedDaysAgo: 1 + Math.floor(rng() * Math.min(cat.listingValidityDays - 2, 20)),
        validityDays: cat.listingValidityDays,
        media,
      });

      globalIdx += 1;
    }
  }

  return out;
}

export const BETA_SEED_LISTINGS: readonly SeedListingDef[] = buildBetaListings();
export { buildEmbedding };
