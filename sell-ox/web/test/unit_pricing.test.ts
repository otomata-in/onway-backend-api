import { classifyCategoryPricingKind, type PublicListingDto } from '@sellox/contracts';
import { createElement } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { describe, expect, it } from 'vitest';
import {
  CompareMatrixView,
  buildFallbackCompareResponse,
} from '../src/app/compare/page';
import { ListingDetailView } from '../src/app/listing/[id]/page';
import { MarketplaceHomeView } from '../src/app/page';
import {
  computeBidirectionalPrimaryUnitPricing,
  computeSingleItemPriceMeta,
  computeWizardAreaRatePreview,
  resolveWizardPrimaryUnitMeta,
} from '../src/app/sell/page';
import { FALLBACK_PUBLIC_LISTINGS } from '../src/lib/webApiClient';

const SAMPLE_SMARTPHONE_LISTING: PublicListingDto = {
  id: '22222222-2222-4222-8222-222222222299',
  publicCode: 'SX-COK2026P',
  apiVersion: 'v1',
  modeKey: 'gadgets',
  categoryKey: 'gadgets.smartphone',
  listingType: 'SALE',
  status: 'ACTIVE',
  title: 'iPhone 15 128GB Blue — Apple India Bill & 96% Battery Health',
  description:
    'Single-hand used iPhone 15 128GB with original box, USB-C braided cable, and GST invoice.',
  attributes: {
    brand: 'Apple',
    model: 'iPhone 15',
    storage_gb: 128,
    ram_gb: 6,
    battery_health_pct: 96,
  },
  price: {
    amountInr: 48000,
    formatted: '₹48,000',
    shortFormatted: '₹48K',
    negotiable: true,
    listingType: 'SALE',
    pricePerUnit: null,
  },
  fairPriceVerdict: 'GOOD',
  fairPriceBand: null,
  condition: 'LIKE_NEW',
  openToExchange: false,
  thumbnail: null,
  mediaCount: 4,
  cardSpecs: [
    { key: 'brand', label: 'Brand', valueText: 'Apple' },
    { key: 'storage_gb', label: 'Storage', valueText: '128 GB' },
    { key: 'battery_health_pct', label: 'Battery', valueText: '96% Health' },
  ],
  localityName: 'Kakkanad Infopark',
  district: 'Ernakulam',
  state: 'Kerala',
  publicPoint: { lat: 10.0159, lng: 76.3419 },
  locationPrecision: 'APPROXIMATE',
  hasBoundary: false,
  boundary: null,
  approxRadiusMeters: 380,
  riskNotice: null,
  riskSignals: [],
  isInspected: false,
  seller: {
    id: '44444444-4444-4444-8444-444444444499',
    displayName: 'Nikhil Thomas',
    avatarUrl: null,
    verifications: ['PHONE'],
    ratingAvg: 4.9,
    ratingCount: 5,
    memberSince: '2025-10-01T10:00:00.000Z',
    isProSeller: false,
  },
  canonicalWebUrl:
    'https://onwaymarket.in/listing/22222222-2222-4222-8222-222222222299',
  publishedAt: '2026-12-23T08:00:00.000Z',
  expiresAt: '2027-01-22T08:00:00.000Z',
};

describe('@sellox/web — Per-Unit Land/Property Pricing vs Single-Item Product Pricing', () => {
  it('computes bidirectional Sell Wizard per-cent & total plot pricing for real_estate.land and wholesale lots', () => {
    expect(classifyCategoryPricingKind('real_estate.land', 'SALE')).toBe(
      'PRIMARY_UNIT',
    );
    expect(
      classifyCategoryPricingKind('commercial.wholesale_lot', 'SALE'),
    ).toBe('PRIMARY_UNIT');

    // Dynamic toggle labels from area_unit / lot_unit
    expect(
      resolveWizardPrimaryUnitMeta({
        categoryKey: 'real_estate.land',
        attributes: {},
      }).togglePerUnitLabel,
    ).toBe('Price per Cent');
    expect(
      resolveWizardPrimaryUnitMeta({
        categoryKey: 'real_estate.land',
        attributes: { area_unit: 'acres' },
      }).togglePerUnitLabel,
    ).toBe('Price per Acre');
    expect(
      resolveWizardPrimaryUnitMeta({
        categoryKey: 'real_estate.land',
        attributes: { area_unit: 'sqft' },
      }).togglePerUnitLabel,
    ).toBe('Price per Sq.ft');
    expect(
      resolveWizardPrimaryUnitMeta({
        categoryKey: 'commercial.wholesale_lot',
        attributes: { lot_unit: 'piece', lot_quantity: 100 },
      }).togglePerUnitLabel,
    ).toBe('Price per Piece');

    // 1. Per-Unit mode: 750,000 / cent * 6 cents => Total 45,00,000
    const sixCentPlot = computeBidirectionalPrimaryUnitPricing({
      categoryKey: 'real_estate.land',
      basis: 'PER_UNIT',
      perUnitRateInput: '750000',
      totalPriceInput: '',
      attributes: { area_value: 6, area_unit: 'cents' },
    });
    expect(sixCentPlot.nextPriceInrInput).toBe('4500000');
    expect(sixCentPlot.effectiveTotalInr).toBe(4_500_000);
    expect(sixCentPlot.effectivePerUnitInr).toBe(750_000);
    expect(sixCentPlot.rateSummaryFormatted).toBe(
      '₹7,50,000 / cent (₹7.5 L/cent)',
    );
    expect(sixCentPlot.totalSummaryFormatted).toBe('₹45,00,000');
    expect(sixCentPlot.quantitySummaryFormatted).toBe('6 cents');
    expect(sixCentPlot.attributesPatch).toEqual({
      pricing_basis: 'PER_UNIT',
      price_unit: 'cent',
      price_per_unit_inr: 750_000,
    });

    // Changing area_value from 6 -> 8 cents in PER_UNIT mode updates total to 60,00,000
    const eightCentPlot = computeBidirectionalPrimaryUnitPricing({
      categoryKey: 'real_estate.land',
      basis: 'PER_UNIT',
      perUnitRateInput: '750000',
      totalPriceInput: sixCentPlot.nextPriceInrInput,
      attributes: { area_value: 8, area_unit: 'cents' },
    });
    expect(eightCentPlot.nextPriceInrInput).toBe('6000000');
    expect(eightCentPlot.totalSummaryFormatted).toBe('₹60,00,000');
    expect(eightCentPlot.quantitySummaryFormatted).toBe('8 cents');

    // 2. Total mode: 45,00,000 total with 6 cents => 7,50,000 / cent (₹7.5 L/cent)
    const fromTotalMode = computeBidirectionalPrimaryUnitPricing({
      categoryKey: 'real_estate.land',
      basis: 'TOTAL',
      perUnitRateInput: '',
      totalPriceInput: '4500000',
      attributes: { area_value: 6, area_unit: 'cents' },
    });
    expect(fromTotalMode.effectivePerUnitInr).toBe(750_000);
    expect(fromTotalMode.nextPerUnitRateInput).toBe('750000');
    expect(fromTotalMode.rateSummaryFormatted).toBe(
      '₹7,50,000 / cent (₹7.5 L/cent)',
    );
    expect(fromTotalMode.attributesPatch).toEqual({
      pricing_basis: 'TOTAL',
      price_unit: 'cent',
      price_per_unit_inr: 750_000,
    });
  });

  it('computes Area-Rate sq.ft previews for houses/commercial and strict Full Product Price labels for single items', () => {
    expect(classifyCategoryPricingKind('real_estate.house', 'SALE')).toBe(
      'AREA_RATE',
    );
    expect(
      classifyCategoryPricingKind('real_estate.commercial_space', 'RENT'),
    ).toBe('AREA_RATE');
    expect(classifyCategoryPricingKind('gadgets.smartphone', 'SALE')).toBe(
      'NONE',
    );
    expect(classifyCategoryPricingKind('motors.car', 'SALE')).toBe('NONE');
    expect(classifyCategoryPricingKind('appliances.refrigerator', 'SALE')).toBe(
      'NONE',
    );

    expect(
      computeWizardAreaRatePreview({
        categoryKey: 'real_estate.house',
        listingType: 'SALE',
        priceInr: 6_800_000,
        attributes: { built_up_sqft: 1500 },
      }),
    ).toBe('≈ ₹4,533 / sq.ft');

    expect(
      computeWizardAreaRatePreview({
        categoryKey: 'real_estate.commercial_space',
        listingType: 'RENT',
        priceInr: 90_000,
        attributes: { area_value: 1500, area_unit: 'sqft' },
      }),
    ).toBe('≈ ₹60 / sq.ft / mo');

    const smartphoneMeta = computeSingleItemPriceMeta({
      listingType: 'SALE',
      isFreeMode: false,
      isRealEstate: false,
      parsedPriceInr: 48_000,
    });
    expect(smartphoneMeta.label).toBe(
      'Item Price (₹ INR) — Full Product Price *',
    );
    expect(smartphoneMeta.helperText).toBe(
      '₹48,000 — Exact price for entire item',
    );
  });

  it('renders prominent per-cent + Total price for plots, secondary sq.ft badge for apartments, and exact single-item price for smartphones/motors', () => {
    const plotListing = FALLBACK_PUBLIC_LISTINGS.find(
      (item) => item.categoryKey === 'real_estate.land',
    );
    const apartmentListing = FALLBACK_PUBLIC_LISTINGS.find(
      (item) => item.categoryKey === 'real_estate.apartment',
    );
    const carListing = FALLBACK_PUBLIC_LISTINGS.find(
      (item) => item.categoryKey === 'motors.car',
    );

    expect(plotListing).toBeDefined();
    expect(plotListing?.price.pricePerUnit?.formatted).toBe('₹7.5 L/cent');
    expect(apartmentListing?.price.pricePerUnit?.formatted).toBe('₹5,476/sqft');
    expect(carListing?.price.pricePerUnit).toBeNull();

    // 1. Home Feed SSR rendering
    const homeHtml = renderToStaticMarkup(
      createElement(MarketplaceHomeView, {
        listings: [plotListing!, apartmentListing!, SAMPLE_SMARTPHONE_LISTING],
        dataSource: 'live_api',
      }),
    );
    expect(homeHtml).toContain('₹7.5 L/cent');
    expect(homeHtml).toContain('Total: ₹45,00,000');
    expect(homeHtml).toContain('₹92,00,000');
    expect(homeHtml).toContain('(₹5,476/sqft)');
    expect(homeHtml).toContain('₹48,000');
    expect(homeHtml).not.toContain('/GB');

    // 2. Listing Detail SSR rendering + hidden internal attributes filter
    const plotWithInternalFlags: PublicListingDto = {
      ...plotListing!,
      attributes: {
        ...plotListing!.attributes,
        area_sqft_normalized: 2613.6,
        pricing_basis: 'PER_UNIT',
        price_unit: 'cent',
        price_per_unit_inr: 750000,
      },
    };
    const plotDetailHtml = renderToStaticMarkup(
      createElement(ListingDetailView, {
        listing: plotWithInternalFlags,
        locale: 'en',
      }),
    );
    expect(plotDetailHtml).toContain('data-testid="detail-land-unit-price"');
    expect(plotDetailHtml).toContain('₹7.5 L/cent');
    expect(plotDetailHtml).toContain('Total: ₹45,00,000');
    expect(plotDetailHtml).not.toContain('area sqft normalized');
    expect(plotDetailHtml).not.toContain('pricing basis');
    expect(plotDetailHtml).not.toContain('price unit');
    expect(plotDetailHtml).not.toContain('price per unit inr');

    const phoneDetailHtml = renderToStaticMarkup(
      createElement(ListingDetailView, {
        listing: SAMPLE_SMARTPHONE_LISTING,
        locale: 'en',
      }),
    );
    expect(phoneDetailHtml).toContain('₹48,000');
    expect(phoneDetailHtml).not.toContain('detail-land-unit-price');
    expect(phoneDetailHtml).not.toContain('detail-secondary-unit-price');

    // 3. Compare Matrix SSR rendering
    const plotVsAptCompare = buildFallbackCompareResponse([
      plotListing!.id,
      apartmentListing!.id,
      carListing!.id,
    ]);
    expect(plotVsAptCompare).not.toBeNull();
    const compareHtml = renderToStaticMarkup(
      createElement(CompareMatrixView, { data: plotVsAptCompare! }),
    );
    expect(compareHtml).toContain('₹7.5 L/cent');
    expect(compareHtml).toContain('Total: ₹45,00,000');
    expect(compareHtml).toContain('₹5,476/sqft');
    expect(compareHtml).toContain('₹14,25,000');
  });
});
