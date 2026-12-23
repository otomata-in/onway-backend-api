import { describe, expect, it } from 'vitest';
import {
  buildListingCardSpecs,
  classifyCategoryPricingKind,
  resolveListingUnitPricing,
  toPricePerUnitDisplayDto,
  validateListingAttributesAgainstSchema,
  type CategorySchemaDto,
} from '../src/index.js';

describe('@sellox/contracts — Per-Unit vs Single-Item Pricing Resolver', () => {
  it('resolves primary per-cent pricing for real_estate.land plots', () => {
    expect(classifyCategoryPricingKind('real_estate.land', 'SALE')).toBe('PRIMARY_UNIT');

    const resolved = resolveListingUnitPricing({
      categoryKey: 'real_estate.land',
      modeKey: 'real_estate',
      listingType: 'SALE',
      priceInr: 4_500_000,
      attributes: {
        area_value: 6,
        area_unit: 'cents',
        plot_type: 'residential',
        facing: 'east',
      },
    });

    expect(resolved).not.toBeNull();
    expect(resolved).toMatchObject({
      kind: 'PRIMARY_UNIT',
      value: 750_000,
      unit: 'cent',
      unitPlural: 'cents',
      quantity: 6,
      isPrimaryUnitRate: true,
      formatted: '₹7.5 L/cent',
      exactFormatted: '₹7,50,000 / cent',
      pinFormatted: '₹7.5L/cent',
    });

    expect(
      toPricePerUnitDisplayDto({
        categoryKey: 'real_estate.land',
        listingType: 'SALE',
        priceInr: 4_500_000,
        attributes: { area_value: 6, area_unit: 'cents' },
      }),
    ).toEqual({
      value: 750_000,
      unit: 'cent',
      formatted: '₹7.5 L/cent',
    });

    const specs = buildListingCardSpecs({
      categoryKey: 'real_estate.land',
      attributes: {
        area_value: 6,
        area_unit: 'cents',
        plot_type: 'residential',
        facing: 'east',
      },
    });
    expect(specs[0]).toEqual({
      key: 'area',
      label: 'Plot Area',
      valueText: '6 Cents',
    });
  });

  it('falls back to PostGIS boundaryAreaCent when explicit area_value is omitted on plots', () => {
    const resolved = resolveListingUnitPricing({
      categoryKey: 'real_estate.land',
      listingType: 'SALE',
      priceInr: 5_000_000,
      attributes: {},
      boundaryAreaCent: 10,
    });

    expect(resolved).not.toBeNull();
    expect(resolved?.value).toBe(500_000);
    expect(resolved?.unit).toBe('cent');
    expect(resolved?.formatted).toBe('₹5 L/cent');
  });

  it('resolves secondary per-sqft rate for houses/apartments/commercial spaces and multi-unit rate for wholesale lots', () => {
    const house = resolveListingUnitPricing({
      categoryKey: 'real_estate.house',
      listingType: 'SALE',
      priceInr: 6_750_000,
      attributes: { built_up_sqft: 1500, bhk: '3' },
    });
    expect(house).toMatchObject({
      kind: 'AREA_RATE',
      value: 4_500,
      unit: 'sqft',
      isPrimaryUnitRate: false,
      formatted: '₹4,500/sqft',
    });

    const wholesale = resolveListingUnitPricing({
      categoryKey: 'commercial.wholesale_lot',
      listingType: 'SALE',
      priceInr: 12_500,
      attributes: { lot_quantity: 50, lot_unit: 'piece' },
    });
    expect(wholesale).toMatchObject({
      kind: 'PRIMARY_UNIT',
      value: 250,
      unit: 'piece',
      quantity: 50,
      isPrimaryUnitRate: true,
      formatted: '₹250/piece',
    });
  });

  it('returns strictly null for single discrete products (smartphones, electronics, appliances, vehicles, furniture)', () => {
    expect(classifyCategoryPricingKind('gadgets.mobile', 'SALE')).toBe('NONE');
    expect(classifyCategoryPricingKind('appliances.refrigerator', 'SALE')).toBe('NONE');
    expect(classifyCategoryPricingKind('motors.car', 'SALE')).toBe('NONE');
    expect(classifyCategoryPricingKind('furniture.sofa', 'SALE')).toBe('NONE');

    // 128 GB smartphone => technical spec, NOT a quantity unit
    expect(
      resolveListingUnitPricing({
        categoryKey: 'gadgets.mobile',
        listingType: 'SALE',
        priceInr: 48_000,
        attributes: { brand: 'Apple', model: 'iPhone 15', storage_gb: 128, ram_gb: 6 },
      }),
    ).toBeNull();

    // 260 Litre refrigerator => technical spec, NOT a quantity unit
    expect(
      resolveListingUnitPricing({
        categoryKey: 'appliances.refrigerator',
        listingType: 'SALE',
        priceInr: 14_500,
        attributes: { brand: 'LG', capacity_value: 260, capacity_unit: 'litres' },
      }),
    ).toBeNull();

    // Used car with 24,000 km driven => odometer reading, NOT a quantity unit
    expect(
      resolveListingUnitPricing({
        categoryKey: 'motors.car',
        listingType: 'SALE',
        priceInr: 550_000,
        attributes: { brand: 'Maruti', year: 2021, km_driven: 24_000 },
      }),
    ).toBeNull();

    // Single industrial machine without lot_quantity > 1 => exact item price
    expect(
      resolveListingUnitPricing({
        categoryKey: 'commercial.machinery',
        listingType: 'SALE',
        priceInr: 85_000,
        attributes: { brand: 'Bosch', model: 'Lathe', year: 2020 },
      }),
    ).toBeNull();
  });

  it('preserves unit-pricing metadata on real_estate.land while stripping it from single-item gadgets', () => {
    const landSchema: CategorySchemaDto = {
      categoryKey: 'real_estate.land',
      modeKey: 'real_estate',
      schemaVersion: 1,
      name: { en: 'Plots & Land', ml: 'സ്ഥലം' },
      allowedListingTypes: ['SALE'],
      requiresCondition: false,
      supportsBoundary: true,
      fields: [
        {
          key: 'plot_type',
          type: 'enum',
          label: { en: 'Plot Type', ml: 'തരം' },
          requiredForPublish: true,
          options: [{ value: 'residential', label: { en: 'Residential', ml: 'ഹൗസ് പ്ലോട്ട്' } }],
        },
        {
          key: 'area_value',
          type: 'number',
          label: { en: 'Plot Area', ml: 'വിസ്തീർണ്ണം' },
          requiredForPublish: true,
        },
        {
          key: 'area_unit',
          type: 'enum',
          label: { en: 'Area Unit', ml: 'യൂണിറ്റ്' },
          requiredForPublish: true,
          options: [{ value: 'cents', label: { en: 'Cents', ml: 'സെന്റ്' } }],
        },
      ],
      facets: [],
      cardSlots: [],
      detailSections: [],
      sellSteps: [],
    };

    const landRes = validateListingAttributesAgainstSchema(
      {
        plot_type: 'residential',
        area_value: 6,
        area_unit: 'cents',
        price_per_unit_inr: 750_000,
        price_unit: 'cent',
        pricing_basis: 'PER_UNIT',
      },
      landSchema,
      'SALE',
      { priceInr: 4_500_000, condition: null, rejectUnknownFields: true },
    );
    expect(landRes.valid).toBe(true);
    expect(landRes.sanitizedAttributes.price_per_unit_inr).toBe(750_000);
    expect(landRes.sanitizedAttributes.price_unit).toBe('cent');
    expect(landRes.sanitizedAttributes.pricing_basis).toBe('PER_UNIT');

    const phoneSchema: CategorySchemaDto = {
      categoryKey: 'gadgets.mobile',
      modeKey: 'gadgets',
      schemaVersion: 1,
      name: { en: 'Smartphones', ml: 'മൊബൈൽ' },
      allowedListingTypes: ['SALE'],
      requiresCondition: true,
      supportsBoundary: false,
      fields: [
        {
          key: 'brand',
          type: 'string',
          label: { en: 'Brand', ml: 'ബ്രാൻഡ്' },
          requiredForPublish: true,
        },
      ],
      facets: [],
      cardSlots: [],
      detailSections: [],
      sellSteps: [],
    };

    const phoneRes = validateListingAttributesAgainstSchema(
      {
        brand: 'Samsung',
        price_per_unit_inr: 1000,
        pricing_basis: 'PER_UNIT',
      },
      phoneSchema,
      'SALE',
      { priceInr: 32_000, condition: 'LIKE_NEW' },
    );
    expect(phoneRes.valid).toBe(true);
    expect(phoneRes.sanitizedAttributes.price_per_unit_inr).toBeUndefined();
    expect(phoneRes.sanitizedAttributes.pricing_basis).toBeUndefined();
  });
});

