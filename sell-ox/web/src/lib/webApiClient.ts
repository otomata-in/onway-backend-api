import {
  ApiErrorEnvelopeSchema,
  FORBIDDEN_PUBLIC_API_LISTING_FIELDS,
  LocalityDtoSchema,
  LocalitySearchQuerySchema,
  MODE_KEYS,
  ModeSummaryDtoSchema,
  PartnerQuoteRequestSchema,
  PartnerQuotesResponseSchema,
  PublicListingDtoSchema,
  PublicListingIdParamSchema,
  PublicListingsQuerySchema,
  PublicListingsResponseSchema,
  apiSuccessSchema,
  redactToPublicListingDto,
  type ApiErrorDetail,
  type ErrorCode,
  type ListingCardDto,
  type ListingDetailDto,
  type LocalityDto,
  type LocalitySearchQuery,
  type ModeKey,
  type ModeSummaryDto,
  type PartnerQuoteRequest,
  type PartnerQuotesResponse,
  type PublicListingDto,
  type PublicListingsQuery,
  type PublicListingsResponse,
  type SortOrder,
} from '@sellox/contracts';
import { ssrHeaders } from './ssrHeaders';
import { z } from 'zod';

// ============================================================================
// Typed Consumer Web & Public REST API HTTP Client (`P4-APP-01`)
//
// DAG BOUNDARY INVARIANT (`tooling/eslint/boundaries.mjs` #10b):
// `web/` consumes ONLY `@sellox/contracts` & `@sellox/config` and calls
// `/v1/*` & `/public/v1/*` over HTTP. Zero imports of `@sellox/db`,
// `@sellox/domain`, `@sellox/intelligence`, `@sellox/api`, `@sellox/workers`,
// `@sellox/mcp`, `@sellox/admin`, Prisma, Fastify, BullMQ, or Redis.
// ============================================================================

export const DEFAULT_WEB_API_BASE_URL = 'http://localhost:4100';

export type WebCityKey =
  | 'tvm'
  | 'kochi'
  | 'kozhikode'
  | 'thrissur'
  | 'coimbatore'
  | 'bengaluru';

export interface MultiCityHubPreset {
  readonly key: WebCityKey;
  readonly label: string;
  readonly district: string;
  readonly state: 'Kerala' | 'Tamil Nadu' | 'Karnataka';
  readonly locality: LocalityDto;
}

export const MULTI_CITY_HUBS: readonly MultiCityHubPreset[] = Object.freeze([
  {
    key: 'tvm',
    label: 'Thiruvananthapuram',
    district: 'Thiruvananthapuram',
    state: 'Kerala',
    locality: {
      id: '10000000-0000-4000-8000-000000000001',
      name: 'Technopark Kazhakkoottam',
      names: {
        en: 'Technopark Kazhakkoottam',
        ml: 'ടെക്നോപാർക്ക് കഴക്കൂട്ടം',
      },
      district: 'Thiruvananthapuram',
      state: 'Kerala',
      center: { lat: 8.5581, lng: 76.8816 },
      defaultRadiusKm: 10,
      activeListingsCount: 517,
    },
  },
  {
    key: 'kochi',
    label: 'Kochi',
    district: 'Ernakulam',
    state: 'Kerala',
    locality: {
      id: '10000000-0000-4000-8000-000000000002',
      name: 'Kakkanad Infopark',
      names: {
        en: 'Kakkanad Infopark',
        ml: 'കാക്കനാട് ഇൻഫോപാർക്ക്',
      },
      district: 'Ernakulam',
      state: 'Kerala',
      center: { lat: 10.0159, lng: 76.3419 },
      defaultRadiusKm: 12,
      activeListingsCount: 559,
    },
  },
  {
    key: 'kozhikode',
    label: 'Kozhikode',
    district: 'Kozhikode',
    state: 'Kerala',
    locality: {
      id: '10000000-0000-4000-8000-000000000003',
      name: 'Cyberpark Kozhikode',
      names: {
        en: 'Cyberpark Kozhikode',
        ml: 'സൈബർപാർക്ക് കോഴിക്കോട്',
      },
      district: 'Kozhikode',
      state: 'Kerala',
      center: { lat: 11.2488, lng: 75.8342 },
      defaultRadiusKm: 10,
      activeListingsCount: 48,
    },
  },
  {
    key: 'thrissur',
    label: 'Thrissur',
    district: 'Thrissur',
    state: 'Kerala',
    locality: {
      id: '10000000-0000-4000-8000-000000000004',
      name: 'Swaraj Round Thrissur',
      names: {
        en: 'Swaraj Round Thrissur',
        ml: 'സ്വരാജ് റൗണ്ട് തൃശ്ശൂർ',
      },
      district: 'Thrissur',
      state: 'Kerala',
      center: { lat: 10.5276, lng: 76.2144 },
      defaultRadiusKm: 10,
      activeListingsCount: 144,
    },
  },
  {
    key: 'coimbatore',
    label: 'Coimbatore',
    district: 'Coimbatore',
    state: 'Tamil Nadu',
    locality: {
      id: '10000000-0000-4000-8000-000000000005',
      name: 'RS Puram Coimbatore',
      names: {
        en: 'RS Puram Coimbatore',
        ml: 'ആർ.എസ്. പുരം കോയമ്പത്തൂർ',
      },
      district: 'Coimbatore',
      state: 'Tamil Nadu',
      center: { lat: 11.0085, lng: 76.9516 },
      defaultRadiusKm: 12,
      activeListingsCount: 24,
    },
  },
  {
    key: 'bengaluru',
    label: 'Bengaluru',
    district: 'Bengaluru Urban',
    state: 'Karnataka',
    locality: {
      id: '10000000-0000-4000-8000-000000000006',
      name: 'Indiranagar Bengaluru',
      names: {
        en: 'Indiranagar Bengaluru',
        ml: 'ഇന്ദിരാനഗർ ബെംഗളൂരു',
      },
      district: 'Bengaluru Urban',
      state: 'Karnataka',
      center: { lat: 12.9784, lng: 77.6408 },
      defaultRadiusKm: 12,
      activeListingsCount: 24,
    },
  },
]);

export function resolveCityHub(cityKey?: string | null): MultiCityHubPreset {
  const normalized = cityKey?.trim().toLowerCase() ?? 'tvm';
  const found = MULTI_CITY_HUBS.find((hub) => hub.key === normalized);
  return found ?? MULTI_CITY_HUBS[0]!;
}

export interface PanIndiaCityPreset {
  readonly key: string;
  readonly label: string;
  readonly district: string;
  readonly state: string;
  readonly center: { readonly lat: number; readonly lng: number };
  readonly defaultRadiusKm: number;
}

export const PAN_INDIA_POPULAR_CITIES: readonly PanIndiaCityPreset[] = Object.freeze([
  {
    key: 'kochi',
    label: 'Kochi',
    district: 'Ernakulam',
    state: 'Kerala',
    center: { lat: 10.0159, lng: 76.3419 },
    defaultRadiusKm: 15,
  },
  {
    key: 'thrissur',
    label: 'Thrissur',
    district: 'Thrissur',
    state: 'Kerala',
    center: { lat: 10.5276, lng: 76.2144 },
    defaultRadiusKm: 15,
  },
  {
    key: 'tvm',
    label: 'Thiruvananthapuram',
    district: 'Thiruvananthapuram',
    state: 'Kerala',
    center: { lat: 8.5581, lng: 76.8816 },
    defaultRadiusKm: 15,
  },
  {
    key: 'kozhikode',
    label: 'Kozhikode',
    district: 'Kozhikode',
    state: 'Kerala',
    center: { lat: 11.2488, lng: 75.8342 },
    defaultRadiusKm: 15,
  },
  {
    key: 'bengaluru',
    label: 'Bengaluru',
    district: 'Bengaluru Urban',
    state: 'Karnataka',
    center: { lat: 12.9784, lng: 77.6408 },
    defaultRadiusKm: 20,
  },
  {
    key: 'chennai',
    label: 'Chennai',
    district: 'Chennai',
    state: 'Tamil Nadu',
    center: { lat: 13.0827, lng: 80.2707 },
    defaultRadiusKm: 20,
  },
  {
    key: 'hyderabad',
    label: 'Hyderabad',
    district: 'Hyderabad',
    state: 'Telangana',
    center: { lat: 17.385, lng: 78.4867 },
    defaultRadiusKm: 20,
  },
  {
    key: 'mumbai',
    label: 'Mumbai',
    district: 'Mumbai',
    state: 'Maharashtra',
    center: { lat: 19.076, lng: 72.8777 },
    defaultRadiusKm: 20,
  },
  {
    key: 'delhi',
    label: 'Delhi NCR',
    district: 'New Delhi',
    state: 'Delhi',
    center: { lat: 28.6139, lng: 77.209 },
    defaultRadiusKm: 25,
  },
  {
    key: 'pune',
    label: 'Pune',
    district: 'Pune',
    state: 'Maharashtra',
    center: { lat: 18.5204, lng: 73.8567 },
    defaultRadiusKm: 18,
  },
  {
    key: 'kolkata',
    label: 'Kolkata',
    district: 'Kolkata',
    state: 'West Bengal',
    center: { lat: 22.5726, lng: 88.3639 },
    defaultRadiusKm: 18,
  },
  {
    key: 'ahmedabad',
    label: 'Ahmedabad',
    district: 'Ahmedabad',
    state: 'Gujarat',
    center: { lat: 23.0225, lng: 72.5714 },
    defaultRadiusKm: 18,
  },
  {
    key: 'jaipur',
    label: 'Jaipur',
    district: 'Jaipur',
    state: 'Rajasthan',
    center: { lat: 26.9124, lng: 75.7873 },
    defaultRadiusKm: 18,
  },
  {
    key: 'coimbatore',
    label: 'Coimbatore',
    district: 'Coimbatore',
    state: 'Tamil Nadu',
    center: { lat: 11.0085, lng: 76.9516 },
    defaultRadiusKm: 15,
  },
]);

export function resolvePanIndiaCity(cityKey?: string | null): PanIndiaCityPreset | null {
  const normalized = cityKey?.trim().toLowerCase();
  if (!normalized || normalized === 'all') {
    return null;
  }
  return (
    PAN_INDIA_POPULAR_CITIES.find(
      (c) => c.key === normalized || c.label.toLowerCase() === normalized,
    ) ?? null
  );
}

/**
 * All 28 Indian States and 8 Union Territories (36 total).
 */
export const INDIAN_STATES_AND_UTS: readonly string[] = Object.freeze([
  'Andhra Pradesh',
  'Arunachal Pradesh',
  'Assam',
  'Bihar',
  'Chhattisgarh',
  'Goa',
  'Gujarat',
  'Haryana',
  'Himachal Pradesh',
  'Jharkhand',
  'Karnataka',
  'Kerala',
  'Madhya Pradesh',
  'Maharashtra',
  'Manipur',
  'Meghalaya',
  'Mizoram',
  'Nagaland',
  'Odisha',
  'Punjab',
  'Rajasthan',
  'Sikkim',
  'Tamil Nadu',
  'Telangana',
  'Tripura',
  'Uttar Pradesh',
  'Uttarakhand',
  'West Bengal',
  'Andaman and Nicobar Islands',
  'Chandigarh',
  'Dadra and Nagar Haveli and Daman and Diu',
  'Delhi',
  'Jammu and Kashmir',
  'Ladakh',
  'Lakshadweep',
  'Puducherry',
]);

export const INDIAN_STATE_CENTERS: Readonly<
  Record<string, { readonly lat: number; readonly lng: number; readonly zoom: number }>
> = Object.freeze({
  'Andhra Pradesh': { lat: 15.9129, lng: 79.74, zoom: 7 },
  'Arunachal Pradesh': { lat: 28.218, lng: 94.7278, zoom: 7 },
  Assam: { lat: 26.2006, lng: 92.9376, zoom: 7 },
  Bihar: { lat: 25.0961, lng: 85.3131, zoom: 7 },
  Chhattisgarh: { lat: 21.2787, lng: 81.8661, zoom: 7 },
  Goa: { lat: 15.2993, lng: 74.124, zoom: 10 },
  Gujarat: { lat: 22.2587, lng: 71.1924, zoom: 7 },
  Haryana: { lat: 29.0588, lng: 76.0856, zoom: 8 },
  'Himachal Pradesh': { lat: 31.1048, lng: 77.1734, zoom: 8 },
  Jharkhand: { lat: 23.6102, lng: 85.2799, zoom: 7 },
  Karnataka: { lat: 15.3173, lng: 75.7139, zoom: 7 },
  Kerala: { lat: 10.8505, lng: 76.2711, zoom: 8 },
  'Madhya Pradesh': { lat: 22.9734, lng: 78.6569, zoom: 7 },
  Maharashtra: { lat: 19.7515, lng: 75.7139, zoom: 7 },
  Manipur: { lat: 24.6637, lng: 93.9063, zoom: 8 },
  Meghalaya: { lat: 25.467, lng: 91.3662, zoom: 8 },
  Mizoram: { lat: 23.1645, lng: 92.9376, zoom: 8 },
  Nagaland: { lat: 26.1584, lng: 94.5624, zoom: 8 },
  Odisha: { lat: 20.9517, lng: 85.0985, zoom: 7 },
  Punjab: { lat: 31.1471, lng: 75.3412, zoom: 8 },
  Rajasthan: { lat: 27.0238, lng: 74.2179, zoom: 7 },
  Sikkim: { lat: 27.533, lng: 88.5122, zoom: 9 },
  'Tamil Nadu': { lat: 11.1271, lng: 78.6569, zoom: 7 },
  Telangana: { lat: 18.1124, lng: 79.0193, zoom: 7 },
  Tripura: { lat: 23.9408, lng: 91.9882, zoom: 8 },
  'Uttar Pradesh': { lat: 26.8467, lng: 80.9462, zoom: 7 },
  Uttarakhand: { lat: 30.0668, lng: 79.0193, zoom: 8 },
  'West Bengal': { lat: 22.9868, lng: 87.855, zoom: 7 },
  'Andaman and Nicobar Islands': { lat: 11.7401, lng: 92.6586, zoom: 8 },
  Chandigarh: { lat: 30.7333, lng: 76.7794, zoom: 12 },
  'Dadra and Nagar Haveli and Daman and Diu': { lat: 20.3974, lng: 72.8328, zoom: 10 },
  Delhi: { lat: 28.6139, lng: 77.209, zoom: 11 },
  'Jammu and Kashmir': { lat: 33.7782, lng: 76.5762, zoom: 8 },
  Ladakh: { lat: 34.1526, lng: 77.5771, zoom: 7 },
  Lakshadweep: { lat: 10.5667, lng: 72.6417, zoom: 9 },
  Puducherry: { lat: 11.9416, lng: 79.8083, zoom: 11 },
});

export const FALLBACK_PUBLIC_MODES: readonly ModeSummaryDto[] = Object.freeze([
  {
    key: 'all',
    name: 'All Items',
    names: { en: 'All Items', ml: 'എല്ലാം' },
    themePrimary: '#4F46E5',
    iconKey: 'apps',
    defaultRadiusKm: 5,
    displayOrder: 0,
    enabled: true,
    isVirtual: true,
  },
  {
    key: 'real_estate',
    name: 'Real Estate',
    names: { en: 'Real Estate', ml: 'റിയൽ എസ്റ്റേറ്റ്' },
    themePrimary: '#059669',
    iconKey: 'home',
    defaultRadiusKm: 10,
    displayOrder: 1,
    enabled: true,
    isVirtual: false,
  },
  {
    key: 'motors',
    name: 'Motors',
    names: { en: 'Motors', ml: 'വാഹനങ്ങൾ' },
    themePrimary: '#DC2626',
    iconKey: 'directions_car',
    defaultRadiusKm: 15,
    displayOrder: 2,
    enabled: true,
    isVirtual: false,
  },
  {
    key: 'gadgets',
    name: 'Mobiles & Gadgets',
    names: { en: 'Mobiles & Gadgets', ml: 'മൊബൈൽ & ഗാഡ്ജറ്റുകൾ' },
    themePrimary: '#7C3AED',
    iconKey: 'smartphone',
    defaultRadiusKm: 5,
    displayOrder: 3,
    enabled: true,
    isVirtual: false,
  },
  {
    key: 'appliances',
    name: 'Home Appliances',
    names: { en: 'Home Appliances', ml: 'ഗൃഹോപകരണങ്ങൾ' },
    themePrimary: '#0891B2',
    iconKey: 'kitchen',
    defaultRadiusKm: 5,
    displayOrder: 4,
    enabled: true,
    isVirtual: false,
  },
  {
    key: 'furniture',
    name: 'Furniture & Home',
    names: { en: 'Furniture & Home', ml: 'ഫർണിച്ചർ' },
    themePrimary: '#B45309',
    iconKey: 'chair',
    defaultRadiusKm: 5,
    displayOrder: 5,
    enabled: true,
    isVirtual: false,
  },
  {
    key: 'fashion',
    name: 'Fashion & Lifestyle',
    names: { en: 'Fashion & Lifestyle', ml: 'ഫാഷൻ' },
    themePrimary: '#DB2777',
    iconKey: 'checkroom',
    defaultRadiusKm: 5,
    displayOrder: 6,
    enabled: true,
    isVirtual: false,
  },
  {
    key: 'hobbies',
    name: 'Hobbies, Books & Sports',
    names: { en: 'Hobbies, Books & Sports', ml: 'ഹോബികൾ' },
    themePrimary: '#0D9488',
    iconKey: 'sports_cricket',
    defaultRadiusKm: 10,
    displayOrder: 7,
    enabled: true,
    isVirtual: false,
  },
  {
    key: 'pets',
    name: 'Pets & Supplies',
    names: { en: 'Pets & Supplies', ml: 'വളർത്തുമൃഗങ്ങൾ' },
    themePrimary: '#D97706',
    iconKey: 'pets',
    defaultRadiusKm: 15,
    displayOrder: 8,
    enabled: true,
    isVirtual: false,
  },
  {
    key: 'commercial',
    name: 'Commercial & Industrial',
    names: { en: 'Commercial & Industrial', ml: 'വ്യാവസായികം' },
    themePrimary: '#475569',
    iconKey: 'factory',
    defaultRadiusKm: 25,
    displayOrder: 9,
    enabled: true,
    isVirtual: false,
  },
  {
    key: 'free',
    name: 'Free & Giveaway',
    names: { en: 'Free & Giveaway', ml: 'സൗജന്യം' },
    themePrimary: '#16A34A',
    iconKey: 'volunteer_activism',
    defaultRadiusKm: 3,
    displayOrder: 10,
    enabled: true,
    isVirtual: false,
  },
]);

export function resolveModeKey(mode?: string | null): ModeKey {
  const normalized = mode?.trim().toLowerCase() ?? 'all';
  if ((MODE_KEYS as readonly string[]).includes(normalized)) {
    return normalized as ModeKey;
  }
  return 'all';
}

export const FALLBACK_PUBLIC_LISTINGS: readonly PublicListingDto[] =
  Object.freeze([
    {
      id: '22222222-2222-4222-8222-222222222201',
      publicCode: 'SX-TVM2026A',
      apiVersion: 'v1',
      modeKey: 'motors',
      categoryKey: 'motors.car',
      listingType: 'SALE',
      status: 'ACTIVE',
      title: '2022 Hyundai Creta SX(O) IVT Petrol — Single Owner, KL-01',
      description:
        'Single-owner 2022 Hyundai Creta SX(O) IVT automatic maintained at authorized Thiruvananthapuram service center. Zero flood history, comprehensive insurance valid till Nov 2027, and 140-point partner vehicle inspection passed.',
      attributes: {
        brand: 'Hyundai',
        model: 'Creta SX(O)',
        year: 2022,
        fuelType: 'PETROL',
        transmission: 'AUTOMATIC',
        kmDriven: 24500,
        registrationState: 'KL',
      },
      price: {
        amountInr: 1425000,
        formatted: '₹14,25,000',
        shortFormatted: '₹14.25L',
        negotiable: true,
        listingType: 'SALE',
        pricePerUnit: null,
      },
      fairPriceVerdict: 'GOOD',
      fairPriceBand: {
        verdict: 'GOOD',
        bandMinInr: 1410000,
        bandMaxInr: 1540000,
        medianInr: 1475000,
        deltaPct: -3.4,
        comparableCount: 19,
        radiusKm: 15,
        windowDays: 60,
        explanation:
          'Priced 3.4% below median of 19 comparable 2022 automatic SUVs within 15 km of Kazhakkoottam.',
      },
      condition: 'LIKE_NEW',
      openToExchange: false,
      thumbnail: {
        id: '33333333-3333-4333-8333-333333333301',
        type: 'IMAGE',
        status: 'READY',
        sortOrder: 0,
        width: 1440,
        height: 1080,
        blurHash: 'L6PZfSi_.AyE_3t7t7R**0o#DgR4',
        takenInApp: true,
        variants: {
          thumb320: 'https://cdn.onwaymarket.in/media/creta-320.webp',
          card720: 'https://cdn.onwaymarket.in/media/creta-720.webp',
          full1440: 'https://cdn.onwaymarket.in/media/creta-1440.webp',
        },
      },
      media: [
        {
          id: '33333333-3333-4333-8333-333333333301',
          type: 'IMAGE',
          status: 'READY',
          sortOrder: 0,
          width: 1440,
          height: 1080,
          blurHash: 'L6PZfSi_.AyE_3t7t7R**0o#DgR4',
          takenInApp: true,
          variants: {
            thumb320: 'https://cdn.onwaymarket.in/media/creta-320.webp',
            card720: 'https://cdn.onwaymarket.in/media/creta-720.webp',
            full1440: 'https://cdn.onwaymarket.in/media/creta-1440.webp',
          },
        },
      ],
      mediaCount: 6,
      cardSpecs: [
        { key: 'year', label: 'Year', valueText: '2022', iconKey: 'event' },
        { key: 'km', label: 'Driven', valueText: '24,500 km', iconKey: 'speed' },
        { key: 'fuel', label: 'Fuel', valueText: 'Petrol · IVT', iconKey: 'local_gas_station' },
      ],
      localityName: 'Technopark Kazhakkoottam',
      district: 'Thiruvananthapuram',
      state: 'Kerala',
      publicPoint: { lat: 8.5604, lng: 76.8839 },
      locationPrecision: 'APPROXIMATE',
      hasBoundary: false,
      boundary: null,
      approxRadiusMeters: 420,
      riskNotice: null,
      riskSignals: [],
      isInspected: true,
      seller: {
        id: '44444444-4444-4444-8444-444444444401',
        displayName: 'Arjun Nair',
        avatarUrl: null,
        verifications: ['PHONE', 'GOVT_ID'],
        ratingAvg: 4.9,
        ratingCount: 14,
        memberSince: '2025-04-12T09:00:00.000Z',
        isProSeller: false,
      },
      canonicalWebUrl:
        'https://onwaymarket.in/listing/22222222-2222-4222-8222-222222222201',
      publishedAt: '2026-12-18T10:15:00.000Z',
      expiresAt: '2027-01-17T10:15:00.000Z',
    },
    {
      id: '22222222-2222-4222-8222-222222222202',
      publicCode: 'SX-COK2026B',
      apiVersion: 'v1',
      modeKey: 'real_estate',
      categoryKey: 'real_estate.apartment',
      listingType: 'SALE',
      status: 'ACTIVE',
      title: '3 BHK Sea-Breeze Corner Apartment near Infopark Phase 2, Kakkanad',
      description:
        '1,680 sq.ft 3 BHK semi-furnished corner apartment with 2 covered car parks, EV charging bay, and Partner Legal Title Verification completed.',
      attributes: {
        bhk: 3,
        builtUpSqft: 1680,
        furnishing: 'SEMI_FURNISHED',
        floor: 9,
      },
      price: {
        amountInr: 9200000,
        formatted: '₹92,00,000',
        shortFormatted: '₹92L',
        negotiable: true,
        listingType: 'SALE',
        pricePerUnit: {
          value: 5476,
          unit: 'sqft',
          formatted: '₹5,476/sqft',
        },
      },
      fairPriceVerdict: 'FAIR',
      fairPriceBand: {
        verdict: 'FAIR',
        bandMinInr: 8900000,
        bandMaxInr: 9650000,
        medianInr: 9250000,
        deltaPct: -0.5,
        comparableCount: 27,
        radiusKm: 5,
        windowDays: 90,
        explanation:
          'Aligned with median ₹5,505/sq.ft across 27 comparable 3 BHK apartments in Kakkanad.',
      },
      condition: null,
      openToExchange: false,
      thumbnail: {
        id: '33333333-3333-4333-8333-333333333302',
        type: 'IMAGE',
        status: 'READY',
        sortOrder: 0,
        width: 1440,
        height: 960,
        blurHash: 'L9R{#8t7_Nt7t7RjWBof00WB9FWB',
        takenInApp: true,
        variants: {
          thumb320: 'https://cdn.onwaymarket.in/media/kakkanad-apt-320.webp',
          card720: 'https://cdn.onwaymarket.in/media/kakkanad-apt-720.webp',
          full1440: 'https://cdn.onwaymarket.in/media/kakkanad-apt-1440.webp',
        },
      },
      mediaCount: 9,
      cardSpecs: [
        { key: 'bhk', label: 'Config', valueText: '3 BHK', iconKey: 'bed' },
        { key: 'area', label: 'Built-up', valueText: '1,680 sq.ft', iconKey: 'square_foot' },
        { key: 'floor', label: 'Floor', valueText: '9th of 16', iconKey: 'apartment' },
      ],
      localityName: 'Kakkanad Infopark',
      district: 'Ernakulam',
      state: 'Kerala',
      publicPoint: { lat: 10.0175, lng: 76.3448 },
      locationPrecision: 'APPROXIMATE',
      hasBoundary: false,
      boundary: null,
      approxRadiusMeters: 480,
      riskNotice: null,
      riskSignals: [],
      isInspected: true,
      seller: {
        id: '44444444-4444-4444-8444-444444444402',
        displayName: 'Meera Menon',
        avatarUrl: null,
        verifications: ['PHONE', 'EMAIL', 'GOVT_ID'],
        ratingAvg: 4.8,
        ratingCount: 9,
        memberSince: '2025-06-01T08:30:00.000Z',
        isProSeller: true,
      },
      canonicalWebUrl:
        'https://onwaymarket.in/listing/22222222-2222-4222-8222-222222222202',
      publishedAt: '2026-12-19T08:45:00.000Z',
      expiresAt: '2027-02-17T08:45:00.000Z',
    },
    {
      id: '22222222-2222-4222-8222-222222222203',
      publicCode: 'SX-CCJ2026C',
      apiVersion: 'v1',
      modeKey: 'gadgets',
      categoryKey: 'gadgets.laptop',
      listingType: 'SALE',
      status: 'ACTIVE',
      title: 'MacBook Pro 14" M3 Pro (18GB / 512GB SSD) — Space Black, Box & Bill',
      description:
        'Apple India invoice, 41 battery cycles, 99% battery health, pristine keyboard and MagSafe 3 charger included. Meet at Cyberpark Kozhikode SafeMeetSpot.',
      attributes: {
        brand: 'Apple',
        ramGb: 18,
        storageGb: 512,
        batteryHealthPct: 99,
      },
      price: {
        amountInr: 138000,
        formatted: '₹1,38,000',
        shortFormatted: '₹1.38L',
        negotiable: true,
        listingType: 'SALE',
        pricePerUnit: null,
      },
      fairPriceVerdict: 'GOOD',
      fairPriceBand: {
        verdict: 'GOOD',
        bandMinInr: 136000,
        bandMaxInr: 149000,
        medianInr: 143000,
        deltaPct: -3.5,
        comparableCount: 15,
        radiusKm: 25,
        windowDays: 30,
        explanation:
          '3.5% below regional median for M3 Pro 18GB units in Malabar tech hubs.',
      },
      condition: 'LIKE_NEW',
      openToExchange: true,
      thumbnail: {
        id: '33333333-3333-4333-8333-333333333303',
        type: 'IMAGE',
        status: 'READY',
        sortOrder: 0,
        width: 1440,
        height: 1080,
        blurHash: 'L35O{x~q00IU9F%M-;Rj00WB_3of',
        takenInApp: true,
        variants: {
          thumb320: 'https://cdn.onwaymarket.in/media/mbp14-320.webp',
          card720: 'https://cdn.onwaymarket.in/media/mbp14-720.webp',
          full1440: 'https://cdn.onwaymarket.in/media/mbp14-1440.webp',
        },
      },
      mediaCount: 5,
      cardSpecs: [
        { key: 'chip', label: 'Chip', valueText: 'M3 Pro · 18GB', iconKey: 'memory' },
        { key: 'ssd', label: 'Storage', valueText: '512GB NVMe', iconKey: 'storage' },
        { key: 'battery', label: 'Health', valueText: '99% (41 cyc)', iconKey: 'battery_full' },
      ],
      localityName: 'Cyberpark Kozhikode',
      district: 'Kozhikode',
      state: 'Kerala',
      publicPoint: { lat: 11.2509, lng: 75.8364 },
      locationPrecision: 'APPROXIMATE',
      hasBoundary: false,
      boundary: null,
      approxRadiusMeters: 350,
      riskNotice: null,
      riskSignals: [],
      isInspected: false,
      seller: {
        id: '44444444-4444-4444-8444-444444444403',
        displayName: 'Faisal Rahman',
        avatarUrl: null,
        verifications: ['PHONE', 'EMAIL'],
        ratingAvg: 5.0,
        ratingCount: 7,
        memberSince: '2025-09-10T11:20:00.000Z',
        isProSeller: false,
      },
      canonicalWebUrl:
        'https://onwaymarket.in/listing/22222222-2222-4222-8222-222222222203',
      publishedAt: '2026-12-20T14:00:00.000Z',
      expiresAt: '2027-01-19T14:00:00.000Z',
    },
    {
      id: '22222222-2222-4222-8222-222222222204',
      publicCode: 'SX-TCR2026D',
      apiVersion: 'v1',
      modeKey: 'furniture',
      categoryKey: 'furniture.dining',
      listingType: 'SALE',
      status: 'ACTIVE',
      title: 'Solid Nilambur Teak 6-Seater Dining Table Set — Handcrafted Finish',
      description:
        'Seasoned Nilambur teak wood dining table with 6 cushioned chairs. Movers quote available across Thrissur & Ernakulam.',
      attributes: {
        material: 'Teak Wood',
        seatingCapacity: 6,
      },
      price: {
        amountInr: 36500,
        formatted: '₹36,500',
        shortFormatted: '₹36.5K',
        negotiable: true,
        listingType: 'SALE',
        pricePerUnit: null,
      },
      fairPriceVerdict: 'FAIR',
      fairPriceBand: {
        verdict: 'FAIR',
        bandMinInr: 34000,
        bandMaxInr: 41000,
        medianInr: 37000,
        deltaPct: -1.4,
        comparableCount: 12,
        radiusKm: 15,
        windowDays: 45,
        explanation:
          'Within fair market band for 6-seater solid teak dining sets in Thrissur.',
      },
      condition: 'GOOD',
      openToExchange: false,
      thumbnail: null,
      mediaCount: 4,
      cardSpecs: [
        { key: 'wood', label: 'Wood', valueText: 'Nilambur Teak', iconKey: 'forest' },
        { key: 'seats', label: 'Seats', valueText: '6-Seater', iconKey: 'table_restaurant' },
      ],
      localityName: 'Swaraj Round Thrissur',
      district: 'Thrissur',
      state: 'Kerala',
      publicPoint: { lat: 10.5292, lng: 76.2165 },
      locationPrecision: 'APPROXIMATE',
      hasBoundary: false,
      boundary: null,
      approxRadiusMeters: 380,
      riskNotice: null,
      riskSignals: [],
      isInspected: false,
      seller: {
        id: '44444444-4444-4444-8444-444444444404',
        displayName: 'Lakshmi Varma',
        avatarUrl: null,
        verifications: ['PHONE'],
        ratingAvg: 4.7,
        ratingCount: 6,
        memberSince: '2025-11-03T07:00:00.000Z',
        isProSeller: false,
      },
      canonicalWebUrl:
        'https://onwaymarket.in/listing/22222222-2222-4222-8222-222222222204',
      publishedAt: '2026-12-21T09:10:00.000Z',
      expiresAt: '2027-01-20T09:10:00.000Z',
    },
    {
      id: '22222222-2222-4222-8222-222222222205',
      publicCode: 'SX-CBE2026E',
      apiVersion: 'v1',
      modeKey: 'commercial',
      categoryKey: 'commercial.machinery',
      listingType: 'SALE',
      status: 'ACTIVE',
      title: '3-Phase Silent 25 kVA Kirloskar Diesel Generator — Low Hours, TN-37',
      description:
        'Acoustic canopy CPCB-II compliant 25 kVA Kirloskar generator with 620 running hours and partner load-bank inspection certificate.',
      attributes: {
        capacityKva: 25,
        phase: 'THREE_PHASE',
        runningHours: 620,
      },
      price: {
        amountInr: 245000,
        formatted: '₹2,45,000',
        shortFormatted: '₹2.45L',
        negotiable: true,
        listingType: 'SALE',
        pricePerUnit: null,
      },
      fairPriceVerdict: 'GOOD',
      fairPriceBand: {
        verdict: 'GOOD',
        bandMinInr: 240000,
        bandMaxInr: 285000,
        medianInr: 262000,
        deltaPct: -6.5,
        comparableCount: 11,
        radiusKm: 30,
        windowDays: 90,
        explanation:
          '6.5% below median for <1,000h 25 kVA CPCB-II generators in Coimbatore.',
      },
      condition: 'GOOD',
      openToExchange: false,
      thumbnail: null,
      mediaCount: 5,
      cardSpecs: [
        { key: 'kva', label: 'Output', valueText: '25 kVA · 3-Phase', iconKey: 'bolt' },
        { key: 'hours', label: 'Run Hours', valueText: '620 hrs', iconKey: 'schedule' },
      ],
      localityName: 'RS Puram Coimbatore',
      district: 'Coimbatore',
      state: 'Tamil Nadu',
      publicPoint: { lat: 11.0102, lng: 76.9538 },
      locationPrecision: 'APPROXIMATE',
      hasBoundary: false,
      boundary: null,
      approxRadiusMeters: 450,
      riskNotice: null,
      riskSignals: [],
      isInspected: true,
      seller: {
        id: '44444444-4444-4444-8444-444444444405',
        displayName: 'Kovai Industrial Equipments',
        avatarUrl: null,
        verifications: ['PHONE', 'DEALER_GST'],
        ratingAvg: 4.9,
        ratingCount: 22,
        memberSince: '2025-05-18T10:00:00.000Z',
        isProSeller: true,
      },
      canonicalWebUrl:
        'https://onwaymarket.in/listing/22222222-2222-4222-8222-222222222205',
      publishedAt: '2026-12-21T12:30:00.000Z',
      expiresAt: '2027-01-20T12:30:00.000Z',
    },
    {
      id: '22222222-2222-4222-8222-222222222206',
      publicCode: 'SX-BLR2026F',
      apiVersion: 'v1',
      modeKey: 'free',
      categoryKey: 'free.books_study',
      listingType: 'GIVEAWAY',
      status: 'ACTIVE',
      title: 'UPSC & Engineering Reference Books Bundle (14 Volumes) — Free Pickup',
      description:
        'Clean hardcover reference books for CS & General Studies. Free community giveaway near Indiranagar Metro SafeMeetSpot.',
      attributes: {
        bundleCount: 14,
        language: 'English',
      },
      price: {
        amountInr: 0,
        formatted: 'Free',
        shortFormatted: 'Free',
        negotiable: false,
        listingType: 'GIVEAWAY',
        pricePerUnit: null,
      },
      fairPriceVerdict: 'UNKNOWN',
      fairPriceBand: null,
      condition: 'GOOD',
      openToExchange: false,
      thumbnail: null,
      mediaCount: 3,
      cardSpecs: [
        { key: 'type', label: 'Giveaway', valueText: '₹0 Free Pickup', iconKey: 'redeem' },
        { key: 'qty', label: 'Items', valueText: '14 Books', iconKey: 'menu_book' },
      ],
      localityName: 'Indiranagar Bengaluru',
      district: 'Bengaluru Urban',
      state: 'Karnataka',
      publicPoint: { lat: 12.9801, lng: 77.6425 },
      locationPrecision: 'APPROXIMATE',
      hasBoundary: false,
      boundary: null,
      approxRadiusMeters: 310,
      riskNotice: null,
      riskSignals: [],
      isInspected: false,
      seller: {
        id: '44444444-4444-4444-8444-444444444406',
        displayName: 'Rohan Kulkarni',
        avatarUrl: null,
        verifications: ['PHONE', 'EMAIL'],
        ratingAvg: 5.0,
        ratingCount: 11,
        memberSince: '2025-08-22T15:00:00.000Z',
        isProSeller: false,
      },
      canonicalWebUrl:
        'https://onwaymarket.in/listing/22222222-2222-4222-8222-222222222206',
      publishedAt: '2026-12-22T06:00:00.000Z',
      expiresAt: '2027-01-21T06:00:00.000Z',
    },
    {
      id: '22222222-2222-4222-8222-222222222207',
      publicCode: 'SX-TVM2026G',
      apiVersion: 'v1',
      modeKey: 'real_estate',
      categoryKey: 'real_estate.land',
      listingType: 'SALE',
      status: 'ACTIVE',
      title: '6 Cent Residential Plot with 20ft Tarred Road — Kazhakkoottam Bypass',
      description:
        'Dry square 6-cent freehold residential plot 900m from Technopark Phase 3 gate with clear legal title, Municipal water line, and 20ft Corporation road frontage.',
      attributes: {
        area_value: 6,
        area_unit: 'cents',
        plot_type: 'residential',
        facing: 'east',
        road_width_ft: 20,
      },
      price: {
        amountInr: 4500000,
        formatted: '₹45,00,000',
        shortFormatted: '₹45L',
        negotiable: true,
        listingType: 'SALE',
        pricePerUnit: {
          value: 750000,
          unit: 'cent',
          formatted: '₹7.5 L/cent',
        },
      },
      fairPriceVerdict: 'GOOD',
      fairPriceBand: {
        verdict: 'GOOD',
        bandMinInr: 4320000,
        bandMaxInr: 4980000,
        medianInr: 4680000,
        deltaPct: -3.8,
        comparableCount: 16,
        radiusKm: 5,
        windowDays: 90,
        explanation:
          'Priced at ₹7.5 L/cent — 3.8% below the ₹7.8 L/cent median across 16 comparable residential plots in Kazhakkoottam.',
      },
      condition: null,
      openToExchange: false,
      thumbnail: null,
      mediaCount: 4,
      cardSpecs: [
        { key: 'area', label: 'Plot Area', valueText: '6 Cents', iconKey: 'landscape' },
        { key: 'plot_type', label: 'Type', valueText: 'Residential', iconKey: 'domain' },
        { key: 'road_width_ft', label: 'Road', valueText: '20 ft road', iconKey: 'add_road' },
      ],
      localityName: 'Technopark Kazhakkoottam',
      district: 'Thiruvananthapuram',
      state: 'Kerala',
      publicPoint: { lat: 8.5622, lng: 76.8805 },
      locationPrecision: 'APPROXIMATE',
      hasBoundary: false,
      boundary: null,
      approxRadiusMeters: 390,
      riskNotice: null,
      riskSignals: [],
      isInspected: true,
      seller: {
        id: '44444444-4444-4444-8444-444444444407',
        displayName: 'Sreejith Pillai',
        avatarUrl: null,
        verifications: ['PHONE', 'GOVT_ID'],
        ratingAvg: 4.9,
        ratingCount: 8,
        memberSince: '2025-07-14T09:00:00.000Z',
        isProSeller: false,
      },
      canonicalWebUrl:
        'https://onwaymarket.in/listing/22222222-2222-4222-8222-222222222207',
      publishedAt: '2026-12-22T09:30:00.000Z',
      expiresAt: '2027-02-20T09:30:00.000Z',
    },
  ]);

const FORBIDDEN_FIELD_SET: ReadonlySet<string> = new Set(
  FORBIDDEN_PUBLIC_API_LISTING_FIELDS,
);

/**
 * Enforces strict zero-PII and approximate-location privacy invariants on any
 * listing payload entering the SSR consumer web layer:
 * - Rejects any forbidden PII or exact-location field (`phone`, `phoneE164`,
 *   `email`, `location`, `exactLocation`, `riskScore`, `passwordHash`, `tokenHash`)
 *   at both top-level and `seller` level, and rejects `RiskSignal.details`.
 * - Rejects non-null `boundary` whenever `locationPrecision !== 'EXACT'`.
 * - Validates against `PublicListingDtoSchema`.
 */
export function assertZeroPiiPublicListing(raw: unknown): PublicListingDto {
  if (typeof raw !== 'object' || raw === null) {
    throw new Error('Invalid public listing payload: expected object');
  }
  const record = raw as Record<string, unknown>;
  for (const key of Object.keys(record)) {
    if (FORBIDDEN_FIELD_SET.has(key)) {
      throw new Error(
        `Privacy violation: forbidden PII/exact-location field '${key}' present on public listing`,
      );
    }
  }
  if (typeof record['seller'] === 'object' && record['seller'] !== null) {
    const sellerObj = record['seller'] as Record<string, unknown>;
    for (const key of Object.keys(sellerObj)) {
      if (FORBIDDEN_FIELD_SET.has(key)) {
        throw new Error(
          `Privacy violation: forbidden seller PII field '${key}' present on public listing`,
        );
      }
    }
  }
  if (Array.isArray(record['riskSignals'])) {
    for (const sig of record['riskSignals']) {
      if (
        typeof sig === 'object' &&
        sig !== null &&
        'details' in (sig as Record<string, unknown>)
      ) {
        throw new Error(
          "Privacy violation: raw 'RiskSignal.details' must not be exposed on public web listings",
        );
      }
    }
  }
  return PublicListingDtoSchema.parse(record);
}

/**
 * Sanitizes an untrusted/internal listing payload through `redactToPublicListingDto`
 * and double-checks it with `assertZeroPiiPublicListing`.
 */
export function sanitizePublicListingForWeb(
  raw: Record<string, unknown>,
): PublicListingDto {
  const redacted = redactToPublicListingDto(raw);
  return assertZeroPiiPublicListing(redacted);
}

/**
 * Infers Indian state name from district when mapping consumer `/v1/*`
 * `ListingCardDto` / `ListingDetailDto` records (which omit `state`) into
 * `PublicListingDto`.
 */
const DISTRICT_STATE_KEYWORDS: readonly {
  readonly state: string;
  readonly keywords: readonly string[];
}[] = [
  {
    state: 'Kerala',
    keywords: [
      'thiruvananthapuram', 'trivandrum', 'ernakulam', 'kochi', 'cochin',
      'kozhikode', 'calicut', 'thrissur', 'kollam', 'alappuzha', 'kottayam',
      'idukki', 'palakkad', 'malappuram', 'wayanad', 'kannur', 'kasaragod',
      'pathanamthitta',
    ],
  },
  {
    state: 'Tamil Nadu',
    keywords: [
      'chennai', 'coimbatore', 'madurai', 'tiruchirappalli', 'trichy', 'salem',
      'tirunelveli', 'erode', 'vellore', 'thoothukudi', 'thanjavur', 'kanchipuram',
      'chengalpattu', 'tiruppur', 'nagercoil', 'kanyakumari', 'hosur', 'dindigul',
    ],
  },
  {
    state: 'Karnataka',
    keywords: [
      'bengaluru', 'bangalore', 'mysuru', 'mysore', 'mangaluru', 'mangalore',
      'dakshina kannada', 'hubballi', 'dharwad', 'belagavi', 'belgaum',
      'kalaburagi', 'udupi', 'shivamogga', 'tumakuru', 'ballari', 'davangere',
    ],
  },
  {
    state: 'Maharashtra',
    keywords: [
      'mumbai', 'pune', 'nagpur', 'thane', 'nashik', 'aurangabad', 'chhatrapati sambhajinagar',
      'solapur', 'kolhapur', 'navi mumbai', 'raigad', 'satara', 'sangli', 'amravati',
      'pimpri', 'chinchwad', 'palghar',
    ],
  },
  {
    state: 'Delhi',
    keywords: ['delhi', 'new delhi', 'dwarka', 'rohini', 'shahdara', 'saket'],
  },
  {
    state: 'Telangana',
    keywords: [
      'hyderabad', 'rangareddy', 'medchal', 'warangal', 'nizamabad',
      'karimnagar', 'khammam', 'secunderabad', 'sangareddy',
    ],
  },
  {
    state: 'Andhra Pradesh',
    keywords: [
      'visakhapatnam', 'vizag', 'vijayawada', 'guntur', 'tirupati', 'nellore',
      'kurnool', 'kakinada', 'rajahmundry', 'anantapur', 'kadapa', 'amaravati',
    ],
  },
  {
    state: 'West Bengal',
    keywords: [
      'kolkata', 'calcutta', 'howrah', 'hooghly', 'darjeeling', 'siliguri',
      'durgapur', 'asansol', 'north 24 parganas', 'south 24 parganas', 'nadia',
    ],
  },
  {
    state: 'Gujarat',
    keywords: [
      'ahmedabad', 'surat', 'vadodara', 'baroda', 'rajkot', 'gandhinagar',
      'bhavnagar', 'jamnagar', 'junagadh', 'anand', 'vapi', 'bharuch', 'kutch',
    ],
  },
  {
    state: 'Rajasthan',
    keywords: [
      'jaipur', 'jodhpur', 'udaipur', 'kota', 'ajmer', 'bikaner', 'alwar',
      'bharatpur', 'sikar', 'bhilwara',
    ],
  },
  {
    state: 'Uttar Pradesh',
    keywords: [
      'lucknow', 'kanpur', 'noida', 'gautam buddha nagar', 'ghaziabad', 'agra',
      'varanasi', 'prayagraj', 'allahabad', 'meerut', 'bareilly', 'aligarh',
      'gorakhpur', 'moradabad', 'mathura', 'ayodhya', 'jhansi',
    ],
  },
  {
    state: 'Madhya Pradesh',
    keywords: [
      'indore', 'bhopal', 'jabalpur', 'gwalior', 'ujjain', 'sagar', 'rewa',
      'satna', 'dewas', 'ratlam',
    ],
  },
  {
    state: 'Punjab',
    keywords: [
      'ludhiana', 'amritsar', 'jalandhar', 'patiala', 'bathinda', 'mohali',
      'sahibzada ajit singh nagar', 'pathankot', 'hoshiarpur',
    ],
  },
  {
    state: 'Haryana',
    keywords: [
      'gurugram', 'gurgaon', 'faridabad', 'panipat', 'ambala', 'karnal',
      'rohtak', 'hisar', 'sonipat', 'panchkula', 'yamunanagar',
    ],
  },
  {
    state: 'Odisha',
    keywords: [
      'bhubaneswar', 'khordha', 'cuttack', 'rourkela', 'sundargarh', 'puri',
      'sambalpur', 'berhampur', 'ganjam', 'balasore',
    ],
  },
  {
    state: 'Bihar',
    keywords: [
      'patna', 'gaya', 'bhagalpur', 'muzaffarpur', 'purnia', 'darbhanga',
      'begusarai', 'nalanda',
    ],
  },
  {
    state: 'Assam',
    keywords: [
      'guwahati', 'kamrup', 'silchar', 'cachar', 'dibrugarh', 'jorhat',
      'tezpur', 'tinsukia', 'nagaon',
    ],
  },
  {
    state: 'Goa',
    keywords: ['goa', 'north goa', 'south goa', 'panaji', 'margao', 'vasco', 'mapusa'],
  },
  {
    state: 'Jharkhand',
    keywords: ['ranchi', 'jamshedpur', 'east singhbhum', 'dhanbad', 'bokaro', 'hazaribagh'],
  },
  {
    state: 'Chhattisgarh',
    keywords: ['raipur', 'bilaspur', 'durg', 'bhilai', 'korba', 'rajnandgaon'],
  },
  {
    state: 'Uttarakhand',
    keywords: ['dehradun', 'haridwar', 'nainital', 'haldwani', 'rishikesh', 'roorkee', 'udham singh nagar'],
  },
  {
    state: 'Himachal Pradesh',
    keywords: ['shimla', 'kangra', 'dharamshala', 'manali', 'kullu', 'mandi', 'solan'],
  },
  {
    state: 'Chandigarh',
    keywords: ['chandigarh'],
  },
  {
    state: 'Puducherry',
    keywords: ['puducherry', 'pondicherry', 'karaikal', 'mahe'],
  },
  {
    state: 'Jammu and Kashmir',
    keywords: ['srinagar', 'jammu', 'anantnag', 'baramulla', 'udhampur'],
  },
];

export function inferStateFromDistrict(
  district: string | undefined | null,
): string {
  const norm = district?.trim().toLowerCase() ?? '';
  if (!norm) {
    return 'India';
  }
  const panCityMatch = PAN_INDIA_POPULAR_CITIES.find(
    (c) => c.district.toLowerCase() === norm || c.label.toLowerCase() === norm || c.key === norm,
  );
  if (panCityMatch) {
    return panCityMatch.state;
  }
  const hubMatch = MULTI_CITY_HUBS.find(
    (h) => h.district.toLowerCase() === norm || h.label.toLowerCase() === norm,
  );
  if (hubMatch) {
    return hubMatch.state;
  }
  for (const entry of DISTRICT_STATE_KEYWORDS) {
    if (entry.keywords.some((kw) => norm.includes(kw))) {
      return entry.state;
    }
  }
  const exactState = INDIAN_STATES_AND_UTS.find((s) => s.toLowerCase() === norm);
  if (exactState) {
    return exactState;
  }
  return 'India';
}

/**
 * Maps an anonymous consumer `/v1/search` (`ListingCardDto`) or
 * `/v1/listings/:id` (`ListingDetailDto`) payload into a zero-PII
 * `PublicListingDto` verified through `sanitizePublicListingForWeb` &
 * `assertZeroPiiPublicListing`.
 */
export function mapConsumerListingToPublicListingDto(
  rawInput: ListingCardDto | ListingDetailDto | Readonly<Record<string, unknown>>,
): PublicListingDto {
  const raw = rawInput as Record<string, unknown>;
  const rawSeller =
    typeof raw['seller'] === 'object' && raw['seller'] !== null
      ? (raw['seller'] as Record<string, unknown>)
      : {};
  const id = typeof raw['id'] === 'string' ? raw['id'] : '';
  const district =
    typeof raw['district'] === 'string' && raw['district'].trim().length > 0
      ? raw['district']
      : 'India';
  const state =
    typeof raw['state'] === 'string' && raw['state'].trim().length > 0
      ? raw['state']
      : inferStateFromDistrict(district);
  const publishedAt =
    typeof raw['publishedAt'] === 'string' ? raw['publishedAt'] : null;
  const createdAt =
    typeof raw['createdAt'] === 'string' ? raw['createdAt'] : null;
  const locationPrecision =
    raw['locationPrecision'] === 'EXACT' ? 'EXACT' : 'APPROXIMATE';

  const normalizedPayload: Record<string, unknown> = {
    ...raw,
    apiVersion: 'v1',
    state,
    publishedAt,
    expiresAt:
      typeof raw['expiresAt'] === 'string' ? raw['expiresAt'] : null,
    attributes:
      typeof raw['attributes'] === 'object' &&
      raw['attributes'] !== null &&
      !Array.isArray(raw['attributes'])
        ? raw['attributes']
        : {},
    cardSpecs: Array.isArray(raw['cardSpecs']) ? raw['cardSpecs'] : [],
    locationPrecision,
    hasBoundary: Boolean(raw['hasBoundary']),
    boundary:
      locationPrecision === 'EXACT' &&
      typeof raw['boundary'] === 'object' &&
      raw['boundary'] !== null
        ? raw['boundary']
        : null,
    canonicalWebUrl:
      typeof raw['canonicalWebUrl'] === 'string'
        ? raw['canonicalWebUrl']
        : id
          ? `https://onwaymarket.in/listing/${encodeURIComponent(id)}`
          : undefined,
    seller: {
      ...rawSeller,
      ratingCount:
        typeof rawSeller['ratingCount'] === 'number'
          ? rawSeller['ratingCount']
          : 0,
      memberSince:
        typeof rawSeller['memberSince'] === 'string'
          ? rawSeller['memberSince']
          : publishedAt ?? createdAt ?? '2025-01-01T00:00:00.000Z',
      isProSeller:
        typeof rawSeller['isProSeller'] === 'boolean'
          ? rawSeller['isProSeller']
          : false,
    },
  };

  return sanitizePublicListingForWeb(normalizedPayload);
}

export class WebApiHttpError extends Error {
  public readonly status: number;
  public readonly code: ErrorCode | 'INTERNAL_ERROR';
  public readonly details: readonly ApiErrorDetail[];
  public readonly requestId: string | null;

  public constructor(params: {
    status: number;
    code: ErrorCode | 'INTERNAL_ERROR';
    message: string;
    details?: readonly ApiErrorDetail[];
    requestId?: string | null;
  }) {
    super(params.message);
    this.name = 'WebApiHttpError';
    this.status = params.status;
    this.code = params.code;
    this.details = params.details ?? [];
    this.requestId = params.requestId ?? null;
  }
}

export type FetchLike = (
  input: string | URL | Request,
  init?: RequestInit,
) => Promise<Response>;

export interface WebApiClientOptions {
  readonly baseUrl?: string;
  readonly publicApiKey?: string;
  readonly fetchImpl?: FetchLike;
  readonly timeoutMs?: number;
}

export interface MarketplaceDiscoveryResult {
  readonly listings: readonly PublicListingDto[];
  readonly modes: readonly ModeSummaryDto[];
  readonly localities: readonly LocalityDto[];
  readonly source: 'live_api' | 'ssr_fallback';
}

export class WebApiClient {
  private readonly baseUrl: string;
  private readonly publicApiKey: string | undefined;
  private readonly fetchImpl: FetchLike;
  private readonly timeoutMs: number;

  public constructor(options: WebApiClientOptions = {}) {
    const rawBase =
      options.baseUrl ??
      process.env['SELLOX_API_BASE_URL'] ??
      process.env['API_INTERNAL_BASE_URL'] ??
      process.env['NEXT_PUBLIC_API_BASE_URL'] ??
      DEFAULT_WEB_API_BASE_URL;
    this.baseUrl = rawBase.replace(/\/+$/, '');
    const resolvedKey =
      options.publicApiKey ?? process.env['SELLOX_PUBLIC_WEB_API_KEY'];
    this.publicApiKey =
      resolvedKey && resolvedKey.trim().length > 0
        ? resolvedKey.trim()
        : undefined;
    this.fetchImpl = options.fetchImpl ?? globalThis.fetch;
    this.timeoutMs = options.timeoutMs ?? 2500;
  }

  private buildUrl(
    pathname: string,
    query?: Readonly<Record<string, string | number | boolean | undefined>>,
  ): string {
    const normalizedPath = pathname.startsWith('/') ? pathname : `/${pathname}`;
    const url = new URL(`${this.baseUrl}${normalizedPath}`);
    if (query) {
      for (const [key, value] of Object.entries(query)) {
        if (value !== undefined) {
          url.searchParams.set(key, String(value));
        }
      }
    }
    return url.toString();
  }

  private async requestJson<T>(params: {
    method: 'GET' | 'POST';
    path: string;
    query?: Readonly<Record<string, string | number | boolean | undefined>>;
    body?: unknown;
    acceptLanguage?: string;
    parse: (raw: unknown) => T;
  }): Promise<T> {
    const headers: Record<string, string> = {
      Accept: 'application/json',
      ...(params.method === 'GET' ? ssrHeaders() : {}),
    };
    if (this.publicApiKey) {
      headers['X-SellOx-Api-Key'] = this.publicApiKey;
    }
    if (params.acceptLanguage) {
      headers['Accept-Language'] = params.acceptLanguage;
    }
    if (params.body !== undefined) {
      headers['Content-Type'] = 'application/json';
    }

    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), this.timeoutMs);

    let response: Response;
    try {
      response = await this.fetchImpl(
        this.buildUrl(params.path, params.query),
        {
          method: params.method,
          headers,
          signal: controller.signal,
          ...(params.body !== undefined
            ? { body: JSON.stringify(params.body) }
            : {}),
        },
      );
    } finally {
      clearTimeout(timer);
    }

    const rawText = await response.text();
    let parsedJson: unknown = null;
    if (rawText.trim().length > 0) {
      try {
        parsedJson = JSON.parse(rawText);
      } catch {
        throw new WebApiHttpError({
          status: response.status,
          code: 'INTERNAL_ERROR',
          message: `Malformed JSON response from ${params.method} ${params.path}`,
        });
      }
    }

    if (!response.ok) {
      const parsedErr = ApiErrorEnvelopeSchema.safeParse(parsedJson);
      if (parsedErr.success) {
        throw new WebApiHttpError({
          status: response.status,
          code: parsedErr.data.error.code,
          message: parsedErr.data.error.message,
          details: parsedErr.data.error.details ?? [],
          requestId: parsedErr.data.error.requestId,
        });
      }
      throw new WebApiHttpError({
        status: response.status,
        code:
          response.status === 401
            ? 'UNAUTHORIZED'
            : response.status === 403
              ? 'FORBIDDEN'
              : response.status === 404
                ? 'NOT_FOUND'
                : response.status === 429
                  ? 'RATE_LIMITED'
                  : 'INTERNAL_ERROR',
        message: `Public Web API request failed with HTTP ${response.status}`,
      });
    }

    return params.parse(parsedJson);
  }

  public async listPublicListings(
    query: Partial<PublicListingsQuery> = {},
    acceptLanguage?: string,
  ): Promise<PublicListingsResponse> {
    const validated = PublicListingsQuerySchema.parse(query);
    const envelopeSchema = apiSuccessSchema(PublicListingsResponseSchema);
    return this.requestJson({
      method: 'GET',
      path: '/public/v1/listings',
      query: {
        mode: validated.mode,
        categoryKey: validated.categoryKey,
        listingType: validated.listingType,
        q: validated.q,
        district: validated.district,
        localityId: validated.localityId,
        lat: validated.lat,
        lng: validated.lng,
        radiusKm: validated.radiusKm,
        minPriceInr: validated.minPriceInr,
        maxPriceInr: validated.maxPriceInr,
        condition: validated.condition,
        sort: validated.sort,
        limit: validated.limit,
        cursor: validated.cursor,
      },
      ...(acceptLanguage ? { acceptLanguage } : {}),
      parse: (raw) => {
        const result = envelopeSchema.parse(raw).data;
        return {
          items: result.items.map((item) => assertZeroPiiPublicListing(item)),
          pagination: result.pagination,
        };
      },
    });
  }

  public async getPublicListing(
    idOrCode: string,
    acceptLanguage?: string,
  ): Promise<PublicListingDto> {
    const { id } = PublicListingIdParamSchema.parse({ id: idOrCode });
    const envelopeSchema = apiSuccessSchema(PublicListingDtoSchema);
    return this.requestJson({
      method: 'GET',
      path: `/public/v1/listings/${encodeURIComponent(id)}`,
      ...(acceptLanguage ? { acceptLanguage } : {}),
      parse: (raw) => {
        const parsed = envelopeSchema.parse(raw).data;
        return assertZeroPiiPublicListing(parsed);
      },
    });
  }

  public async listPublicModes(
    acceptLanguage?: string,
  ): Promise<readonly ModeSummaryDto[]> {
    const envelopeSchema = apiSuccessSchema(z.array(ModeSummaryDtoSchema));
    return this.requestJson({
      method: 'GET',
      path: '/public/v1/modes',
      ...(acceptLanguage ? { acceptLanguage } : {}),
      parse: (raw) => envelopeSchema.parse(raw).data,
    });
  }

  public async listPublicLocalities(
    query: Partial<LocalitySearchQuery> = {},
    acceptLanguage?: string,
  ): Promise<readonly LocalityDto[]> {
    const validated = LocalitySearchQuerySchema.parse(query);
    const envelopeSchema = apiSuccessSchema(z.array(LocalityDtoSchema));
    return this.requestJson({
      method: 'GET',
      path: '/public/v1/localities',
      query: {
        q: validated.q,
        district: validated.district,
        lat: validated.lat,
        lng: validated.lng,
        limit: validated.limit,
      },
      ...(acceptLanguage ? { acceptLanguage } : {}),
      parse: (raw) => envelopeSchema.parse(raw).data,
    });
  }

  public async requestPartnerQuotes(
    body: PartnerQuoteRequest,
  ): Promise<PartnerQuotesResponse> {
    const validated = PartnerQuoteRequestSchema.parse(body);
    const envelopeSchema = apiSuccessSchema(PartnerQuotesResponseSchema);
    return this.requestJson({
      method: 'POST',
      path: '/public/v1/partners/quotes',
      body: validated,
      parse: (raw) => envelopeSchema.parse(raw).data,
    });
  }

  /**
   * Anonymous consumer `/v1/search` call used by SSR web discovery when
   * `SELLOX_PUBLIC_WEB_API_KEY` is unset. Maps every `ListingCardDto` cleanly
   * into a zero-PII `PublicListingDto`.
   */
  public async listConsumerSearchListings(
    params: {
      readonly mode?: ModeKey;
      readonly q?: string;
      readonly lat?: number;
      readonly lng?: number;
      readonly radiusKm?: number;
      readonly state?: string;
      readonly district?: string;
      readonly priceMin?: number;
      readonly priceMax?: number;
      readonly sort?: SortOrder;
      readonly limit?: number;
    } = {},
    acceptLanguage?: string,
  ): Promise<readonly PublicListingDto[]> {
    const searchEnvelopeSchema = z.object({
      data: z.array(z.record(z.string(), z.unknown())),
    });
    return this.requestJson({
      method: 'GET',
      path: '/v1/search',
      query: {
        mode: params.mode ?? 'all',
        q: params.q,
        lat: params.lat,
        lng: params.lng,
        radiusKm: params.radiusKm,
        state: params.state,
        district: params.district,
        priceMin: params.priceMin,
        priceMax: params.priceMax,
        sort: params.sort,
        limit: params.limit ?? 20,
      },
      ...(acceptLanguage ? { acceptLanguage } : {}),
      parse: (raw) => {
        const parsed = searchEnvelopeSchema.parse(raw);
        return parsed.data.map((card) => mapConsumerListingToPublicListingDto(card));
      },
    });
  }

  /**
   * Anonymous consumer `/v1/modes` call used when `SELLOX_PUBLIC_WEB_API_KEY` is unset.
   */
  public async listConsumerModes(
    acceptLanguage?: string,
  ): Promise<readonly ModeSummaryDto[]> {
    const envelopeSchema = apiSuccessSchema(z.array(ModeSummaryDtoSchema));
    return this.requestJson({
      method: 'GET',
      path: '/v1/modes',
      ...(acceptLanguage ? { acceptLanguage } : {}),
      parse: (raw) => envelopeSchema.parse(raw).data,
    });
  }

  /**
   * Anonymous consumer `/v1/listings/:id` call used when `SELLOX_PUBLIC_WEB_API_KEY`
   * is unset. Maps `ListingDetailDto` into a zero-PII `PublicListingDto`.
   */
  public async getConsumerListing(
    idOrCode: string,
    acceptLanguage?: string,
  ): Promise<PublicListingDto> {
    const { id } = PublicListingIdParamSchema.parse({ id: idOrCode });
    const envelopeSchema = apiSuccessSchema(z.record(z.string(), z.unknown()));
    return this.requestJson({
      method: 'GET',
      path: `/v1/listings/${encodeURIComponent(id)}`,
      ...(acceptLanguage ? { acceptLanguage } : {}),
      parse: (raw) => {
        const detail = envelopeSchema.parse(raw).data;
        return mapConsumerListingToPublicListingDto(detail);
      },
    });
  }

  /**
   * SSR Discovery loader:
   * - Uses `/public/v1/listings` + `/public/v1/modes` when `this.publicApiKey` is set.
   * - Otherwise calls anonymous consumer `/v1/search` + `/v1/modes` directly so live
   *   API data loads even when `SELLOX_PUBLIC_WEB_API_KEY` is unset!
   * - Returns no listings (`source: 'ssr_fallback'`) when the API call fails.
   */
  public async loadMarketplaceDiscovery(params: {
    readonly mode?: ModeKey;
    readonly city?: WebCityKey | string | 'all';
    readonly lat?: number;
    readonly lng?: number;
    readonly radiusKm?: number;
    readonly state?: string;
    readonly district?: string;
    readonly q?: string;
    readonly sort?: SortOrder;
    readonly minPriceInr?: number;
    readonly maxPriceInr?: number;
    readonly acceptLanguage?: string;
  } = {}): Promise<MarketplaceDiscoveryResult> {
    const selectedMode = params.mode ?? 'all';
    const panCityFilter =
      params.city && params.city !== 'all'
        ? resolvePanIndiaCity(params.city)
        : null;
    const explicitLat =
      typeof params.lat === 'number' && Number.isFinite(params.lat)
        ? params.lat
        : undefined;
    const explicitLng =
      typeof params.lng === 'number' && Number.isFinite(params.lng)
        ? params.lng
        : undefined;
    const hasExplicitCoords = explicitLat !== undefined && explicitLng !== undefined;
    const explicitRadiusKm =
      typeof params.radiusKm === 'number' && Number.isFinite(params.radiusKm) && params.radiusKm > 0
        ? params.radiusKm
        : 25;
    const explicitDistrict = params.district?.trim() || undefined;
    const explicitState = params.state?.trim() || undefined;
    const resolvedDistrict = explicitDistrict ?? panCityFilter?.district;
    const searchQuery = params.q?.trim() || undefined;
    const minPriceInr =
      params.minPriceInr !== undefined && Number.isFinite(params.minPriceInr) && params.minPriceInr >= 0
        ? Math.floor(params.minPriceInr)
        : undefined;
    const maxPriceInr =
      params.maxPriceInr !== undefined && Number.isFinite(params.maxPriceInr) && params.maxPriceInr >= 0
        ? Math.floor(params.maxPriceInr)
        : undefined;
    const effectiveSort: SortOrder | undefined =
      params.sort &&
      (minPriceInr === undefined || maxPriceInr === undefined || minPriceInr <= maxPriceInr)
        ? params.sort
        : undefined;

    try {
      if (this.publicApiKey) {
        const nearestAnchor =
          !hasExplicitCoords && effectiveSort === 'nearest' && !panCityFilter && !explicitDistrict
            ? MULTI_CITY_HUBS[0]!.locality.center
            : null;
        const [listingsResp, modes] = await Promise.all([
          this.listPublicListings(
            {
              ...(selectedMode !== 'all' ? { mode: selectedMode } : {}),
              ...(hasExplicitCoords
                ? { lat: explicitLat, lng: explicitLng, radiusKm: explicitRadiusKm }
                : resolvedDistrict
                  ? { district: resolvedDistrict }
                  : nearestAnchor
                    ? { lat: nearestAnchor.lat, lng: nearestAnchor.lng, radiusKm: 50 }
                    : {}),
              ...(searchQuery ? { q: searchQuery } : {}),
              ...(minPriceInr !== undefined ? { minPriceInr } : {}),
              ...(maxPriceInr !== undefined &&
              (minPriceInr === undefined || maxPriceInr >= minPriceInr)
                ? { maxPriceInr }
                : {}),
              ...(effectiveSort ? { sort: effectiveSort } : {}),
              limit: 20,
            },
            params.acceptLanguage,
          ),
          this.listPublicModes(params.acceptLanguage),
        ]);
        return {
          listings: listingsResp.items,
          modes,
          localities: MULTI_CITY_HUBS.map((hub) => hub.locality),
          source: 'live_api',
        };
      }

      const geoOrigin = hasExplicitCoords
        ? {
            lat: explicitLat,
            lng: explicitLng,
            radiusKm: explicitRadiusKm,
          }
        : panCityFilter
          ? {
              lat: panCityFilter.center.lat,
              lng: panCityFilter.center.lng,
              radiusKm: 35,
            }
          : effectiveSort === 'nearest' && !explicitDistrict && !explicitState
            ? {
                lat: MULTI_CITY_HUBS[0]!.locality.center.lat,
                lng: MULTI_CITY_HUBS[0]!.locality.center.lng,
                radiusKm: 100,
              }
            : null;

      const [consumerListings, consumerModes] = await Promise.all([
        this.listConsumerSearchListings(
          {
            mode: selectedMode,
            ...(searchQuery ? { q: searchQuery } : {}),
            ...(geoOrigin
              ? {
                  lat: geoOrigin.lat,
                  lng: geoOrigin.lng,
                  radiusKm: geoOrigin.radiusKm,
                }
              : {}),
            ...(!geoOrigin && explicitDistrict ? { district: explicitDistrict } : {}),
            ...(explicitState ? { state: explicitState } : {}),
            ...(minPriceInr !== undefined ? { priceMin: minPriceInr } : {}),
            ...(maxPriceInr !== undefined &&
            (minPriceInr === undefined || maxPriceInr >= minPriceInr)
              ? { priceMax: maxPriceInr }
              : {}),
            ...(effectiveSort ? { sort: effectiveSort } : {}),
            limit: 20,
          },
          params.acceptLanguage,
        ),
        this.listConsumerModes(params.acceptLanguage),
      ]);

      return {
        listings: consumerListings,
        modes: consumerModes,
        localities: MULTI_CITY_HUBS.map((hub) => hub.locality),
        source: 'live_api',
      };
    } catch (err) {
      console.error('marketplace listings unavailable', err);
      return {
        listings: [],
        modes: FALLBACK_PUBLIC_MODES,
        localities: MULTI_CITY_HUBS.map((hub) => hub.locality),
        source: 'ssr_fallback',
      };
    }
  }

  /**
   * SSR Listing Detail loader by UUID or `SX-*` publicCode:
   * - Calls `/public/v1/listings/:id` when `this.publicApiKey` is set.
   * - Calls anonymous consumer `/v1/listings/:id` when `this.publicApiKey` is unset.
   * - Rethrows API failures other than 404.
   */
  public async loadListingDetail(
    idOrCode: string,
    acceptLanguage?: string,
  ): Promise<{
    readonly listing: PublicListingDto | null;
    readonly source: 'live_api' | 'ssr_fallback';
  }> {
    const normalized = idOrCode.trim();
    if (!normalized) {
      return { listing: null, source: 'ssr_fallback' };
    }

    try {
      const liveListing = this.publicApiKey
        ? await this.getPublicListing(normalized, acceptLanguage)
        : await this.getConsumerListing(normalized, acceptLanguage);
      return { listing: liveListing, source: 'live_api' };
    } catch (err) {
      if (err instanceof WebApiHttpError && err.status === 404) {
        return { listing: null, source: 'live_api' };
      }
      // Surface the failure: a 5xx is retried by crawlers, a 404 would drop the page.
      throw err;
    }
  }
}

export function createWebApiClient(
  options: WebApiClientOptions = {},
): WebApiClient {
  return new WebApiClient(options);
}

