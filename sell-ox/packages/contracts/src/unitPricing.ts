import type { ListingType } from './enums.js';
import type { PricePerUnitDisplay } from './envelopes.js';
import type { ListingCardSpecDto } from './dto/listings.js';

export type CategoryPricingKind = 'PRIMARY_UNIT' | 'AREA_RATE' | 'NONE';

export interface ResolvedUnitPricing {
  readonly kind: Exclude<CategoryPricingKind, 'NONE'>;
  /** Whole-rupee per-unit rate (`>= 1`). */
  readonly value: number;
  /** Canonical singular unit label (`cent`, `acre`, `sqft`, `sqm`, `sqft/mo`, `unit`, `piece`, `kg`, etc.). */
  readonly unit: string;
  /** Human-readable plural unit label (`cents`, `acres`, `sq.ft`, `sq.m`, `units`, `pieces`, `kg`, etc.). */
  readonly unitPlural: string;
  /** Underlying quantity or area divisor (`> 0`). */
  readonly quantity: number;
  /** `true` when per-unit rate is the primary market quote (e.g. `real_estate.land` per cent, multi-unit wholesale lot). */
  readonly isPrimaryUnitRate: boolean;
  /** Clean display string for cards & detail badges (e.g. `₹7.5 L/cent`, `₹4,533/sqft`, `₹180/piece`). */
  readonly formatted: string;
  /** Exact full-precision display string for detail hero/breakdown (e.g. `₹7,50,000 / cent`). */
  readonly exactFormatted: string;
  /** Ultra-compact string for map pins on primary unit categories (e.g. `₹7.5L/cent`, `₹1.8k/sqft`). */
  readonly pinFormatted: string;
}

export interface ResolveUnitPricingInput {
  readonly categoryKey: string;
  readonly modeKey?: string | null | undefined;
  readonly listingType: ListingType;
  readonly priceInr: number;
  readonly attributes?: Readonly<Record<string, unknown>> | null | undefined;
  readonly boundaryAreaCent?: number | null | undefined;
}

export interface BuildCardSpecsInput {
  readonly categoryKey: string;
  readonly modeKey?: string | null | undefined;
  readonly listingType?: ListingType | null | undefined;
  readonly attributes?: Readonly<Record<string, unknown>> | null | undefined;
  readonly boundaryAreaCent?: number | null | undefined;
}

const SINGLE_ITEM_MODE_PREFIXES = [
  'gadgets.',
  'motors.',
  'appliances.',
  'furniture.',
  'fashion.',
  'hobbies.',
  'free.',
] as const;

const LIVE_PET_CATEGORIES = new Set([
  'pets.dogs',
  'pets.cats',
  'pets.fish_aquarium',
  'pets.birds_legal',
  'pets.adoption',
]);

function toPositiveNumber(val: unknown): number | null {
  if (typeof val === 'number' && Number.isFinite(val) && val > 0) {
    return val;
  }
  if (typeof val === 'string' && val.trim().length > 0) {
    const parsed = Number(val.trim());
    if (Number.isFinite(parsed) && parsed > 0) {
      return parsed;
    }
  }
  return null;
}

function trimTrailingZeros(fixed: string): string {
  return fixed.replace(/\.0+$/, '').replace(/(\.\d*[1-9])0+$/, '$1');
}

export function formatExactUnitInr(amountInr: number): string {
  const rounded = Math.max(0, Math.round(amountInr));
  return `₹${new Intl.NumberFormat('en-IN', { maximumFractionDigits: 0 }).format(rounded)}`;
}

/**
 * Formats an INR unit rate cleanly:
 * - `>= 1 Cr`: `₹1.25 Cr`
 * - `>= 1 L`: `₹7.5 L`
 * - `< 1 L`: exact Indian commas (`₹4,533`, `₹450`) so per-sqft and per-unit rates never lose precision.
 */
export function formatReadableUnitInr(amountInr: number): string {
  const rounded = Math.max(0, Math.round(amountInr));
  if (rounded >= 10_000_000) {
    return `₹${trimTrailingZeros((rounded / 10_000_000).toFixed(2))} Cr`;
  }
  if (rounded >= 100_000) {
    return `₹${trimTrailingZeros((rounded / 100_000).toFixed(2))} L`;
  }
  return formatExactUnitInr(rounded);
}

/**
 * Ultra-compact INR formatter for map pin labels (`<= ~12 chars`).
 */
export function formatPinCompactInr(amountInr: number): string {
  const rounded = Math.max(0, Math.round(amountInr));
  if (rounded >= 10_000_000) {
    return `₹${trimTrailingZeros((rounded / 10_000_000).toFixed(1))}Cr`;
  }
  if (rounded >= 100_000) {
    return `₹${trimTrailingZeros((rounded / 100_000).toFixed(1))}L`;
  }
  if (rounded >= 1_000) {
    return `₹${trimTrailingZeros((rounded / 1_000).toFixed(1))}k`;
  }
  return `₹${rounded}`;
}

export function normalizeAreaUnitLabels(rawUnit: unknown): {
  readonly singular: 'cent' | 'acre' | 'sqft' | 'sqm';
  readonly plural: string;
} {
  const norm = typeof rawUnit === 'string' ? rawUnit.trim().toLowerCase() : '';
  if (norm === 'acre' || norm === 'acres') {
    return { singular: 'acre', plural: 'acres' };
  }
  if (norm === 'sqft' || norm === 'sq_ft' || norm === 'sq.ft') {
    return { singular: 'sqft', plural: 'sq.ft' };
  }
  if (norm === 'sqm' || norm === 'sq_m' || norm === 'sq.m') {
    return { singular: 'sqm', plural: 'sq.m' };
  }
  return { singular: 'cent', plural: 'cents' };
}

export function normalizeLotUnitLabels(rawUnit: unknown): {
  readonly singular: string;
  readonly plural: string;
} {
  const norm = typeof rawUnit === 'string' ? rawUnit.trim().toLowerCase() : '';
  switch (norm) {
    case 'piece':
    case 'pieces':
    case 'pc':
    case 'pcs':
      return { singular: 'piece', plural: 'pieces' };
    case 'pack':
    case 'packs':
      return { singular: 'pack', plural: 'packs' };
    case 'box':
    case 'boxes':
      return { singular: 'box', plural: 'boxes' };
    case 'kg':
    case 'kgs':
      return { singular: 'kg', plural: 'kg' };
    case 'ton':
    case 'tons':
    case 'tonne':
      return { singular: 'ton', plural: 'tons' };
    case 'litre':
    case 'litres':
    case 'liter':
      return { singular: 'litre', plural: 'litres' };
    case 'meter':
    case 'meters':
    case 'metre':
      return { singular: 'meter', plural: 'meters' };
    default:
      return { singular: 'unit', plural: 'units' };
  }
}

/**
 * Classifies whether a category uses per-unit pricing (`PRIMARY_UNIT` or `AREA_RATE`)
 * vs. strictly exact single-item pricing (`NONE`).
 *
 * Single discrete products (smartphones, laptops, gadgets, cars, bikes, scooters,
 * refrigerators, ACs, TVs, washing machines, furniture, clothing, books, live pets)
 * ALWAYS return `'NONE'` — technical specs like `128 GB`, `260 L`, `1.5 Ton`, or
 * `18,000 km` are product specifications, never sellable quantity units.
 */
export function classifyCategoryPricingKind(
  categoryKey: string,
  listingType: ListingType,
): CategoryPricingKind {
  if (listingType === 'GIVEAWAY') {
    return 'NONE';
  }
  const key = categoryKey.trim().toLowerCase();
  if (!key) {
    return 'NONE';
  }

  for (const prefix of SINGLE_ITEM_MODE_PREFIXES) {
    if (key.startsWith(prefix)) {
      return 'NONE';
    }
  }
  if (LIVE_PET_CATEGORIES.has(key)) {
    return 'NONE';
  }

  if (key === 'real_estate.land' && listingType === 'SALE') {
    return 'PRIMARY_UNIT';
  }
  if (key === 'commercial.wholesale_lot' && listingType === 'SALE') {
    return 'PRIMARY_UNIT';
  }
  if (key === 'real_estate.commercial_space' && (listingType === 'SALE' || listingType === 'RENT')) {
    return 'AREA_RATE';
  }
  if (
    (key === 'real_estate.house' ||
      key === 'real_estate.apartment' ||
      key === 'real_estate.villa') &&
    listingType === 'SALE'
  ) {
    return 'AREA_RATE';
  }

  return 'NONE';
}

function resolveUnitValue(
  priceInr: number,
  quantity: number,
  storedPerUnit: number | null,
): number {
  const derived = Math.round(priceInr / quantity);
  if (storedPerUnit !== null && storedPerUnit >= 1) {
    const reconstructed = storedPerUnit * quantity;
    const tolerance = Math.max(50, priceInr * 0.02);
    if (Math.abs(reconstructed - priceInr) <= tolerance) {
      return Math.round(storedPerUnit);
    }
  }
  return Math.max(1, derived);
}

/**
 * Resolves canonical per-unit pricing for unit-bearing listings, or `null` for all
 * single-item discrete products (`gadgets.*`, `motors.*`, `appliances.*`, `furniture.*`, etc.).
 */
export function resolveListingUnitPricing(
  input: ResolveUnitPricingInput,
): ResolvedUnitPricing | null {
  if (
    input.listingType === 'GIVEAWAY' ||
    !Number.isFinite(input.priceInr) ||
    input.priceInr <= 0
  ) {
    return null;
  }

  const key = input.categoryKey.trim().toLowerCase();
  const attrs = input.attributes ?? {};
  const storedPerUnit = toPositiveNumber(attrs.price_per_unit_inr);
  const kind = classifyCategoryPricingKind(key, input.listingType);

  // 1. Plots & Land (`real_estate.land`) — primary per-cent (or chosen area_unit) rate
  if (key === 'real_estate.land' && input.listingType === 'SALE') {
    const explicitArea =
      toPositiveNumber(attrs.area_value) ??
      toPositiveNumber(attrs.area_cent) ??
      toPositiveNumber(attrs.plot_area_cents) ??
      toPositiveNumber(attrs.area);
    const hasExplicitArea = explicitArea !== null;
    const boundaryCent = toPositiveNumber(input.boundaryAreaCent);
    const quantity = explicitArea ?? boundaryCent;

    if (quantity === null || quantity <= 0) {
      if (storedPerUnit !== null && storedPerUnit >= 1) {
        const unitMeta = normalizeAreaUnitLabels(attrs.price_unit ?? attrs.area_unit ?? 'cents');
        const value = Math.round(storedPerUnit);
        return {
          kind: 'PRIMARY_UNIT',
          value,
          unit: unitMeta.singular,
          unitPlural: unitMeta.plural,
          quantity: 1,
          isPrimaryUnitRate: true,
          formatted: `${formatReadableUnitInr(value)}/${unitMeta.singular}`,
          exactFormatted: `${formatExactUnitInr(value)} / ${unitMeta.singular}`,
          pinFormatted: `${formatPinCompactInr(value)}/${unitMeta.singular}`,
        };
      }
      return null;
    }

    const rawUnit = hasExplicitArea ? (attrs.area_unit ?? 'cents') : 'cents';
    const unitMeta = normalizeAreaUnitLabels(rawUnit);
    const value = resolveUnitValue(input.priceInr, quantity, storedPerUnit);

    return {
      kind: 'PRIMARY_UNIT',
      value,
      unit: unitMeta.singular,
      unitPlural: unitMeta.plural,
      quantity: Number(quantity.toFixed(2)),
      isPrimaryUnitRate: true,
      formatted: `${formatReadableUnitInr(value)}/${unitMeta.singular}`,
      exactFormatted: `${formatExactUnitInr(value)} / ${unitMeta.singular}`,
      pinFormatted: `${formatPinCompactInr(value)}/${unitMeta.singular}`,
    };
  }

  // 2. Wholesale & Bulk Multi-Quantity Lots (`commercial.wholesale_lot`, or explicit `lot_quantity > 1` on commercial/pet bulk)
  if (
    input.listingType === 'SALE' &&
    (key === 'commercial.wholesale_lot' ||
      key.startsWith('commercial.') ||
      key === 'pets.food_accessories')
  ) {
    const lotQty =
      toPositiveNumber(attrs.lot_quantity) ??
      toPositiveNumber(attrs.quantity) ??
      toPositiveNumber(attrs.unit_count);
    // Single-machine / single-bag listings (`qty <= 1` or absent) are single items => exact total price (`null`)!
    if (lotQty !== null && lotQty > 1) {
      const unitMeta = normalizeLotUnitLabels(attrs.lot_unit ?? attrs.price_unit ?? 'unit');
      const value = resolveUnitValue(input.priceInr, lotQty, storedPerUnit);
      return {
        kind: 'PRIMARY_UNIT',
        value,
        unit: unitMeta.singular,
        unitPlural: unitMeta.plural,
        quantity: Math.round(lotQty * 100) / 100,
        isPrimaryUnitRate: true,
        formatted: `${formatReadableUnitInr(value)}/${unitMeta.singular}`,
        exactFormatted: `${formatExactUnitInr(value)} / ${unitMeta.singular}`,
        pinFormatted: `${formatPinCompactInr(value)}/${unitMeta.singular}`,
      };
    }
    return null;
  }

  if (kind === 'NONE') {
    return null;
  }

  // 3. Commercial Space (`real_estate.commercial_space`, SALE or RENT)
  if (key === 'real_estate.commercial_space') {
    const areaVal =
      toPositiveNumber(attrs.area_value) ??
      toPositiveNumber(attrs.built_up_sqft) ??
      toPositiveNumber(attrs.area_sqft_normalized);
    if (areaVal === null || areaVal <= 0) {
      return null;
    }
    const baseUnit = normalizeAreaUnitLabels(
      attrs.area_value !== undefined ? (attrs.area_unit ?? 'sqft') : 'sqft',
    );
    const unit =
      input.listingType === 'RENT' ? `${baseUnit.singular}/mo` : baseUnit.singular;
    const value = resolveUnitValue(input.priceInr, areaVal, storedPerUnit);
    return {
      kind: 'AREA_RATE',
      value,
      unit,
      unitPlural: baseUnit.plural,
      quantity: Number(areaVal.toFixed(2)),
      isPrimaryUnitRate: false,
      formatted: `${formatReadableUnitInr(value)}/${unit}`,
      exactFormatted: `${formatExactUnitInr(value)} / ${unit}`,
      pinFormatted: `${formatPinCompactInr(value)}/${unit}`,
    };
  }

  // 4. Residential Buildings (`real_estate.house`, `apartment`, `villa` on SALE)
  if (
    (key === 'real_estate.house' ||
      key === 'real_estate.apartment' ||
      key === 'real_estate.villa') &&
    input.listingType === 'SALE'
  ) {
    const builtUpSqft =
      toPositiveNumber(attrs.built_up_sqft) ??
      toPositiveNumber(attrs.carpet_sqft) ??
      toPositiveNumber(attrs.area_sqft);
    if (builtUpSqft !== null && builtUpSqft > 0) {
      const value = resolveUnitValue(input.priceInr, builtUpSqft, storedPerUnit);
      return {
        kind: 'AREA_RATE',
        value,
        unit: 'sqft',
        unitPlural: 'sq.ft',
        quantity: Math.round(builtUpSqft),
        isPrimaryUnitRate: false,
        formatted: `${formatReadableUnitInr(value)}/sqft`,
        exactFormatted: `${formatExactUnitInr(value)} / sq.ft`,
        pinFormatted: `${formatPinCompactInr(value)}/sqft`,
      };
    }
  }

  return null;
}

/**
 * Converts `resolveListingUnitPricing(...)` directly into `PriceDisplay.pricePerUnit` DTO shape.
 */
export function toPricePerUnitDisplayDto(
  input: ResolveUnitPricingInput,
): PricePerUnitDisplay | null {
  const resolved = resolveListingUnitPricing(input);
  if (!resolved) {
    return null;
  }
  return {
    value: resolved.value,
    unit: resolved.unit,
    formatted: resolved.formatted,
  };
}

function humanizeToken(raw: unknown): string {
  const str = String(raw ?? '').trim();
  if (!str) return '';
  return str
    .replace(/_/g, ' ')
    .replace(/\b\w/g, (ch) => ch.toUpperCase());
}

function formatQty(numVal: number): string {
  if (Number.isInteger(numVal)) {
    return new Intl.NumberFormat('en-IN').format(numVal);
  }
  return trimTrailingZeros(numVal.toFixed(2));
}

/**
 * Builds up to 3 concise, category-appropriate `ListingCardSpecDto` items for cards and detail summaries.
 */
export function buildListingCardSpecs(
  input: BuildCardSpecsInput,
): ListingCardSpecDto[] {
  const key = input.categoryKey.trim().toLowerCase();
  const attrs = input.attributes ?? {};
  const specs: ListingCardSpecDto[] = [];

  const pushSpec = (specKey: string, label: string, valueText: string | null | undefined) => {
    if (specs.length >= 3) return;
    const cleaned = valueText?.trim();
    if (!cleaned) return;
    specs.push({ key: specKey, label, valueText: cleaned });
  };

  if (key === 'real_estate.land') {
    const areaVal = toPositiveNumber(attrs.area_value) ?? toPositiveNumber(input.boundaryAreaCent);
    if (areaVal !== null) {
      const unitMeta = normalizeAreaUnitLabels(
        attrs.area_value !== undefined ? (attrs.area_unit ?? 'cents') : 'cents',
      );
      const unitLabel = areaVal === 1 ? unitMeta.singular : unitMeta.plural;
      pushSpec('area', 'Plot Area', `${formatQty(areaVal)} ${humanizeToken(unitLabel)}`);
    }
    if (typeof attrs.plot_type === 'string') {
      pushSpec('plot_type', 'Type', humanizeToken(attrs.plot_type));
    }
    if (typeof attrs.facing === 'string') {
      pushSpec('facing', 'Facing', `${humanizeToken(attrs.facing)} Facing`);
    }
    const roadFt = toPositiveNumber(attrs.road_width_ft);
    if (roadFt !== null) {
      pushSpec('road_width_ft', 'Road', `${formatQty(roadFt)} ft road`);
    } else if (typeof attrs.road_access === 'string') {
      pushSpec('road_access', 'Access', humanizeToken(attrs.road_access));
    }
    return specs;
  }

  if (
    key === 'real_estate.house' ||
    key === 'real_estate.apartment' ||
    key === 'real_estate.villa'
  ) {
    const rawBedrooms = attrs.bedrooms ?? attrs.bhk;
    if (typeof rawBedrooms === 'number' && Number.isFinite(rawBedrooms) && rawBedrooms > 0) {
      pushSpec('bhk', 'BHK', `${Math.round(rawBedrooms)} BHK`);
    } else if (typeof rawBedrooms === 'string' && rawBedrooms.trim()) {
      const trimmed = rawBedrooms.trim();
      const norm = trimmed.toLowerCase();
      const bhkText =
        norm === '1rk'
          ? '1 RK'
          : norm.endsWith('bhk')
            ? trimmed.toUpperCase()
            : `${trimmed.replace('plus', '+')} BHK`;
      pushSpec('bhk', 'BHK', bhkText);
    }
    const sqft = toPositiveNumber(attrs.built_up_sqft);
    if (sqft !== null) {
      pushSpec('built_up_sqft', 'Built-up', `${formatQty(Math.round(sqft))} sq.ft`);
    }
    const plotCents = toPositiveNumber(attrs.plot_area_cents) ?? toPositiveNumber(input.boundaryAreaCent);
    const areaVal = toPositiveNumber(attrs.area_value);
    if (plotCents !== null && key !== 'real_estate.apartment') {
      pushSpec('plot_area_cents', 'Plot', `${formatQty(plotCents)} cents`);
    } else if (areaVal !== null) {
      const unitMeta = normalizeAreaUnitLabels(
        attrs.area_unit ?? (key === 'real_estate.apartment' ? 'sqft' : 'cents'),
      );
      const unitLabel = areaVal === 1 ? unitMeta.singular : unitMeta.plural;
      const isPlotUnit = unitMeta.singular === 'cent' || unitMeta.singular === 'acre';
      if (isPlotUnit || sqft === null) {
        pushSpec(
          'area_value',
          isPlotUnit ? 'Plot' : 'Area',
          `${formatQty(areaVal)} ${unitLabel}`,
        );
      }
    }
    if (typeof attrs.furnishing === 'string') {
      pushSpec('furnishing', 'Furnishing', humanizeToken(attrs.furnishing));
    }
    return specs;
  }

  if (key === 'real_estate.commercial_space') {
    if (typeof attrs.commercial_type === 'string') {
      pushSpec('commercial_type', 'Space', humanizeToken(attrs.commercial_type));
    }
    const areaVal = toPositiveNumber(attrs.area_value);
    if (areaVal !== null) {
      const unitMeta = normalizeAreaUnitLabels(attrs.area_unit ?? 'sqft');
      pushSpec('area_value', 'Area', `${formatQty(areaVal)} ${unitMeta.plural}`);
    }
    if (typeof attrs.furnishing === 'string') {
      pushSpec('furnishing', 'Fit-out', humanizeToken(attrs.furnishing));
    }
    return specs;
  }

  if (key === 'real_estate.pg_hostel') {
    if (typeof attrs.gender_allowed === 'string') {
      pushSpec('gender_allowed', 'For', humanizeToken(attrs.gender_allowed));
    } else if (typeof attrs.tenant_preference === 'string') {
      pushSpec('tenant_preference', 'For', humanizeToken(attrs.tenant_preference));
    }
    if (typeof attrs.sharing_type === 'string') {
      pushSpec('sharing_type', 'Sharing', humanizeToken(attrs.sharing_type));
    }
    if (typeof attrs.food_included === 'boolean') {
      pushSpec('food_included', 'Food', attrs.food_included ? 'Food Included' : 'Room Only');
    }
    if (typeof attrs.furnishing === 'string') {
      pushSpec('furnishing', 'Furnishing', humanizeToken(attrs.furnishing));
    }
    const depositInr = toPositiveNumber(attrs.deposit_inr);
    if (depositInr !== null) {
      pushSpec('deposit_inr', 'Deposit', `${formatReadableUnitInr(depositInr)} Deposit`);
    }
    return specs;
  }

  if (key.startsWith('motors.')) {
    const year = toPositiveNumber(attrs.year);
    if (year !== null) {
      pushSpec('year', 'Year', String(Math.round(year)));
    }
    const km = toPositiveNumber(attrs.km_driven);
    if (km !== null) {
      pushSpec('km_driven', 'Driven', `${formatQty(Math.round(km))} km`);
    }
    const fuelVal =
      typeof attrs.fuel_type === 'string'
        ? attrs.fuel_type
        : typeof attrs.fuel === 'string'
          ? attrs.fuel
          : null;
    if (fuelVal) {
      pushSpec('fuel_type', 'Fuel', humanizeToken(fuelVal));
    }
    if (typeof attrs.brand === 'string') {
      pushSpec('brand', 'Brand', attrs.brand);
    }
    return specs;
  }

  if (key.startsWith('gadgets.')) {
    if (typeof attrs.brand === 'string') {
      pushSpec('brand', 'Brand', attrs.brand);
    }
    const storage = toPositiveNumber(attrs.storage_gb);
    if (storage !== null) {
      pushSpec('storage_gb', 'Storage', `${Math.round(storage)} GB`);
    }
    const ram = toPositiveNumber(attrs.ram_gb);
    if (ram !== null) {
      pushSpec('ram_gb', 'RAM', `${Math.round(ram)} GB RAM`);
    }
    const battery = toPositiveNumber(attrs.battery_health_pct);
    if (battery !== null) {
      pushSpec('battery_health_pct', 'Battery', `${Math.round(battery)}% Health`);
    }
    if (attrs.bill_available === true) {
      pushSpec('bill_available', 'Invoice', 'Bill Available');
    }
    return specs;
  }

  if (key.startsWith('appliances.')) {
    if (typeof attrs.brand === 'string') {
      pushSpec('brand', 'Brand', attrs.brand);
    }
    const cap = toPositiveNumber(attrs.capacity_value);
    if (cap !== null) {
      const capUnit = typeof attrs.capacity_unit === 'string' ? humanizeToken(attrs.capacity_unit) : '';
      pushSpec('capacity', 'Capacity', `${formatQty(cap)} ${capUnit}`.trim());
    }
    if (
      typeof attrs.energy_star === 'number' &&
      Number.isFinite(attrs.energy_star) &&
      attrs.energy_star > 0
    ) {
      pushSpec('energy_star', 'Rating', `${Math.round(attrs.energy_star)}★`);
    } else if (
      typeof attrs.energy_star === 'string' &&
      attrs.energy_star.trim() &&
      attrs.energy_star !== 'none'
    ) {
      pushSpec('energy_star', 'Rating', `${attrs.energy_star.trim()}★`);
    }
    return specs;
  }

  if (key.startsWith('furniture.')) {
    if (typeof attrs.material === 'string') {
      pushSpec('material', 'Material', humanizeToken(attrs.material));
    }
    if (typeof attrs.bed_size === 'string') {
      pushSpec('bed_size', 'Size', humanizeToken(attrs.bed_size));
    }
    const seats = toPositiveNumber(attrs.seating_capacity);
    if (seats !== null) {
      pushSpec('seating_capacity', 'Seats', `${Math.round(seats)}-Seater`);
    }
    if (typeof attrs.pickup_size === 'string') {
      pushSpec('pickup_size', 'Pickup', humanizeToken(attrs.pickup_size));
    }
    return specs;
  }

  if (key.startsWith('commercial.')) {
    const lotQty = toPositiveNumber(attrs.lot_quantity);
    if (lotQty !== null && lotQty > 1) {
      const u = normalizeLotUnitLabels(attrs.lot_unit ?? 'unit');
      pushSpec('lot_quantity', 'Quantity', `${formatQty(lotQty)} ${u.plural}`);
    }
    if (typeof attrs.brand === 'string') {
      pushSpec('brand', 'Brand', attrs.brand);
    }
    const year = toPositiveNumber(attrs.year);
    if (year !== null) {
      pushSpec('year', 'Year', String(Math.round(year)));
    }
    if (attrs.gst_invoice_available === true) {
      pushSpec('gst_invoice_available', 'GST', 'GST Invoice');
    }
    return specs;
  }

  // Fallback for fashion, hobbies, pets, free: pick first 3 human-readable primitives
  for (const [attrKey, rawVal] of Object.entries(attrs)) {
    if (specs.length >= 3) break;
    if (
      attrKey === 'non_wildlife_declaration' ||
      attrKey === 'area_sqft_normalized' ||
      attrKey === 'price_per_unit_inr' ||
      attrKey === 'price_unit' ||
      attrKey === 'pricing_basis'
    ) {
      continue;
    }
    if (typeof rawVal === 'string' && rawVal.trim()) {
      pushSpec(attrKey, humanizeToken(attrKey), humanizeToken(rawVal));
    } else if (typeof rawVal === 'number' && Number.isFinite(rawVal)) {
      pushSpec(attrKey, humanizeToken(attrKey), formatQty(rawVal));
    }
  }

  return specs;
}

