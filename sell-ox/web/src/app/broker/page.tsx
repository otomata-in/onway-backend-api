'use client';

import type {
  BatchCreateListingDraftsResponse,
  HeatmapMetric,
  HeatmapResponse,
  ListingCardDto,
  ListingStatus,
  ListingType,
  McpStatusDto,
  MeReferralsDashboardDto,
  ModeKey,
  PriceEstimateResponse,
  PriceTrendResponse,
  PublicApiKeyDto,
  PublicApiKeysListResponse,
  SellerAnalyticsWindow,
  SellerFunnelAnalyticsDto,
  SellerStatsSummaryDto,
  UserMeDto,
} from '@sellox/contracts';
import Link from 'next/link';
import {
  type ChangeEvent,
  type FormEvent,
  useCallback,
  useEffect,
  useMemo,
  useState,
} from 'react';
import {
  ConsumerApiError,
  MODE_THEMES,
  apiFetch,
  formatCompactInr,
  formatInr,
  readWebSession,
  subscribeWebSession,
  type WebAuthSession,
} from '../../lib/consumerApi';
import { useT } from '../../components/LocaleProvider';
import { useMobileBarTitle } from '../../lib/mobileBar';

// ============================================================================
// Types & Constants
// ============================================================================

type BrokerTab = 'dashboard' | 'inventory' | 'crm' | 'intel' | 'plans' | 'ai';
type ImporterMode = 'csv' | 'whatsapp';
type LeadStageFilter = 'ALL' | 'NEW' | 'OFFER' | 'VISIT' | 'CLOSED';
type InventorySortKey = 'updatedAt' | 'priceInr' | 'title' | 'status' | 'views';
type BulkActionType = 'PUBLISH' | 'PAUSE' | 'RENEW' | 'PRICE_ADJUST_PCT' | 'DELETE';

interface ExtendedUserMe extends UserMeDto {
  readonly quotas: UserMeDto['quotas'] & {
    readonly mcpDailyCallsLimit?: number;
  };
}

interface BrokerListingItem extends ListingCardDto {
  readonly sellerStats?: {
    readonly views: number;
    readonly saves: number;
    readonly chats: number;
    readonly pendingOffers: number;
    readonly priceHint?: string | null;
  };
  readonly updatedAt?: string;
}

interface ParsedDraftRow {
  readonly rowIndex: number;
  readonly modeKey: ModeKey;
  readonly categoryKey: string;
  readonly listingType: ListingType;
  readonly title: string;
  readonly priceInr: number;
  readonly locality: string;
  readonly description: string;
  readonly lat: number;
  readonly lng: number;
  readonly warning?: string;
}

interface BrokerLeadItem {
  readonly id: string;
  readonly conversationId: string;
  readonly listingId: string;
  readonly listingTitle: string;
  readonly listingPriceInr: number | null;
  readonly buyerName: string;
  readonly buyerVerified: boolean;
  readonly buyerBadges: readonly string[];
  readonly stage: LeadStageFilter;
  readonly rawStage: string;
  readonly unreadCount: number;
  readonly latestMessage: string;
  readonly pendingOfferInr: number | null;
  readonly upcomingVisitAt: string | null;
  readonly updatedAt: string;
}

interface CityPreset {
  readonly key: string;
  readonly label: string;
  readonly district: string;
  readonly lat: number;
  readonly lng: number;
  readonly bbox: string;
}

interface CategoryOption {
  readonly modeKey: ModeKey;
  readonly categoryKey: string;
  readonly label: string;
}

const CITY_PRESETS: readonly CityPreset[] = [
  {
    key: 'kochi',
    label: 'Kochi (Ernakulam)',
    district: 'Ernakulam',
    lat: 9.9312,
    lng: 76.2673,
    bbox: '76.18,9.85,76.42,10.10',
  },
  {
    key: 'thrissur',
    label: 'Thrissur',
    district: 'Thrissur',
    lat: 10.5276,
    lng: 76.2144,
    bbox: '76.12,10.44,76.30,10.60',
  },
  {
    key: 'trivandrum',
    label: 'Thiruvananthapuram',
    district: 'Thiruvananthapuram',
    lat: 8.5241,
    lng: 76.9366,
    bbox: '76.84,8.42,77.04,8.64',
  },
  {
    key: 'kozhikode',
    label: 'Kozhikode',
    district: 'Kozhikode',
    lat: 11.2588,
    lng: 75.7804,
    bbox: '75.70,11.18,75.88,11.35',
  },
  {
    key: 'coimbatore',
    label: 'Coimbatore',
    district: 'Coimbatore',
    lat: 11.0168,
    lng: 76.9558,
    bbox: '76.86,10.92,77.08,11.10',
  },
  {
    key: 'bengaluru',
    label: 'Bengaluru Urban',
    district: 'Bengaluru Urban',
    lat: 12.9716,
    lng: 77.5946,
    bbox: '77.45,12.82,77.78,13.12',
  },
  {
    key: 'chennai',
    label: 'Chennai',
    district: 'Chennai',
    lat: 13.0827,
    lng: 80.2707,
    bbox: '80.12,12.90,80.34,13.20',
  },
  {
    key: 'hyderabad',
    label: 'Hyderabad',
    district: 'Hyderabad',
    lat: 17.385,
    lng: 78.4867,
    bbox: '78.30,17.28,78.60,17.54',
  },
  {
    key: 'mumbai',
    label: 'Mumbai',
    district: 'Mumbai',
    lat: 19.076,
    lng: 72.8777,
    bbox: '72.76,18.89,72.99,19.27',
  },
  {
    key: 'delhi',
    label: 'Delhi NCR',
    district: 'New Delhi',
    lat: 28.6139,
    lng: 77.209,
    bbox: '76.95,28.40,77.45,28.88',
  },
  {
    key: 'pune',
    label: 'Pune',
    district: 'Pune',
    lat: 18.5204,
    lng: 73.8567,
    bbox: '73.72,18.42,73.99,18.65',
  },
  {
    key: 'kolkata',
    label: 'Kolkata',
    district: 'Kolkata',
    lat: 22.5726,
    lng: 88.3639,
    bbox: '88.24,22.45,88.50,22.68',
  },
  {
    key: 'ahmedabad',
    label: 'Ahmedabad',
    district: 'Ahmedabad',
    lat: 23.0225,
    lng: 72.5714,
    bbox: '72.45,22.92,72.70,23.14',
  },
  {
    key: 'jaipur',
    label: 'Jaipur',
    district: 'Jaipur',
    lat: 26.9124,
    lng: 75.7873,
    bbox: '75.68,26.80,75.90,27.02',
  },
];

const INTEL_CATEGORIES: readonly CategoryOption[] = [
  {
    modeKey: 'real_estate',
    categoryKey: 'real_estate.residential_apartments',
    label: 'Real Estate · Residential Apartments',
  },
  {
    modeKey: 'real_estate',
    categoryKey: 'real_estate.residential_houses',
    label: 'Real Estate · Independent Houses / Villas',
  },
  {
    modeKey: 'real_estate',
    categoryKey: 'real_estate.plots_land',
    label: 'Real Estate · Plots & Land',
  },
  {
    modeKey: 'real_estate',
    categoryKey: 'real_estate.commercial',
    label: 'Real Estate · Commercial Spaces',
  },
  {
    modeKey: 'motors',
    categoryKey: 'motors.cars',
    label: 'Motors · Used Cars',
  },
  {
    modeKey: 'motors',
    categoryKey: 'motors.bikes',
    label: 'Motors · Bikes & Scooters',
  },
  {
    modeKey: 'gadgets',
    categoryKey: 'gadgets.mobiles',
    label: 'Gadgets · Smartphones',
  },
];

const ANALYTICS_WINDOWS: readonly SellerAnalyticsWindow[] = ['7d', '30d', '90d'];

const BROKER_NOTES_STORAGE_KEY = 'sellox_broker_lead_notes_v1';

const SAMPLE_CSV = `modeKey,categoryKey,listingType,title,priceInr,locality,description
real_estate,real_estate.residential_apartments,SALE,3BHK Lakeview Flat in Kakkanad 1650 sqft,8800000,Kakkanad Kochi,Ready to move 3BHK near Infopark with covered car parking and clubhouse.
real_estate,real_estate.plots_land,SALE,10 Cent Residential Plot Edappally Bypass,14500000,Edappally Kochi,Corner residential plot with 6m tar road access and clear title deed.
motors,motors.cars,SALE,2022 Hyundai Creta SX Diesel Manual 32000km,1385000,Indiranagar Bengaluru,Single owner full service history zero dep insurance valid till Dec 2026.`;

const SAMPLE_WHATSAPP = `🔥 Urgent Sale: 3BHK Independent Villa in Kakkanad Kochi
1850 sqft, 5 cent land, covered parking, near Infopark
Price: 1.15 Cr negotiable

2021 Maruti Suzuki Swift ZXI Petrol
28,000 km driven, single owner, Bengaluru Whitefield
Asking 6.45 Lakh only

2BHK Semi-Furnished Flat for Rent in Panampilly Nagar Kochi
1150 sqft, lift + power backup
Rent 26k per month`;

const PRICING_TIERS = [
  {
    id: 'free',
    name: 'Individual Free',
    priceLabel: '₹0',
    period: 'forever',
    highlight: false,
    badge: 'Standard',
    activeAds: '10 Active Ads',
    boostCredits: 'Earn via Referrals',
    mcpQuota: '100 MCP calls/day',
    teamSeats: '1 Seat',
    importer: 'Single listing flow',
    crm: 'Standard Deal Chat',
    commission: '0% Commission · Exclusive 1-to-1 Leads',
  },
  {
    id: 'starter',
    name: 'Broker Starter',
    priceLabel: '₹499',
    period: '/month',
    highlight: false,
    badge: 'Growing',
    activeAds: '50 Active Ads',
    boostCredits: '3 Boost Credits / mo',
    mcpQuota: '1,000 MCP calls/day',
    teamSeats: '2 Team Seats',
    importer: 'CSV & WhatsApp Importer (25/batch)',
    crm: 'Unified Lead CRM + Notes',
    commission: '0% Commission · Exclusive 1-to-1 Leads',
  },
  {
    id: 'pro',
    name: 'Broker Pro',
    priceLabel: '₹1,499',
    period: '/month',
    highlight: true,
    badge: '60 Days Free on GST/RERA Verification',
    activeAds: '200 Active Ads',
    boostCredits: '10 Boost Credits / mo',
    mcpQuota: '10,000 MCP calls/day',
    teamSeats: '5 Team Seats',
    importer: 'Bulk CSV + WhatsApp Importer (50/batch)',
    crm: 'Full Lead CRM + Bulk Price Tools',
    commission: '0% Commission · Exclusive 1-to-1 Leads',
  },
  {
    id: 'agency',
    name: 'Agency',
    priceLabel: '₹3,999',
    period: '/month',
    highlight: false,
    badge: 'Enterprise Desk',
    activeAds: 'Unlimited Active Ads',
    boostCredits: '30 Boost Credits / mo',
    mcpQuota: '50,000 MCP calls/day',
    teamSeats: '20 Team Seats',
    importer: 'Dedicated API + Webhooks + Batch Sync',
    crm: 'Multi-Agent CRM & Priority Support',
    commission: '0% Commission · Exclusive 1-to-1 Leads',
  },
] as const;

// ============================================================================
// Helpers: Locality Resolution, CSV & WhatsApp Parsers, Lead Normalizers
// ============================================================================

function resolveLocalityCoords(locality: string): { lat: number; lng: number } {
  const lower = locality.toLowerCase();
  if (lower.includes('bengaluru') || lower.includes('bangalore') || lower.includes('indiranagar') || lower.includes('whitefield') || lower.includes('koramangala')) {
    return { lat: 12.9716, lng: 77.5946 };
  }
  if (lower.includes('thrissur') || lower.includes('swaraj round') || lower.includes('guruvayur')) {
    return { lat: 10.5276, lng: 76.2144 };
  }
  if (lower.includes('trivandrum') || lower.includes('thiruvananthapuram') || lower.includes('kazhakootam') || lower.includes('kazhakkoottam') || lower.includes('technopark')) {
    return { lat: 8.5241, lng: 76.9366 };
  }
  if (lower.includes('kozhikode') || lower.includes('calicut') || lower.includes('cyberpark')) {
    return { lat: 11.2588, lng: 75.7804 };
  }
  if (lower.includes('coimbatore') || lower.includes('rs puram') || lower.includes('peelamedu')) {
    return { lat: 11.0168, lng: 76.9558 };
  }
  if (lower.includes('chennai') || lower.includes('adyar') || lower.includes('omr') || lower.includes('velachery')) {
    return { lat: 13.0827, lng: 80.2707 };
  }
  if (lower.includes('hyderabad') || lower.includes('gachibowli') || lower.includes('hitech') || lower.includes('banjara')) {
    return { lat: 17.385, lng: 78.4867 };
  }
  if (lower.includes('mumbai') || lower.includes('bandra') || lower.includes('andheri') || lower.includes('powai') || lower.includes('thane') || lower.includes('navi mumbai')) {
    return { lat: 19.076, lng: 72.8777 };
  }
  if (lower.includes('delhi') || lower.includes('gurgaon') || lower.includes('gurugram') || lower.includes('noida') || lower.includes('dwarka')) {
    return { lat: 28.6139, lng: 77.209 };
  }
  if (lower.includes('pune') || lower.includes('hinjewadi') || lower.includes('kothrud') || lower.includes('baner') || lower.includes('wakad')) {
    return { lat: 18.5204, lng: 73.8567 };
  }
  if (lower.includes('kolkata') || lower.includes('salt lake') || lower.includes('new town') || lower.includes('howrah')) {
    return { lat: 22.5726, lng: 88.3639 };
  }
  if (lower.includes('ahmedabad') || lower.includes('sg highway') || lower.includes('satellite') || lower.includes('navrangpura')) {
    return { lat: 23.0225, lng: 72.5714 };
  }
  if (lower.includes('jaipur') || lower.includes('malviya nagar') || lower.includes('vaishali nagar') || lower.includes('mansarovar')) {
    return { lat: 26.9124, lng: 75.7873 };
  }
  // Default to Kochi (Ernakulam)
  return { lat: 9.9312, lng: 76.2673 };
}

function splitCsvLine(line: string): string[] {
  const result: string[] = [];
  let current = '';
  let inQuotes = false;
  for (let i = 0; i < line.length; i += 1) {
    const ch = line[i]!;
    if (ch === '"') {
      if (inQuotes && line[i + 1] === '"') {
        current += '"';
        i += 1;
      } else {
        inQuotes = !inQuotes;
      }
    } else if (ch === ',' && !inQuotes) {
      result.push(current.trim());
      current = '';
    } else {
      current += ch;
    }
  }
  result.push(current.trim());
  return result;
}

function normalizeModeKey(raw: string): ModeKey {
  const cleaned = raw.trim().toLowerCase() as ModeKey;
  if (cleaned in MODE_THEMES) {
    return cleaned;
  }
  return 'real_estate';
}

function normalizeListingType(raw: string): ListingType {
  const upper = raw.trim().toUpperCase();
  if (upper === 'RENT' || upper === 'LEASE') {
    return 'RENT';
  }
  if (upper === 'GIVEAWAY' || upper === 'SALE') {
    return upper;
  }
  return 'SALE';
}

function parseCsvDrafts(csvText: string): ParsedDraftRow[] {
  const lines = csvText
    .split(/\r?\n/)
    .map((l) => l.trim())
    .filter((l) => l.length > 0);
  if (lines.length === 0) return [];

  const firstCols = splitCsvLine(lines[0]!).map((c) => c.toLowerCase());
  const hasHeader =
    firstCols.includes('title') ||
    firstCols.includes('categorykey') ||
    firstCols.includes('priceinr');

  const dataLines = hasHeader ? lines.slice(1) : lines;
  const colIndex = (name: string, fallback: number): number => {
    if (!hasHeader) return fallback;
    const idx = firstCols.indexOf(name.toLowerCase());
    return idx >= 0 ? idx : fallback;
  };

  const iMode = colIndex('modekey', 0);
  const iCat = colIndex('categorykey', 1);
  const iType = colIndex('listingtype', 2);
  const iTitle = colIndex('title', 3);
  const iPrice = colIndex('priceinr', 4);
  const iLoc = colIndex('locality', 5);
  const iDesc = colIndex('description', 6);

  return dataLines.slice(0, 50).map((line, idx) => {
    const cols = splitCsvLine(line);
    const modeKey = normalizeModeKey(cols[iMode] ?? 'real_estate');
    const rawCat = (cols[iCat] ?? '').trim();
    const categoryKey =
      /^[a-z0-9_]+\.[a-z0-9_]+$/.test(rawCat)
        ? rawCat
        : modeKey === 'motors'
          ? 'motors.cars'
          : modeKey === 'gadgets'
            ? 'gadgets.mobiles'
            : 'real_estate.residential_apartments';
    const listingType = normalizeListingType(cols[iType] ?? 'SALE');
    const rawTitle = (cols[iTitle] ?? '').trim();
    const title = rawTitle.length >= 5 ? rawTitle.slice(0, 120) : `Imported Listing #${idx + 1}`;
    const numericPrice = Number((cols[iPrice] ?? '0').replace(/[^0-9.]/g, ''));
    const priceInr =
      listingType === 'GIVEAWAY'
        ? 0
        : Number.isFinite(numericPrice) && numericPrice > 0
          ? Math.round(numericPrice)
          : 0;
    const locality = (cols[iLoc] ?? 'Kochi').trim() || 'Kochi';
    const description = (cols[iDesc] ?? title).trim().slice(0, 4000);
    const coords = resolveLocalityCoords(locality);

    let warning: string | undefined;
    if (rawTitle.length < 5) warning = 'Title was too short; auto-filled placeholder.';
    else if (listingType !== 'GIVEAWAY' && priceInr <= 0) warning = 'Missing valid INR price.';

    return {
      rowIndex: idx,
      modeKey,
      categoryKey,
      listingType,
      title,
      priceInr,
      locality,
      description,
      lat: coords.lat,
      lng: coords.lng,
      ...(warning ? { warning } : {}),
    };
  });
}

function extractPriceFromText(text: string): number {
  const crMatch = text.match(/(?:₹|rs\.?|inr|price|asking|rent)?\s*(\d+(?:\.\d+)?)\s*(?:cr|crore|crores)\b/i);
  if (crMatch?.[1]) {
    return Math.round(Number(crMatch[1]) * 10_000_000);
  }
  const lakhMatch = text.match(/(?:₹|rs\.?|inr|price|asking|rent)?\s*(\d+(?:\.\d+)?)\s*(?:lakh|lakhs|lac|lacs|l)\b/i);
  if (lakhMatch?.[1]) {
    return Math.round(Number(lakhMatch[1]) * 100_000);
  }
  const kMatch = text.match(/(?:₹|rs\.?|inr|price|asking|rent)?\s*(\d+(?:\.\d+)?)\s*k\b/i);
  if (kMatch?.[1]) {
    return Math.round(Number(kMatch[1]) * 1_000);
  }
  const rawMatch = text.match(/(?:₹|rs\.?|inr)\s*([\d,]{4,12})/i);
  if (rawMatch?.[1]) {
    const val = Number(rawMatch[1].replace(/,/g, ''));
    if (Number.isFinite(val)) return Math.round(val);
  }
  return 0;
}

function parseWhatsAppBatch(rawText: string): ParsedDraftRow[] {
  const blocks = rawText
    .split(/\n\s*\n+/)
    .map((b) => b.trim())
    .filter((b) => b.length > 0);

  return blocks.slice(0, 50).map((block, idx) => {
    const lines = block
      .split(/\r?\n/)
      .map((l) => l.trim())
      .filter((l) => l.length > 0);
    const firstLine = (lines[0] ?? `WhatsApp Forward #${idx + 1}`)
      .replace(/^[\p{Emoji}\p{Symbol}\s*•-]+/gu, '')
      .trim();
    const title = (firstLine.length >= 5 ? firstLine : `WhatsApp Listing #${idx + 1}`).slice(0, 120);
    const lower = block.toLowerCase();

    let modeKey: ModeKey = 'real_estate';
    let categoryKey = 'real_estate.residential_apartments';
    if (/(car|swift|creta|innova|honda|hyundai|maruti|suv|sedan|petrol|diesel|km driven|automatic)/i.test(lower)) {
      modeKey = 'motors';
      categoryKey = 'motors.cars';
    } else if (/(bike|scooter|royal enfield|activa|pulsar|duke|yamaha)/i.test(lower)) {
      modeKey = 'motors';
      categoryKey = 'motors.bikes';
    } else if (/(iphone|samsung|macbook|laptop|pixel|oneplus|ipad)/i.test(lower)) {
      modeKey = 'gadgets';
      categoryKey = 'gadgets.mobiles';
    } else if (/(plot|cent|acre|land|site)/i.test(lower) && !/(bhk|flat|apartment|villa)/i.test(lower)) {
      modeKey = 'real_estate';
      categoryKey = 'real_estate.plots_land';
    } else if (/(villa|independent house|bungalow)/i.test(lower)) {
      modeKey = 'real_estate';
      categoryKey = 'real_estate.residential_houses';
    } else if (/(office|shop|warehouse|commercial)/i.test(lower)) {
      modeKey = 'real_estate';
      categoryKey = 'real_estate.commercial';
    }

    const listingType: ListingType = /\b(for rent|rent|for lease|lease|per month|\/month|monthly)\b/i.test(lower)
      ? 'RENT'
      : /\b(free|giveaway)\b/i.test(lower)
        ? 'GIVEAWAY'
        : 'SALE';

    const priceInr = listingType === 'GIVEAWAY' ? 0 : extractPriceFromText(block);

    const locMatch = block.match(/\b(?:in|at|near)\s+([A-Z][a-zA-Z]+(?:\s+[A-Z][a-zA-Z]+){0,2})/);
    const locality = locMatch?.[1]?.trim() || (
      lower.includes('bengaluru') || lower.includes('bangalore')
        ? 'Bengaluru'
        : lower.includes('kochi') || lower.includes('kakkanad')
          ? 'Kochi'
          : lower.includes('trivandrum')
            ? 'Thiruvananthapuram'
            : lower.includes('chennai')
              ? 'Chennai'
              : lower.includes('hyderabad')
                ? 'Hyderabad'
                : 'Kochi'
    );
    const coords = resolveLocalityCoords(locality);

    return {
      rowIndex: idx,
      modeKey,
      categoryKey,
      listingType,
      title,
      priceInr,
      locality,
      description: block.slice(0, 4000),
      lat: coords.lat,
      lng: coords.lng,
      ...(listingType !== 'GIVEAWAY' && priceInr <= 0
        ? { warning: 'Price not detected — defaults to draft without price.' }
        : {}),
    };
  });
}

function mapStageFilter(rawStage: string | undefined, hasOffer: boolean, hasVisit: boolean): LeadStageFilter {
  const upper = (rawStage ?? '').toUpperCase();
  if (upper === 'COMPLETED' || upper === 'CLOSED' || upper === 'CANCELLED' || upper === 'SOLD') {
    return 'CLOSED';
  }
  if (upper === 'VISIT_SCHEDULED' || upper === 'VISIT' || hasVisit) {
    return 'VISIT';
  }
  if (upper === 'NEGOTIATING' || upper === 'OFFER' || upper === 'AGREED' || hasOffer) {
    return 'OFFER';
  }
  return 'NEW';
}

function normalizeLeadsPayload(raw: unknown): BrokerLeadItem[] {
  const arr = Array.isArray(raw)
    ? raw
    : raw && typeof raw === 'object' && 'items' in raw && Array.isArray((raw as { items: unknown[] }).items)
      ? (raw as { items: unknown[] }).items
      : raw && typeof raw === 'object' && 'leads' in raw && Array.isArray((raw as { leads: unknown[] }).leads)
        ? (raw as { leads: unknown[] }).leads
        : [];

  return arr
    .filter((item): item is Record<string, unknown> => Boolean(item && typeof item === 'object'))
    .map((item, idx) => {
      const id = String(item['conversationId'] ?? item['id'] ?? `lead-${idx}`);
      const listing = (item['listing'] as Record<string, unknown> | undefined) ?? {};
      const buyer = (item['buyer'] as Record<string, unknown> | undefined) ??
        (item['counterparty'] as Record<string, unknown> | undefined) ?? {};
      const latestOffer = (item['latestOffer'] as Record<string, unknown> | undefined) ??
        (item['pendingOffer'] as Record<string, unknown> | undefined);
      const nextVisit = (item['upcomingVisit'] as Record<string, unknown> | undefined) ??
        (item['nextVisit'] as Record<string, unknown> | undefined);

      const pendingOfferInr =
        typeof item['pendingOfferInr'] === 'number'
          ? item['pendingOfferInr']
          : typeof latestOffer?.['amountInr'] === 'number'
            ? latestOffer['amountInr']
            : null;

      const upcomingVisitAt =
        typeof item['upcomingVisitAt'] === 'string'
          ? item['upcomingVisitAt']
          : typeof nextVisit?.['scheduledStartAt'] === 'string'
            ? nextVisit['scheduledStartAt']
            : typeof nextVisit?.['slotStart'] === 'string'
              ? nextVisit['slotStart']
              : null;

      const rawStage = String(item['stage'] ?? item['dealStage'] ?? 'ENQUIRY');
      const stage = mapStageFilter(rawStage, pendingOfferInr !== null, upcomingVisitAt !== null);

      const badgesRaw = Array.isArray(buyer['verifiedBadges'])
        ? buyer['verifiedBadges'].filter((b): b is string => typeof b === 'string')
        : Array.isArray(item['buyerBadges'])
          ? item['buyerBadges'].filter((b): b is string => typeof b === 'string')
          : [];
      const buyerVerified =
        Boolean(buyer['phoneVerified'] ?? buyer['isVerified'] ?? item['buyerVerified']) ||
        badgesRaw.length > 0;

      const lastMsgObj = item['lastMessage'] as Record<string, unknown> | undefined;
      const latestMessage =
        typeof item['latestMessage'] === 'string'
          ? item['latestMessage']
          : typeof item['lastMessagePreview'] === 'string'
            ? item['lastMessagePreview']
            : typeof lastMsgObj?.['body'] === 'string'
              ? lastMsgObj['body']
              : 'New buyer inquiry on listing';

      const listingPriceInr =
        typeof item['listingPriceInr'] === 'number'
          ? item['listingPriceInr']
          : typeof listing['priceInr'] === 'number'
            ? listing['priceInr']
            : null;

      return {
        id,
        conversationId: id,
        listingId: String(item['listingId'] ?? listing['id'] ?? ''),
        listingTitle: String(item['listingTitle'] ?? listing['title'] ?? 'Untitled Listing'),
        listingPriceInr,
        buyerName: String(item['buyerName'] ?? buyer['displayName'] ?? 'Verified Buyer'),
        buyerVerified,
        buyerBadges: badgesRaw.length > 0 ? badgesRaw : buyerVerified ? ['PHONE_VERIFIED'] : [],
        stage,
        rawStage,
        unreadCount: typeof item['unreadCount'] === 'number' ? item['unreadCount'] : 0,
        latestMessage,
        pendingOfferInr,
        upcomingVisitAt,
        updatedAt: String(item['updatedAt'] ?? item['lastMessageAt'] ?? new Date().toISOString()),
      };
    });
}

function readLocalBrokerNotes(): Record<string, string> {
  if (typeof window === 'undefined') return {};
  try {
    const raw = window.localStorage.getItem(BROKER_NOTES_STORAGE_KEY);
    if (!raw) return {};
    const parsed = JSON.parse(raw) as unknown;
    if (parsed && typeof parsed === 'object' && !Array.isArray(parsed)) {
      return parsed as Record<string, string>;
    }
    return {};
  } catch {
    return {};
  }
}

function writeLocalBrokerNotes(notes: Record<string, string>): void {
  if (typeof window === 'undefined') return;
  try {
    window.localStorage.setItem(BROKER_NOTES_STORAGE_KEY, JSON.stringify(notes));
  } catch {
    // Ignore quota errors
  }
}

function safePct(numerator: number, denominator: number): string {
  if (denominator <= 0) return '0%';
  return `${Math.min(100, Math.round((numerator / denominator) * 1000) / 10)}%`;
}

// ============================================================================
// Scoped Dark-Mode-Aware Workspace Styles
// ============================================================================

const BROKER_WORKSPACE_CSS = `
.sx-broker-root {
  --bk-bg: #f8fafc;
  --bk-surface: #ffffff;
  --bk-surface-2: #f1f5f9;
  --bk-border: #cbd5e1;
  --bk-border-soft: #e2e8f0;
  --bk-text: #0f172a;
  --bk-muted: #475569;
  --bk-accent: #7459d9;
  --bk-accent-strong: #5b3fc0;
  --bk-accent-soft: #ede7ff;
  --bk-emerald: #047857;
  --bk-emerald-soft: #ecfdf5;
  --bk-amber: #b45309;
  --bk-amber-soft: #fffbeb;
  --bk-danger: #b91c1c;
  --bk-danger-soft: #fef2f2;
  color: var(--bk-text);
}

@media (prefers-color-scheme: dark) {
  .sx-broker-root {
    --bk-bg: #0b1120;
    --bk-surface: #111827;
    --bk-surface-2: #1e293b;
    --bk-border: #334155;
    --bk-border-soft: #1f2937;
    --bk-text: #f8fafc;
    --bk-muted: #94a3b8;
    --bk-accent: #8b74f0;
    --bk-accent-strong: #a78bfa;
    --bk-accent-soft: rgba(116, 89, 217, 0.22);
    --bk-emerald: #34d399;
    --bk-emerald-soft: rgba(16, 185, 129, 0.16);
    --bk-amber: #fbbf24;
    --bk-amber-soft: rgba(245, 158, 11, 0.16);
    --bk-danger: #f87171;
    --bk-danger-soft: rgba(239, 68, 68, 0.16);
  }
}

.sx-broker-shell {
  display: grid;
  grid-template-columns: 264px minmax(0, 1fr);
  gap: 20px;
  align-items: start;
}

@media (max-width: 960px) {
  .sx-broker-shell {
    grid-template-columns: 1fr;
  }
}

.sx-broker-sidebar {
  background: var(--bk-surface);
  border: 1px solid var(--bk-border);
  border-radius: 14px;
  padding: 16px;
  position: sticky;
  top: 16px;
}

.sx-broker-nav-btn {
  width: 100%;
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 8px;
  padding: 10px 12px;
  border-radius: 10px;
  border: 1px solid transparent;
  background: transparent;
  color: var(--bk-text);
  font-size: 13.5px;
  font-weight: 600;
  cursor: pointer;
  text-align: left;
  transition: background-color 0.15s ease, border-color 0.15s ease;
}

.sx-broker-nav-btn:hover {
  background: var(--bk-surface-2);
}

.sx-broker-nav-btn[data-active="true"] {
  background: var(--bk-accent-soft);
  border-color: var(--bk-accent);
  color: var(--bk-accent-strong);
}

.sx-broker-card {
  background: var(--bk-surface);
  border: 1px solid var(--bk-border);
  border-radius: 14px;
  padding: 18px;
}

.sx-broker-kpi-grid {
  display: grid;
  grid-template-columns: repeat(auto-fit, minmax(195px, 1fr));
  gap: 12px;
}

.sx-broker-table-wrap {
  width: 100%;
  overflow-x: auto;
  border: 1px solid var(--bk-border-soft);
  border-radius: 10px;
}

.sx-broker-table {
  width: 100%;
  border-collapse: collapse;
  font-size: 13px;
}

.sx-broker-table th,
.sx-broker-table td {
  padding: 10px 12px;
  text-align: left;
  border-bottom: 1px solid var(--bk-border-soft);
  vertical-align: middle;
}

.sx-broker-table th {
  background: var(--bk-surface-2);
  font-weight: 700;
  font-size: 12px;
  text-transform: uppercase;
  letter-spacing: 0.03em;
  color: var(--bk-muted);
  white-space: nowrap;
}

.sx-broker-input,
.sx-broker-select,
.sx-broker-textarea {
  background: var(--bk-surface);
  color: var(--bk-text);
  border: 1px solid var(--bk-border);
  border-radius: 8px;
  padding: 8px 10px;
  font-size: 13.5px;
  font-family: inherit;
  box-sizing: border-box;
}

.sx-broker-btn {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  gap: 6px;
  padding: 8px 14px;
  border-radius: 8px;
  border: 1px solid var(--bk-border);
  background: var(--bk-surface-2);
  color: var(--bk-text);
  font-size: 13px;
  font-weight: 600;
  cursor: pointer;
  text-decoration: none;
}

.sx-broker-btn-primary {
  background: var(--bk-accent);
  border-color: var(--bk-accent);
  color: #ffffff;
}

.sx-broker-btn-danger {
  background: var(--bk-danger-soft);
  border-color: var(--bk-danger);
  color: var(--bk-danger);
}

.sx-broker-btn:disabled {
  opacity: 0.55;
  cursor: not-allowed;
}
`;

// ============================================================================
// Main Broker Pro Workspace Page
// ============================================================================

export default function BrokerProWorkspacePage() {
  const t = useT();
  useMobileBarTitle('Broker Pro');
  const [session, setSession] = useState<WebAuthSession | null>(null);
  const [hydrated, setHydrated] = useState(false);

  const [activeTab, setActiveTab] = useState<BrokerTab>('dashboard');
  const [notice, setNotice] = useState<{ type: 'success' | 'error'; text: string } | null>(null);

  // Tab 1: Command Dashboard state
  const [profile, setProfile] = useState<ExtendedUserMe | null>(null);
  const [stats, setStats] = useState<SellerStatsSummaryDto | null>(null);
  const [analyticsWindow, setAnalyticsWindow] = useState<SellerAnalyticsWindow>('30d');
  const [analytics, setAnalytics] = useState<SellerFunnelAnalyticsDto | null>(null);
  const [loadingDashboard, setLoadingDashboard] = useState(false);

  // Tab 2: Bulk Inventory & Importer state
  const [listings, setListings] = useState<BrokerListingItem[]>([]);
  const [loadingListings, setLoadingListings] = useState(false);
  const [inventorySearch, setInventorySearch] = useState('');
  const [inventoryStatusFilter, setInventoryStatusFilter] = useState<'ALL' | ListingStatus>('ALL');
  const [sortKey, setSortKey] = useState<InventorySortKey>('updatedAt');
  const [sortAsc, setSortAsc] = useState(false);
  const [selectedIds, setSelectedIds] = useState<string[]>([]);
  const [priceDeltaPct, setPriceDeltaPct] = useState('-5');
  const [bulkBusy, setBulkBusy] = useState(false);

  const [importerOpen, setImporterOpen] = useState(false);
  const [importerMode, setImporterMode] = useState<ImporterMode>('csv');
  const [csvText, setCsvText] = useState('');
  const [whatsappText, setWhatsappText] = useState('');
  const [importingDrafts, setImportingDrafts] = useState(false);
  const [importResult, setImportResult] = useState<BatchCreateListingDraftsResponse | null>(null);

  // Tab 3: Unified Lead & Deal CRM state
  const [leads, setLeads] = useState<BrokerLeadItem[]>([]);
  const [loadingLeads, setLoadingLeads] = useState(false);
  const [leadsFallbackUsed, setLeadsFallbackUsed] = useState(false);
  const [leadStageFilter, setLeadStageFilter] = useState<LeadStageFilter>('ALL');
  const [leadNotes, setLeadNotes] = useState<Record<string, string>>({});

  // Tab 4: Market Intelligence & Pricing Desk state
  const [intelCategoryKey, setIntelCategoryKey] = useState<string>('real_estate.residential_apartments');
  const [intelListingType, setIntelListingType] = useState<ListingType>('SALE');
  const [intelCityKey, setIntelCityKey] = useState<string>('kochi');
  const [intelAskingPrice, setIntelAskingPrice] = useState<string>('');
  const [intelAreaSqft, setIntelAreaSqft] = useState<string>('1450');
  const [intelOdometerKm, setIntelOdometerKm] = useState<string>('32000');
  const [heatmapMetric, setHeatmapMetric] = useState<HeatmapMetric>('MEDIAN_PRICE');

  const [estimateResult, setEstimateResult] = useState<PriceEstimateResponse | null>(null);
  const [trendResult, setTrendResult] = useState<PriceTrendResponse | null>(null);
  const [heatmapResult, setHeatmapResult] = useState<HeatmapResponse | null>(null);
  const [loadingIntel, setLoadingIntel] = useState(false);

  // Tab 5: Plans & Referrals state
  const [referrals, setReferrals] = useState<MeReferralsDashboardDto | null>(null);
  const [copiedReferral, setCopiedReferral] = useState(false);

  // Tab 6: AI / MCP & API Hub state
  const [mcpStatus, setMcpStatus] = useState<McpStatusDto | null>(null);
  const [publicKeys, setPublicKeys] = useState<PublicApiKeyDto[]>([]);
  const [loadingAiHub, setLoadingAiHub] = useState(false);

  // Hydrate session & local notes
  useEffect(() => {
    setSession(readWebSession());
    setLeadNotes(readLocalBrokerNotes());
    setHydrated(true);
    return subscribeWebSession(() => {
      setSession(readWebSession());
    });
  }, []);

  const selectedCity = useMemo(
    () => CITY_PRESETS.find((c) => c.key === intelCityKey) ?? CITY_PRESETS[0]!,
    [intelCityKey],
  );

  const selectedIntelCategory = useMemo(
    () => INTEL_CATEGORIES.find((c) => c.categoryKey === intelCategoryKey) ?? INTEL_CATEGORIES[0]!,
    [intelCategoryKey],
  );

  // Derived Dealer / Pro status
  const isDealer = useMemo(() => {
    if (!profile) return false;
    if (profile.isProSeller || profile.quotaTier === 'PRO') return true;
    return profile.verifications.some(
      (v) =>
        (v.type === 'DEALER_GST' || (v.type as string) === 'RERA') &&
        v.status === 'VERIFIED',
    );
  }, [profile]);

  // Data loaders
  const loadDashboard = useCallback(async (win: SellerAnalyticsWindow) => {
    setLoadingDashboard(true);
    try {
      const [meRes, statsRes, analyticsRes, referralsRes] = await Promise.all([
        apiFetch<ExtendedUserMe>('/v1/me').catch(() => null),
        apiFetch<SellerStatsSummaryDto>('/v1/me/stats', {
          query: { windowDays: win === '7d' ? 7 : win === '90d' ? 90 : 30 },
        }).catch(() => null),
        apiFetch<SellerFunnelAnalyticsDto>('/v1/me/analytics', {
          query: { window: win },
        }).catch(() => null),
        apiFetch<MeReferralsDashboardDto>('/v1/me/referrals').catch(() => null),
      ]);
      if (meRes) setProfile(meRes);
      if (statsRes) setStats(statsRes);
      if (analyticsRes) setAnalytics(analyticsRes);
      if (referralsRes) setReferrals(referralsRes);
    } finally {
      setLoadingDashboard(false);
    }
  }, []);

  const loadInventory = useCallback(async () => {
    setLoadingListings(true);
    try {
      const data = await apiFetch<BrokerListingItem[]>('/v1/me/listings', {
        query: { limit: 50 },
      });
      setListings(Array.isArray(data) ? data : []);
    } catch (err) {
      setNotice({
        type: 'error',
        text: err instanceof ConsumerApiError ? err.message : 'Failed to load inventory.',
      });
    } finally {
      setLoadingListings(false);
    }
  }, []);

  const loadLeads = useCallback(async () => {
    setLoadingLeads(true);
    setLeadsFallbackUsed(false);
    try {
      const data = await apiFetch<unknown>('/v1/me/leads');
      setLeads(normalizeLeadsPayload(data));
    } catch {
      try {
        const convs = await apiFetch<unknown>('/v1/conversations', {
          query: { role: 'SELLER', limit: 50 },
        });
        setLeads(normalizeLeadsPayload(convs));
        setLeadsFallbackUsed(true);
      } catch {
        setLeads([]);
      }
    } finally {
      setLoadingLeads(false);
    }
  }, []);

  const loadAiHub = useCallback(async () => {
    setLoadingAiHub(true);
    try {
      const [mcpRes, keysRes] = await Promise.all([
        apiFetch<McpStatusDto>('/v1/me/mcp-status').catch(() => null),
        apiFetch<PublicApiKeysListResponse>('/v1/me/public-api-keys').catch(() => null),
      ]);
      if (mcpRes) setMcpStatus(mcpRes);
      if (keysRes?.items && Array.isArray(keysRes.items)) {
        setPublicKeys(keysRes.items);
      }
    } finally {
      setLoadingAiHub(false);
    }
  }, []);

  const runMarketIntel = useCallback(
    async (e?: FormEvent) => {
      if (e) e.preventDefault();
      setLoadingIntel(true);
      setNotice(null);
      try {
        const askNum = Number(intelAskingPrice.replace(/[^0-9]/g, ''));
        const areaNum = Number(intelAreaSqft);
        const odoNum = Number(intelOdometerKm);

        const [estRes, trendRes, heatRes] = await Promise.all([
          apiFetch<PriceEstimateResponse>('/v1/intel/price-estimate', {
            auth: false,
            query: {
              modeKey: selectedIntelCategory.modeKey,
              categoryKey: selectedIntelCategory.categoryKey,
              listingType: intelListingType,
              district: selectedCity.district,
              lat: selectedCity.lat,
              lng: selectedCity.lng,
              radiusKm: 25,
              windowDays: 90,
              ...(Number.isFinite(askNum) && askNum > 0 ? { askingPriceInr: askNum } : {}),
              ...(selectedIntelCategory.modeKey === 'real_estate' && Number.isFinite(areaNum) && areaNum > 0
                ? { areaSqft: areaNum }
                : {}),
              ...(selectedIntelCategory.modeKey === 'motors' && Number.isFinite(odoNum) && odoNum > 0
                ? { odometerKm: odoNum }
                : {}),
            },
          }).catch(() => null),
          apiFetch<PriceTrendResponse>('/v1/intel/price-trend', {
            auth: false,
            query: {
              categoryKey: selectedIntelCategory.categoryKey,
              listingType: intelListingType,
              district: selectedCity.district,
              months: 12,
              granularity: 'MONTH',
            },
          }).catch(() => null),
          apiFetch<HeatmapResponse>('/v1/map/heatmap', {
            auth: false,
            query: {
              bbox: selectedCity.bbox,
              modeKey: selectedIntelCategory.modeKey,
              categoryKey: selectedIntelCategory.categoryKey,
              listingType: intelListingType,
              metric: heatmapMetric,
              resolution: 7,
            },
          }).catch(() => null),
        ]);

        setEstimateResult(estRes);
        setTrendResult(trendRes);
        setHeatmapResult(heatRes);
        if (!estRes && !trendRes && !heatRes) {
          setNotice({
            type: 'error',
            text: 'No market intelligence data returned for this filter yet.',
          });
        }
      } finally {
        setLoadingIntel(false);
      }
    },
    [
      heatmapMetric,
      intelAreaSqft,
      intelAskingPrice,
      intelListingType,
      intelOdometerKm,
      selectedCity,
      selectedIntelCategory,
    ],
  );

  // Initial load on sign-in
  useEffect(() => {
    if (!session) return;
    void loadDashboard(analyticsWindow);
    void loadInventory();
    void loadLeads();
    void loadAiHub();
  }, [session, analyticsWindow, loadDashboard, loadInventory, loadLeads, loadAiHub]);

  // Auto-run market intel first time user opens the Intel tab
  useEffect(() => {
    if (session && activeTab === 'intel' && !estimateResult && !loadingIntel) {
      void runMarketIntel();
    }
  }, [session, activeTab, estimateResult, loadingIntel, runMarketIntel]);

  // Filtered & sorted inventory
  const filteredListings = useMemo(() => {
    const q = inventorySearch.trim().toLowerCase();
    const list = listings.filter((item) => {
      if (inventoryStatusFilter !== 'ALL' && item.status !== inventoryStatusFilter) {
        return false;
      }
      if (!q) return true;
      return (
        item.title.toLowerCase().includes(q) ||
        item.categoryKey.toLowerCase().includes(q) ||
        item.publicCode.toLowerCase().includes(q) ||
        (item.localityName ?? '').toLowerCase().includes(q)
      );
    });

    const sorted = [...list].sort((a, b) => {
      let cmp = 0;
      switch (sortKey) {
        case 'title':
          cmp = a.title.localeCompare(b.title);
          break;
        case 'status':
          cmp = a.status.localeCompare(b.status);
          break;
        case 'priceInr':
          cmp = (a.price?.amountInr ?? 0) - (b.price?.amountInr ?? 0);
          break;
        case 'views':
          cmp = (a.sellerStats?.views ?? 0) - (b.sellerStats?.views ?? 0);
          break;
        case 'updatedAt':
        default:
          cmp = String(a.updatedAt ?? a.publishedAt ?? '').localeCompare(
            String(b.updatedAt ?? b.publishedAt ?? ''),
          );
          break;
      }
      return sortAsc ? cmp : -cmp;
    });
    return sorted;
  }, [inventorySearch, inventoryStatusFilter, listings, sortAsc, sortKey]);

  const toggleSort = (key: InventorySortKey) => {
    if (sortKey === key) {
      setSortAsc((prev) => !prev);
    } else {
      setSortKey(key);
      setSortAsc(false);
    }
  };

  const toggleSelectAll = () => {
    const visibleIds = filteredListings.map((l) => l.id);
    const allSelected = visibleIds.length > 0 && visibleIds.every((id) => selectedIds.includes(id));
    if (allSelected) {
      setSelectedIds((prev) => prev.filter((id) => !visibleIds.includes(id)));
    } else {
      setSelectedIds((prev) => Array.from(new Set([...prev, ...visibleIds])));
    }
  };

  const toggleRowSelect = (id: string) => {
    setSelectedIds((prev) =>
      prev.includes(id) ? prev.filter((x) => x !== id) : [...prev, id],
    );
  };

  // Bulk Action Handler
  const handleBulkAction = async (action: BulkActionType) => {
    if (selectedIds.length === 0) return;
    if (action === 'DELETE' && typeof window !== 'undefined') {
      const ok = window.confirm(
        `Delete ${selectedIds.length} selected listing(s)? This cannot be undone.`,
      );
      if (!ok) return;
    }

    const parsedDelta = Number(priceDeltaPct);
    if (
      action === 'PRICE_ADJUST_PCT' &&
      (!Number.isFinite(parsedDelta) || parsedDelta === 0 || parsedDelta < -50 || parsedDelta > 100)
    ) {
      setNotice({ type: 'error', text: 'Enter a non-zero price adjustment percentage between -50 and 100 (e.g. -5 or 10).' });
      return;
    }

    setBulkBusy(true);
    setNotice(null);
    try {
      const payload: Record<string, unknown> = {
        listingIds: selectedIds,
        action,
      };
      if (action === 'PRICE_ADJUST_PCT') {
        payload['percentDelta'] = parsedDelta;
      }
      const res = await apiFetch<{
        updatedCount?: number;
        succeededCount?: number;
        failedCount?: number;
      }>('/v1/listings/bulk-action', {
        method: 'POST',
        body: payload,
      });
      const updated = res?.updatedCount ?? res?.succeededCount ?? selectedIds.length;
      const failed = res?.failedCount ?? 0;
      setNotice({
        type: 'success',
        text: `Bulk ${action.replace('_', ' ')} completed: ${updated} updated${failed > 0 ? `, ${failed} failed` : ''}.`,
      });
      setSelectedIds([]);
      await Promise.all([loadInventory(), loadDashboard(analyticsWindow)]);
    } catch (err) {
      setNotice({
        type: 'error',
        text:
          err instanceof ConsumerApiError
            ? err.message
            : `Bulk action ${action} failed.`,
      });
    } finally {
      setBulkBusy(false);
    }
  };

  // Importer preview rows
  const parsedImportRows = useMemo(
    () => (importerMode === 'csv' ? parseCsvDrafts(csvText) : parseWhatsAppBatch(whatsappText)),
    [csvText, importerMode, whatsappText],
  );

  const handleCsvFileUpload = async (e: ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const text = await file.text();
    setCsvText(text);
    setImportResult(null);
  };

  const handleBatchCreateDrafts = async () => {
    if (parsedImportRows.length === 0) return;
    setImportingDrafts(true);
    setNotice(null);
    setImportResult(null);
    try {
      const items = parsedImportRows.slice(0, 50).map((row) => ({
        clientRefId: `bk-${importerMode}-${row.rowIndex + 1}`,
        categoryKey: row.categoryKey,
        listingType: row.listingType,
        title: row.title,
        description: row.description,
        ...(row.priceInr > 0 || row.listingType === 'GIVEAWAY' ? { priceInr: row.priceInr } : {}),
        negotiable: true,
        openToExchange: false,
        attributes: {
          importedLocality: row.locality,
          importChannel: importerMode === 'whatsapp' ? 'WHATSAPP_FORWARD' : 'CSV_UPLOAD',
        },
        location: { lat: row.lat, lng: row.lng },
        locationPrecision: 'APPROXIMATE' as const,
      }));

      const res = await apiFetch<BatchCreateListingDraftsResponse>('/v1/listings/batch-draft', {
        method: 'POST',
        body: {
          source: 'CSV_IMPORT',
          items,
        },
      });
      setImportResult(res);
      setNotice({
        type: 'success',
        text: `Batch import finished: ${res.createdCount} draft(s) created${res.failedCount > 0 ? `, ${res.failedCount} failed` : ''}.`,
      });
      await Promise.all([loadInventory(), loadDashboard(analyticsWindow)]);
    } catch (err) {
      setNotice({
        type: 'error',
        text:
          err instanceof ConsumerApiError
            ? err.message
            : 'Batch draft upload failed.',
      });
    } finally {
      setImportingDrafts(false);
    }
  };

  // CRM notes updater
  const handleLeadNoteChange = (leadId: string, value: string) => {
    setLeadNotes((prev) => {
      const next = { ...prev, [leadId]: value };
      writeLocalBrokerNotes(next);
      return next;
    });
  };

  const filteredLeads = useMemo(() => {
    if (leadStageFilter === 'ALL') return leads;
    return leads.filter((l) => l.stage === leadStageFilter);
  }, [leadStageFilter, leads]);

  const leadSummary = useMemo(() => {
    return {
      total: leads.length,
      unread: leads.reduce((sum, l) => sum + (l.unreadCount > 0 ? 1 : 0), 0),
      pendingOffers: leads.filter((l) => l.pendingOfferInr !== null).length,
      upcomingVisits: leads.filter((l) => l.upcomingVisitAt !== null).length,
    };
  }, [leads]);

  const handleCopyBrokerReferral = async () => {
    const code = referrals?.referralCode ?? 'SELLOXPRO';
    const url = referrals?.shareUrl ?? `https://onwaymarket.in/login?ref=${code}`;
    const msg = `Join Sell-Ox as a Verified Broker — 60 days Pro free, 0% commission, exclusive 1-to-1 leads! Use my invite code ${code}: ${url}`;
    if (typeof navigator !== 'undefined' && navigator.clipboard?.writeText) {
      try {
        await navigator.clipboard.writeText(msg);
        setCopiedReferral(true);
        window.setTimeout(() => setCopiedReferral(false), 2600);
        return;
      } catch {
        // Fallback notice below
      }
    }
    setNotice({ type: 'success', text: msg });
  };

  // ============================================================================
  // Render: Hydrating / Unauthenticated Broker Pro Landing View
  // ============================================================================

  if (!hydrated) {
    return (
      <div className="sx-broker-root sx-info-broker">
        <style>{BROKER_WORKSPACE_CSS}</style>
        <div className="sx-broker-card" style={{ textAlign: 'center', padding: '48px 24px' }}>
          {t('statusLoading')}
        </div>
      </div>
    );
  }

  if (!session) {
    return (
      <div className="sx-broker-root sx-info-broker">
        <style>{BROKER_WORKSPACE_CSS}</style>

        <section
          className="sx-broker-card sx-info-broker-hero"
          style={{
            background: 'linear-gradient(135deg, #1e1b4b 0%, #312e81 55%, #4c1d95 100%)',
            color: '#ffffff',
            border: '1px solid #4338ca',
            padding: '36px 32px',
            marginBottom: '20px',
          }}
        >
          <div
            style={{
              display: 'inline-block',
              padding: '4px 12px',
              borderRadius: '999px',
              backgroundColor: 'rgba(52, 211, 153, 0.2)',
              border: '1px solid rgba(52, 211, 153, 0.5)',
              color: '#a7f3d0',
              fontSize: '12px',
              fontWeight: 700,
              letterSpacing: '0.04em',
              textTransform: 'uppercase',
              marginBottom: '14px',
            }}
          >
            Founding Verified Broker Offer · 60 Days Free Pro
          </div>

          <h1
            style={{
              margin: '0 0 12px',
              fontSize: '32px',
              lineHeight: 1.15,
              letterSpacing: '-0.02em',
              maxWidth: '760px',
            }}
          >
            Sell-Ox Broker Pro Workspace — 0% Commission, Exclusive 1-to-1 Buyer Leads
          </h1>

          <p
            style={{
              margin: '0 0 24px',
              fontSize: '15.5px',
              color: '#e0e7ff',
              maxWidth: '720px',
              lineHeight: 1.6,
            }}
          >
            Built for high-velocity real estate brokers, used car dealers, and regional agencies.
            Upload up to 50 listings in seconds from CSV or WhatsApp forwards, track every offer and
            site visit in one CRM, price with k-anonymous market intelligence, and connect AI agents
            with a 10,000/day MCP quota.
          </p>

          <div style={{ display: 'flex', flexWrap: 'wrap', gap: '12px', alignItems: 'center' }}>
            <Link
              href="/login?from=/broker"
              className="sx-info-pill"
              style={{
                display: 'inline-flex',
                alignItems: 'center',
                gap: '8px',
                padding: '12px 22px',
                borderRadius: '10px',
                backgroundColor: '#10b981',
                color: '#052e16',
                fontWeight: 800,
                fontSize: '15px',
                textDecoration: 'none',
              }}
            >
              {t('actionSignIn')} →
            </Link>
            <Link
              href="/explore"
              className="sx-info-pill-outlined"
              style={{
                display: 'inline-flex',
                alignItems: 'center',
                padding: '12px 18px',
                borderRadius: '10px',
                backgroundColor: 'rgba(255,255,255,0.12)',
                border: '1px solid rgba(255,255,255,0.28)',
                color: '#ffffff',
                fontWeight: 600,
                fontSize: '14px',
                textDecoration: 'none',
              }}
            >
              {t('alertsExploreMap')}
            </Link>
          </div>
        </section>

        <div className="sx-broker-kpi-grid" style={{ marginBottom: '20px' }}>
          {[
            {
              title: '60-Day Free Pro on GST/RERA',
              body: 'Verify your GSTIN or RERA registration once and unlock 200 active listings, 10 monthly boosts, and Verified Broker trust badges free for 60 days.',
            },
            {
              title: '0% Commission · Exclusive Leads',
              body: 'Every buyer inquiry, offer, and visit request goes directly 1-to-1 to you. Sell-Ox never resells your leads to competing brokers.',
            },
            {
              title: 'CSV & WhatsApp-Forward Importer',
              body: 'Paste 50 WhatsApp property or car forwards at once or drop a CSV file. Auto-extract prices in Lakhs/Crores, categories, and localities into drafts.',
            },
            {
              title: '10,000/day AI & MCP Automation',
              body: 'Connect Claude, Cursor, or your agency CRM via Model Context Protocol (MCP) and Public REST APIs with strict human-in-the-loop approvals.',
            },
          ].map((feat) => (
            <article key={feat.title} className="sx-broker-card">
              <h2 style={{ margin: '0 0 8px', fontSize: '16px' }}>{feat.title}</h2>
              <p style={{ margin: 0, fontSize: '13.5px', color: 'var(--bk-muted)', lineHeight: 1.55 }}>
                {feat.body}
              </p>
            </article>
          ))}
        </div>

        <section className="sx-broker-card">
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: '12px' }}>
            <div>
              <h2 style={{ margin: '0 0 4px', fontSize: '18px' }}>Transparent Broker Plans</h2>
              <p style={{ margin: 0, fontSize: '13.5px', color: 'var(--bk-muted)' }}>
                Start free or unlock Broker Pro (₹1,499/mo) free for 60 days upon GST/RERA verification.
              </p>
            </div>
            <Link href="/login?from=/broker" className="sx-broker-btn sx-broker-btn-primary">
              {t('actionSignIn')}
            </Link>
          </div>
        </section>
      </div>
    );
  }

  // ============================================================================
  // Render: Authenticated Broker Pro Workspace
  // ============================================================================

  const activeQuotaUsed =
    analytics?.activeListingsUsed ??
    stats?.activeCount ??
    profile?.quotas.activeListingsUsed ??
    0;
  const activeQuotaLimit =
    isDealer
      ? Math.max(200, profile?.quotas.activeListingsLimit ?? 200)
      : (profile?.quotas.activeListingsLimit ?? 200);
  const activeBoostsCount = listings.filter((l) => Boolean(l.isPromoted || l.boostPlan)).length;

  const funnelStages = [
    {
      label: t('meFunnelStageViews'),
      value: analytics?.views ?? stats?.totalViews ?? 0,
      convLabel: 'Top of funnel',
      color: '#7459d9',
    },
    {
      label: t('meFunnelStageSaves'),
      value: analytics?.saves ?? stats?.totalSaves ?? 0,
      convLabel:
        analytics?.conversionRates?.viewToSavePct !== undefined
          ? `${analytics.conversionRates.viewToSavePct.toFixed(1)}% of views`
          : `${safePct(analytics?.saves ?? stats?.totalSaves ?? 0, analytics?.views ?? stats?.totalViews ?? 0)} of views`,
      color: '#0284c7',
    },
    {
      label: t('meFunnelStageChats'),
      value: analytics?.chats ?? stats?.totalChats ?? 0,
      convLabel:
        analytics?.conversionRates?.viewToChatPct !== undefined
          ? `${analytics.conversionRates.viewToChatPct.toFixed(1)}% of views`
          : `${safePct(analytics?.chats ?? stats?.totalChats ?? 0, analytics?.views ?? stats?.totalViews ?? 0)} of views`,
      color: '#0d9488',
    },
    {
      label: t('meFunnelStageOffers'),
      value: analytics?.offers ?? 0,
      convLabel:
        analytics?.conversionRates?.chatToOfferPct !== undefined
          ? `${analytics.conversionRates.chatToOfferPct.toFixed(1)}% of chats`
          : `${safePct(analytics?.offers ?? 0, analytics?.chats ?? stats?.totalChats ?? 0)} of chats`,
      color: '#d97706',
    },
    {
      label: t('meFunnelStageDeals'),
      value: analytics?.deals ?? stats?.soldCount ?? 0,
      convLabel:
        analytics?.conversionRates?.offerToDealPct !== undefined
          ? `${analytics.conversionRates.offerToDealPct.toFixed(1)}% of offers`
          : `${safePct(analytics?.deals ?? stats?.soldCount ?? 0, analytics?.offers ?? 0)} of offers`,
      color: '#059669',
    },
  ];

  const statusLabel = (status: string): string => {
    switch (status) {
      case 'ALL':
        return t('agentActionsAll');
      case 'ACTIVE':
        return t('meStatusActive');
      case 'DRAFT':
        return t('meStatusDraft');
      case 'PENDING_REVIEW':
        return t('meStatusPendingReview');
      case 'PAUSED':
        return t('meStatusPaused');
      case 'RESERVED':
        return t('meStatusReserved');
      case 'SOLD':
        return t('meStatusSold');
      case 'EXPIRED':
        return t('meStatusExpired');
      case 'REMOVED':
        return t('meStatusRemoved');
      case 'REJECTED':
        return t('meStatusRejected');
      default:
        return t('meStatusUnknown');
    }
  };
  const maxFunnelValue = Math.max(1, ...funnelStages.map((s) => s.value));

  const sidebarTabs: readonly {
    readonly id: BrokerTab;
    readonly icon: string;
    readonly label: string;
    readonly badge?: string;
  }[] = [
    { id: 'dashboard', icon: '📊', label: 'Command Dashboard' },
    {
      id: 'inventory',
      icon: '📦',
      label: 'Bulk Inventory & Importer',
      badge: listings.length > 0 ? String(listings.length) : undefined,
    },
    {
      id: 'crm',
      icon: '🤝',
      label: 'Unified Lead & Deal CRM',
      badge: leads.length > 0 ? String(leads.length) : undefined,
    },
    { id: 'intel', icon: '📈', label: 'Market Intelligence Desk' },
    { id: 'plans', icon: '👑', label: 'Broker Plans & Privileges' },
    {
      id: 'ai',
      icon: '🤖',
      label: 'AI / MCP & API Hub',
      badge: mcpStatus?.serverStatus === 'ONLINE' ? 'LIVE' : undefined,
    },
  ];

  return (
    <div className="sx-broker-root sx-info-broker">
      <style>{BROKER_WORKSPACE_CSS}</style>

      <div className="sx-broker-shell">
        {/* ================================================================ */}
        {/* Dedicated Left Sidebar                                           */}
        {/* ================================================================ */}
        <aside className="sx-broker-sidebar" aria-label="Broker Pro Workspace Navigation">
          <div
            className="sx-info-broker-id"
            style={{ marginBottom: '16px', paddingBottom: '14px', borderBottom: '1px solid var(--bk-border-soft)' }}
          >
            <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: '8px' }}>
              <strong style={{ fontSize: '16px', letterSpacing: '-0.01em' }}>Broker Pro</strong>
              <span
                style={{
                  fontSize: '11px',
                  fontWeight: 700,
                  padding: '2px 8px',
                  borderRadius: '999px',
                  background: isDealer ? 'var(--bk-emerald-soft)' : 'var(--bk-amber-soft)',
                  color: isDealer ? 'var(--bk-emerald)' : 'var(--bk-amber)',
                }}
              >
                {isDealer ? 'VERIFIED PRO' : 'FREE TIER'}
              </span>
            </div>
            <div style={{ fontSize: '12.5px', color: 'var(--bk-muted)', marginTop: '4px' }}>
              {profile?.displayName ?? session.user.displayName}
            </div>
          </div>

          <nav
            className="sx-info-chip-row"
            style={{ display: 'flex', flexDirection: 'column', gap: '6px' }}
          >
            {sidebarTabs.map((tab) => (
              <button
                key={tab.id}
                type="button"
                className="sx-broker-nav-btn"
                data-active={activeTab === tab.id ? 'true' : 'false'}
                onClick={() => {
                  setActiveTab(tab.id);
                  setNotice(null);
                }}
              >
                <span style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                  <span aria-hidden="true">{tab.icon}</span>
                  <span>{tab.label}</span>
                </span>
                {tab.badge && (
                  <span
                    style={{
                      fontSize: '11px',
                      fontWeight: 700,
                      padding: '1px 7px',
                      borderRadius: '999px',
                      background: 'var(--bk-surface-2)',
                      color: 'var(--bk-muted)',
                    }}
                  >
                    {tab.badge}
                  </span>
                )}
              </button>
            ))}
          </nav>

          <div
            className="sx-info-broker-links"
            style={{
              marginTop: '18px',
              paddingTop: '14px',
              borderTop: '1px solid var(--bk-border-soft)',
              display: 'flex',
              flexDirection: 'column',
              gap: '8px',
            }}
          >
            <Link href="/sell" className="sx-broker-btn sx-broker-btn-primary" style={{ width: '100%' }}>
              + {t('meNewListing')}
            </Link>
            <Link href="/me#verification" className="sx-broker-btn" style={{ width: '100%' }}>
              {t('verificationDealerSheetTitle')}
            </Link>
            <Link href="/me" className="sx-broker-btn" style={{ width: '100%' }}>
              {t('settingsAppBarTitle')}
            </Link>
          </div>
        </aside>

        {/* ================================================================ */}
        {/* Main Workspace Panel                                             */}
        {/* ================================================================ */}
        <div style={{ display: 'flex', flexDirection: 'column', gap: '16px', minWidth: 0 }}>
          {notice && (
            <div
              role="status"
              style={{
                padding: '12px 14px',
                borderRadius: '10px',
                display: 'flex',
                justifyContent: 'space-between',
                alignItems: 'center',
                gap: '12px',
                fontSize: '13.5px',
                fontWeight: 600,
                background:
                  notice.type === 'error' ? 'var(--bk-danger-soft)' : 'var(--bk-emerald-soft)',
                color: notice.type === 'error' ? 'var(--bk-danger)' : 'var(--bk-emerald)',
                border: `1px solid ${notice.type === 'error' ? 'var(--bk-danger)' : 'var(--bk-emerald)'}`,
              }}
            >
              <span>{notice.text}</span>
              <button
                type="button"
                onClick={() => setNotice(null)}
                style={{
                  background: 'transparent',
                  border: 'none',
                  color: 'inherit',
                  cursor: 'pointer',
                  fontWeight: 800,
                }}
                aria-label={t('agentActionsDismiss')}
              >
                ✕
              </button>
            </div>
          )}

          {/* ============================================================== */}
          {/* TAB 1: COMMAND DASHBOARD                                       */}
          {/* ============================================================== */}
          {activeTab === 'dashboard' && (
            <>
              {!isDealer && (
                <section
                  className="sx-info-broker-offer"
                  style={{
                    background: 'linear-gradient(135deg, #064e3b 0%, #047857 100%)',
                    color: '#ffffff',
                    borderRadius: '14px',
                    padding: '20px 22px',
                    display: 'flex',
                    justifyContent: 'space-between',
                    alignItems: 'center',
                    flexWrap: 'wrap',
                    gap: '14px',
                  }}
                >
                  <div style={{ maxWidth: '620px' }}>
                    <div
                      style={{
                        fontSize: '11.5px',
                        fontWeight: 800,
                        letterSpacing: '0.05em',
                        textTransform: 'uppercase',
                        color: '#a7f3d0',
                      }}
                    >
                      Founding Verified Broker Program
                    </div>
                    <h2 style={{ margin: '4px 0 6px', fontSize: '20px' }}>
                      Claim 60 Days of Broker Pro Free (₹2,998 Value)
                    </h2>
                    <p style={{ margin: 0, fontSize: '13.5px', color: '#ecfdf5' }}>
                      Complete 1-step GSTIN or RERA verification to unlock 200 active listings,
                      10,000/day MCP quota, 0% commission exclusive leads, and a Verified Broker badge.
                    </p>
                  </div>
                  <Link
                    href="/me#verification"
                    style={{
                      padding: '10px 18px',
                      borderRadius: '10px',
                      // `white`, because the dark theme repaints inline #ffffff backgrounds.
                      backgroundColor: 'white',
                      color: '#065f46',
                      fontWeight: 800,
                      fontSize: '13.5px',
                      textDecoration: 'none',
                      whiteSpace: 'nowrap',
                    }}
                  >
                    Verify GST / RERA Now →
                  </Link>
                </section>
              )}

              <section className="sx-broker-card">
                <div
                  style={{
                    display: 'flex',
                    justifyContent: 'space-between',
                    alignItems: 'center',
                    flexWrap: 'wrap',
                    gap: '12px',
                    marginBottom: '16px',
                  }}
                >
                  <div>
                    <h1 style={{ margin: 0, fontSize: '22px' }}>Broker Command Dashboard</h1>
                    <p style={{ margin: '2px 0 0', fontSize: '13px', color: 'var(--bk-muted)' }}>
                      Live portfolio quota, buyer funnel velocity, and response SLAs.
                    </p>
                  </div>
                  <div className="sx-info-chip-row" style={{ display: 'flex', gap: '6px' }}>
                    {ANALYTICS_WINDOWS.map((win) => (
                      <button
                        key={win}
                        type="button"
                        className={`sx-broker-btn ${analyticsWindow === win ? 'sx-broker-btn-primary' : ''}`}
                        onClick={() => setAnalyticsWindow(win)}
                      >
                        {win === '7d'
                          ? t('meFunnelWindow7d')
                          : win === '90d'
                            ? t('meFunnelWindow90d')
                            : t('meFunnelWindow30d')}
                      </button>
                    ))}
                  </div>
                </div>

                <div className="sx-broker-kpi-grid" style={{ marginBottom: '20px' }}>
                  <div
                    style={{
                      padding: '14px',
                      borderRadius: '10px',
                      background: 'var(--bk-surface-2)',
                      border: '1px solid var(--bk-border-soft)',
                    }}
                  >
                    <div style={{ fontSize: '12px', color: 'var(--bk-muted)', fontWeight: 600 }}>
                      Active Listing Quota
                    </div>
                    <div style={{ fontSize: '24px', fontWeight: 800, margin: '4px 0' }}>
                      {activeQuotaUsed} / {activeQuotaLimit}
                    </div>
                    <div
                      style={{
                        height: '6px',
                        borderRadius: '999px',
                        background: 'var(--bk-border)',
                        overflow: 'hidden',
                      }}
                    >
                      <div
                        style={{
                          height: '100%',
                          width: `${Math.min(100, Math.round((activeQuotaUsed / Math.max(1, activeQuotaLimit)) * 100))}%`,
                          background: 'var(--bk-accent)',
                        }}
                      />
                    </div>
                  </div>

                  <div
                    style={{
                      padding: '14px',
                      borderRadius: '10px',
                      background: 'var(--bk-surface-2)',
                      border: '1px solid var(--bk-border-soft)',
                    }}
                  >
                    <div style={{ fontSize: '12px', color: 'var(--bk-muted)', fontWeight: 600 }}>
                      {t('meStatAvgReply')}
                    </div>
                    <div style={{ fontSize: '24px', fontWeight: 800, margin: '4px 0' }}>
                      {stats?.avgResponseTimeMinutes !== null && stats?.avgResponseTimeMinutes !== undefined
                        ? `${stats.avgResponseTimeMinutes} min`
                        : '—'}
                    </div>
                    <div style={{ fontSize: '12px', color: 'var(--bk-muted)' }}>
                      Target &lt; 15 min for Top Broker rank
                    </div>
                  </div>

                  <div
                    style={{
                      padding: '14px',
                      borderRadius: '10px',
                      background: 'var(--bk-surface-2)',
                      border: '1px solid var(--bk-border-soft)',
                    }}
                  >
                    <div style={{ fontSize: '12px', color: 'var(--bk-muted)', fontWeight: 600 }}>
                      Active Boosts &amp; Credits
                    </div>
                    <div style={{ fontSize: '24px', fontWeight: 800, margin: '4px 0' }}>
                      {activeBoostsCount} Live
                    </div>
                    <div style={{ fontSize: '12px', color: 'var(--bk-muted)' }}>
                      {t('meReferralBoostCreditsAvailable', {
                        count:
                          referrals?.boostCreditsAvailable ??
                          profile?.quotas.referralBoostCreditsAvailable ??
                          0,
                      })}
                    </div>
                  </div>

                  <div
                    style={{
                      padding: '14px',
                      borderRadius: '10px',
                      background: 'var(--bk-surface-2)',
                      border: '1px solid var(--bk-border-soft)',
                    }}
                  >
                    <div style={{ fontSize: '12px', color: 'var(--bk-muted)', fontWeight: 600 }}>
                      {t('meStatRating')}
                    </div>
                    <div style={{ fontSize: '24px', fontWeight: 800, margin: '4px 0' }}>
                      {stats?.ratingAvg !== null && stats?.ratingAvg !== undefined
                        ? `${stats.ratingAvg.toFixed(1)} ★`
                        : 'New'}
                    </div>
                    <div style={{ fontSize: '12px', color: 'var(--bk-muted)' }}>
                      {stats?.ratingCount ?? 0} verified deal review(s)
                    </div>
                  </div>
                </div>

                {/* Visual Conversion Funnel */}
                <div>
                  <div
                    style={{
                      display: 'flex',
                      justifyContent: 'space-between',
                      alignItems: 'center',
                      marginBottom: '12px',
                    }}
                  >
                    <h2 style={{ margin: 0, fontSize: '16px' }}>
                      {t('meFunnelTitle')} ({analyticsWindow.toUpperCase()})
                    </h2>
                    {loadingDashboard && (
                      <span style={{ fontSize: '12px', color: 'var(--bk-muted)' }}>{t('statusLoading')}</span>
                    )}
                  </div>

                  <div style={{ display: 'flex', flexDirection: 'column', gap: '10px' }}>
                    {funnelStages.map((stage) => {
                      const pctWidth = Math.max(
                        4,
                        Math.round((stage.value / maxFunnelValue) * 100),
                      );
                      return (
                        <div
                          key={stage.label}
                          className="sx-info-funnel-row"
                          style={{
                            display: 'grid',
                            gridTemplateColumns: '90px 1fr 140px',
                            alignItems: 'center',
                            gap: '12px',
                          }}
                        >
                          <div style={{ fontWeight: 700, fontSize: '13.5px' }}>{stage.label}</div>
                          <div
                            style={{
                              height: '26px',
                              borderRadius: '8px',
                              background: 'var(--bk-surface-2)',
                              overflow: 'hidden',
                              position: 'relative',
                            }}
                          >
                            <div
                              style={{
                                height: '100%',
                                width: `${pctWidth}%`,
                                background: stage.color,
                                borderRadius: '8px',
                                display: 'flex',
                                alignItems: 'center',
                                paddingLeft: '10px',
                                color: '#ffffff',
                                fontSize: '12px',
                                fontWeight: 700,
                                transition: 'width 0.25s ease',
                              }}
                            >
                              {stage.value.toLocaleString('en-IN')}
                            </div>
                          </div>
                          <div
                            style={{
                              fontSize: '12px',
                              color: 'var(--bk-muted)',
                              textAlign: 'right',
                              fontWeight: 600,
                            }}
                          >
                            {stage.convLabel}
                          </div>
                        </div>
                      );
                    })}
                  </div>
                </div>
              </section>
            </>
          )}

          {/* ============================================================== */}
          {/* TAB 2: BULK INVENTORY & IMPORTER                               */}
          {/* ============================================================== */}
          {activeTab === 'inventory' && (
            <>
              <section className="sx-broker-card">
                <div
                  style={{
                    display: 'flex',
                    justifyContent: 'space-between',
                    alignItems: 'center',
                    flexWrap: 'wrap',
                    gap: '12px',
                    marginBottom: '14px',
                  }}
                >
                  <div>
                    <h1 style={{ margin: 0, fontSize: '21px' }}>Bulk Inventory &amp; Importer</h1>
                    <p style={{ margin: '2px 0 0', fontSize: '13px', color: 'var(--bk-muted)' }}>
                      Manage, re-price, renew, or batch-import up to 50 listings via CSV or WhatsApp forwards.
                    </p>
                  </div>
                  <div style={{ display: 'flex', gap: '8px', flexWrap: 'wrap' }}>
                    <button
                      type="button"
                      className="sx-broker-btn sx-broker-btn-primary"
                      onClick={() => setImporterOpen((v) => !v)}
                    >
                      {importerOpen ? 'Close Bulk Importer' : '⬆ Open CSV / WhatsApp Importer'}
                    </button>
                    <button
                      type="button"
                      className="sx-broker-btn"
                      onClick={() => void loadInventory()}
                      disabled={loadingListings}
                    >
                      {loadingListings ? t('statusLoading') : `↻ ${t('agentActionsRefresh')}`}
                    </button>
                  </div>
                </div>

                {/* Collapsible Bulk CSV / WhatsApp-Forward Importer Panel */}
                {importerOpen && (
                  <div
                    style={{
                      marginBottom: '18px',
                      padding: '16px',
                      borderRadius: '12px',
                      background: 'var(--bk-surface-2)',
                      border: '1px solid var(--bk-accent)',
                    }}
                  >
                    <div
                      style={{
                        display: 'flex',
                        justifyContent: 'space-between',
                        alignItems: 'center',
                        flexWrap: 'wrap',
                        gap: '10px',
                        marginBottom: '12px',
                      }}
                    >
                      <div className="sx-info-chip-row" style={{ display: 'flex', gap: '8px' }}>
                        <button
                          type="button"
                          className={`sx-broker-btn ${importerMode === 'csv' ? 'sx-broker-btn-primary' : ''}`}
                          onClick={() => {
                            setImporterMode('csv');
                            setImportResult(null);
                          }}
                        >
                          Tab A: CSV Import (≤ 50 rows)
                        </button>
                        <button
                          type="button"
                          className={`sx-broker-btn ${importerMode === 'whatsapp' ? 'sx-broker-btn-primary' : ''}`}
                          onClick={() => {
                            setImporterMode('whatsapp');
                            setImportResult(null);
                          }}
                        >
                          Tab B: WhatsApp-Forward Batch Paste
                        </button>
                      </div>

                      <button
                        type="button"
                        className="sx-broker-btn"
                        onClick={() => {
                          if (importerMode === 'csv') setCsvText(SAMPLE_CSV);
                          else setWhatsappText(SAMPLE_WHATSAPP);
                          setImportResult(null);
                        }}
                      >
                        Load Sample Data
                      </button>
                    </div>

                    {importerMode === 'csv' ? (
                      <div style={{ display: 'flex', flexDirection: 'column', gap: '10px' }}>
                        <div style={{ display: 'flex', alignItems: 'center', gap: '12px', flexWrap: 'wrap' }}>
                          <label style={{ fontSize: '12.5px', fontWeight: 600 }}>
                            Upload .csv file:{' '}
                            <input
                              type="file"
                              accept=".csv,text/csv"
                              onChange={(e) => void handleCsvFileUpload(e)}
                              style={{ fontSize: '12.5px' }}
                            />
                          </label>
                          <span style={{ fontSize: '12px', color: 'var(--bk-muted)' }}>
                            Columns: <code>modeKey,categoryKey,listingType,title,priceInr,locality,description</code>
                          </span>
                        </div>
                        <textarea
                          className="sx-broker-textarea"
                          rows={6}
                          value={csvText}
                          onChange={(e) => setCsvText(e.target.value)}
                          placeholder="Paste CSV rows here (up to 50 listings)..."
                          style={{ width: '100%', fontFamily: 'monospace', fontSize: '12px' }}
                        />
                      </div>
                    ) : (
                      <div style={{ display: 'flex', flexDirection: 'column', gap: '8px' }}>
                        <div style={{ fontSize: '12.5px', color: 'var(--bk-muted)' }}>
                          Paste multiple WhatsApp broker messages separated by a blank line. Our parser extracts
                          title, ₹ price (Lakh / Cr / k), mode/category, rent/sale type, and locality automatically.
                        </div>
                        <textarea
                          className="sx-broker-textarea"
                          rows={7}
                          value={whatsappText}
                          onChange={(e) => setWhatsappText(e.target.value)}
                          placeholder="Paste WhatsApp property or car messages separated by blank lines..."
                          style={{ width: '100%' }}
                        />
                      </div>
                    )}

                    {/* Live Row Preview */}
                    {parsedImportRows.length > 0 && (
                      <div style={{ marginTop: '14px' }}>
                        <div
                          style={{
                            display: 'flex',
                            justifyContent: 'space-between',
                            alignItems: 'center',
                            marginBottom: '8px',
                            flexWrap: 'wrap',
                            gap: '8px',
                          }}
                        >
                          <strong style={{ fontSize: '13.5px' }}>
                            Preview: {parsedImportRows.length} draft listing(s) ready
                          </strong>
                          <button
                            type="button"
                            className="sx-broker-btn sx-broker-btn-primary"
                            disabled={importingDrafts}
                            onClick={() => void handleBatchCreateDrafts()}
                          >
                            {importingDrafts
                              ? t('statusLoading')
                              : t('meBatchQueueCreate', { count: parsedImportRows.length })}
                          </button>
                        </div>

                        <div className="sx-broker-table-wrap" style={{ maxHeight: '240px', overflowY: 'auto' }}>
                          <table className="sx-broker-table">
                            <thead>
                              <tr>
                                <th>#</th>
                                <th>Title</th>
                                <th>Category</th>
                                <th>Type</th>
                                <th>Price</th>
                                <th>Locality</th>
                                <th>Status</th>
                              </tr>
                            </thead>
                            <tbody>
                              {parsedImportRows.map((row) => (
                                <tr key={row.rowIndex}>
                                  <td>{row.rowIndex + 1}</td>
                                  <td style={{ fontWeight: 600 }}>{row.title}</td>
                                  <td>
                                    <code>{row.categoryKey}</code>
                                  </td>
                                  <td>{row.listingType}</td>
                                  <td>{row.priceInr > 0 ? formatInr(row.priceInr) : '—'}</td>
                                  <td>{row.locality}</td>
                                  <td style={{ fontSize: '12px', color: row.warning ? 'var(--bk-amber)' : 'var(--bk-emerald)' }}>
                                    {row.warning ?? 'Ready'}
                                  </td>
                                </tr>
                              ))}
                            </tbody>
                          </table>
                        </div>
                      </div>
                    )}

                    {importResult && (
                      <div
                        style={{
                          marginTop: '12px',
                          padding: '10px 12px',
                          borderRadius: '8px',
                          background: 'var(--bk-surface)',
                          border: '1px solid var(--bk-border)',
                          fontSize: '13px',
                        }}
                      >
                        <strong>Import Summary:</strong> Created {importResult.createdCount} draft(s),{' '}
                        {importResult.failedCount} failed.
                        {importResult.errors.length > 0 && (
                          <ul style={{ margin: '6px 0 0', paddingLeft: '18px', color: 'var(--bk-danger)' }}>
                            {importResult.errors.map((errItem) => (
                              <li key={errItem.index}>
                                Row #{errItem.index + 1}: {errItem.message}
                              </li>
                            ))}
                          </ul>
                        )}
                      </div>
                    )}
                  </div>
                )}

                {/* Search & Status Filter Strip */}
                <div
                  style={{
                    display: 'flex',
                    flexWrap: 'wrap',
                    gap: '10px',
                    alignItems: 'center',
                    justifyContent: 'space-between',
                    marginBottom: '12px',
                  }}
                >
                  <input
                    type="search"
                    className="sx-broker-input"
                    value={inventorySearch}
                    onChange={(e) => setInventorySearch(e.target.value)}
                    placeholder="Filter by title, code, locality, category…"
                    style={{ minWidth: '250px', flex: '1 1 250px' }}
                  />
                  <div className="sx-info-chip-row" style={{ display: 'flex', gap: '6px', flexWrap: 'wrap' }}>
                    {(['ALL', 'ACTIVE', 'DRAFT', 'PAUSED', 'SOLD', 'EXPIRED'] as const).map((st) => (
                      <button
                        key={st}
                        type="button"
                        className={`sx-broker-btn ${inventoryStatusFilter === st ? 'sx-broker-btn-primary' : ''}`}
                        onClick={() => setInventoryStatusFilter(st)}
                        style={{ padding: '6px 10px', fontSize: '12px' }}
                      >
                        {statusLabel(st)}
                      </button>
                    ))}
                  </div>
                </div>

                {/* Bulk Action Toolbar */}
                <div
                  style={{
                    padding: '10px 12px',
                    borderRadius: '10px',
                    background: 'var(--bk-surface-2)',
                    border: '1px solid var(--bk-border-soft)',
                    display: 'flex',
                    flexWrap: 'wrap',
                    alignItems: 'center',
                    justifyContent: 'space-between',
                    gap: '10px',
                    marginBottom: '12px',
                  }}
                >
                  <span style={{ fontSize: '13px', fontWeight: 700 }}>
                    {t('meBatchQueueSelected', { count: selectedIds.length })}
                  </span>
                  <div style={{ display: 'flex', flexWrap: 'wrap', gap: '8px', alignItems: 'center' }}>
                    <button
                      type="button"
                      className="sx-broker-btn"
                      disabled={selectedIds.length === 0 || bulkBusy}
                      onClick={() => void handleBulkAction('PUBLISH')}
                    >
                      {t('meActionPublish')}
                    </button>
                    <button
                      type="button"
                      className="sx-broker-btn"
                      disabled={selectedIds.length === 0 || bulkBusy}
                      onClick={() => void handleBulkAction('PAUSE')}
                    >
                      {t('meActionPause')}
                    </button>
                    <button
                      type="button"
                      className="sx-broker-btn"
                      disabled={selectedIds.length === 0 || bulkBusy}
                      onClick={() => void handleBulkAction('RENEW')}
                    >
                      {t('meActionRenew')} (+30d)
                    </button>
                    <div style={{ display: 'inline-flex', alignItems: 'center', gap: '4px' }}>
                      <input
                        type="number"
                        className="sx-broker-input"
                        value={priceDeltaPct}
                        onChange={(e) => setPriceDeltaPct(e.target.value)}
                        aria-label="Price adjustment percentage"
                        style={{ width: '68px', padding: '6px 8px' }}
                      />
                      <button
                        type="button"
                        className="sx-broker-btn"
                        disabled={selectedIds.length === 0 || bulkBusy}
                        onClick={() => void handleBulkAction('PRICE_ADJUST_PCT')}
                      >
                        Adjust Price (%)
                      </button>
                    </div>
                    <button
                      type="button"
                      className="sx-broker-btn sx-broker-btn-danger"
                      disabled={selectedIds.length === 0 || bulkBusy}
                      onClick={() => void handleBulkAction('DELETE')}
                    >
                      {t('meActionDelete')}
                    </button>
                  </div>
                </div>

                {/* High-Density Sortable Inventory Table */}
                <div className="sx-broker-table-wrap">
                  <table className="sx-broker-table">
                    <thead>
                      <tr>
                        <th style={{ width: '36px' }}>
                          <input
                            type="checkbox"
                            aria-label="Select all visible listings"
                            checked={
                              filteredListings.length > 0 &&
                              filteredListings.every((l) => selectedIds.includes(l.id))
                            }
                            onChange={toggleSelectAll}
                          />
                        </th>
                        <th>
                          <button
                            type="button"
                            onClick={() => toggleSort('title')}
                            style={{ background: 'none', border: 'none', color: 'inherit', fontWeight: 700, cursor: 'pointer', padding: 0 }}
                          >
                            Listing {sortKey === 'title' ? (sortAsc ? '↑' : '↓') : ''}
                          </button>
                        </th>
                        <th>
                          <button
                            type="button"
                            onClick={() => toggleSort('status')}
                            style={{ background: 'none', border: 'none', color: 'inherit', fontWeight: 700, cursor: 'pointer', padding: 0 }}
                          >
                            Status {sortKey === 'status' ? (sortAsc ? '↑' : '↓') : ''}
                          </button>
                        </th>
                        <th>
                          <button
                            type="button"
                            onClick={() => toggleSort('priceInr')}
                            style={{ background: 'none', border: 'none', color: 'inherit', fontWeight: 700, cursor: 'pointer', padding: 0 }}
                          >
                            {t('compareRowPrice')} {sortKey === 'priceInr' ? (sortAsc ? '↑' : '↓') : ''}
                          </button>
                        </th>
                        <th>
                          <button
                            type="button"
                            onClick={() => toggleSort('views')}
                            style={{ background: 'none', border: 'none', color: 'inherit', fontWeight: 700, cursor: 'pointer', padding: 0 }}
                          >
                            {t('meStatViews')} / {t('meStatChats')} {sortKey === 'views' ? (sortAsc ? '↑' : '↓') : ''}
                          </button>
                        </th>
                        <th>Actions</th>
                      </tr>
                    </thead>
                    <tbody>
                      {filteredListings.length === 0 ? (
                        <tr>
                          <td colSpan={6} style={{ textAlign: 'center', padding: '28px', color: 'var(--bk-muted)' }}>
                            {loadingListings
                              ? 'Loading your broker inventory…'
                              : 'No listings match your current filter. Use the Bulk Importer or Post Single Listing.'}
                          </td>
                        </tr>
                      ) : (
                        filteredListings.map((item) => (
                          <tr key={item.id}>
                            <td>
                              <input
                                type="checkbox"
                                aria-label={`Select ${item.title}`}
                                checked={selectedIds.includes(item.id)}
                                onChange={() => toggleRowSelect(item.id)}
                              />
                            </td>
                            <td>
                              <div style={{ fontWeight: 700 }}>{item.title}</div>
                              <div style={{ fontSize: '12px', color: 'var(--bk-muted)' }}>
                                <code>{item.publicCode}</code> · {item.categoryKey}
                                {item.localityName ? ` · ${item.localityName}` : ''}
                              </div>
                            </td>
                            <td>
                              <span
                                style={{
                                  display: 'inline-block',
                                  padding: '2px 8px',
                                  borderRadius: '999px',
                                  fontSize: '11.5px',
                                  fontWeight: 700,
                                  background:
                                    item.status === 'ACTIVE'
                                      ? 'var(--bk-emerald-soft)'
                                      : item.status === 'DRAFT'
                                        ? 'var(--bk-amber-soft)'
                                        : 'var(--bk-surface-2)',
                                  color:
                                    item.status === 'ACTIVE'
                                      ? 'var(--bk-emerald)'
                                      : item.status === 'DRAFT'
                                        ? 'var(--bk-amber)'
                                        : 'var(--bk-muted)',
                                }}
                              >
                                {statusLabel(item.status)}
                              </span>
                            </td>
                            <td style={{ fontWeight: 700, whiteSpace: 'nowrap' }}>
                              {item.price?.shortFormatted ??
                                (item.price?.amountInr !== undefined
                                  ? formatCompactInr(item.price.amountInr)
                                  : '—')}
                            </td>
                            <td style={{ fontSize: '12.5px', whiteSpace: 'nowrap' }}>
                              {item.sellerStats?.views ?? 0} views · {item.sellerStats?.chats ?? 0} chats
                            </td>
                            <td>
                              <Link
                                href={`/listing/${item.id}`}
                                className="sx-broker-btn"
                                style={{ padding: '4px 9px', fontSize: '12px' }}
                              >
                                {t('assistantViewListing')}
                              </Link>
                            </td>
                          </tr>
                        ))
                      )}
                    </tbody>
                  </table>
                </div>
              </section>
            </>
          )}

          {/* ============================================================== */}
          {/* TAB 3: UNIFIED LEAD & DEAL CRM                                 */}
          {/* ============================================================== */}
          {activeTab === 'crm' && (
            <section className="sx-broker-card">
              <div
                style={{
                  display: 'flex',
                  justifyContent: 'space-between',
                  alignItems: 'center',
                  flexWrap: 'wrap',
                  gap: '12px',
                  marginBottom: '14px',
                }}
              >
                <div>
                  <h1 style={{ margin: 0, fontSize: '21px' }}>Unified Lead &amp; Deal CRM</h1>
                  <p style={{ margin: '2px 0 0', fontSize: '13px', color: 'var(--bk-muted)' }}>
                    Exclusive 1-to-1 buyer inquiries, offers, and site visits across all your listings.
                    {leadsFallbackUsed ? ' (Synced via Conversations feed)' : ''}
                  </p>
                </div>
                <button
                  type="button"
                  className="sx-broker-btn"
                  onClick={() => void loadLeads()}
                  disabled={loadingLeads}
                >
                  {loadingLeads ? t('statusLoading') : `↻ ${t('agentActionsRefresh')}`}
                </button>
              </div>

              {/* Summary KPI Strip */}
              <div className="sx-broker-kpi-grid" style={{ marginBottom: '16px' }}>
                {[
                  { label: 'Total Leads', value: leadSummary.total },
                  { label: 'Unread Chats', value: leadSummary.unread },
                  { label: 'Pending Offers', value: leadSummary.pendingOffers },
                  { label: 'Upcoming Visits', value: leadSummary.upcomingVisits },
                ].map((kpi) => (
                  <div
                    key={kpi.label}
                    style={{
                      padding: '12px 14px',
                      borderRadius: '10px',
                      background: 'var(--bk-surface-2)',
                      border: '1px solid var(--bk-border-soft)',
                    }}
                  >
                    <div style={{ fontSize: '12px', color: 'var(--bk-muted)', fontWeight: 600 }}>
                      {kpi.label}
                    </div>
                    <div style={{ fontSize: '22px', fontWeight: 800, marginTop: '2px' }}>
                      {kpi.value}
                    </div>
                  </div>
                ))}
              </div>

              {/* Stage Filter Pills */}
              <div
                className="sx-info-chip-row"
                style={{ display: 'flex', gap: '8px', flexWrap: 'wrap', marginBottom: '14px' }}
              >
                {(
                  [
                    { key: 'ALL', label: t('agentActionsAll') },
                    { key: 'NEW', label: 'New' },
                    { key: 'OFFER', label: t('meFunnelStageOffers') },
                    { key: 'VISIT', label: 'Visit' },
                    { key: 'CLOSED', label: 'Closed' },
                  ] as const
                ).map((pill) => (
                  <button
                    key={pill.key}
                    type="button"
                    className={`sx-broker-btn ${leadStageFilter === pill.key ? 'sx-broker-btn-primary' : ''}`}
                    onClick={() => setLeadStageFilter(pill.key)}
                  >
                    {pill.label}
                  </button>
                ))}
              </div>

              {/* Lead Cards */}
              {filteredLeads.length === 0 ? (
                <div
                  style={{
                    padding: '32px 18px',
                    textAlign: 'center',
                    color: 'var(--bk-muted)',
                    background: 'var(--bk-surface-2)',
                    borderRadius: '10px',
                  }}
                >
                  {loadingLeads
                    ? 'Loading buyer leads…'
                    : 'No leads in this stage yet. Published listings with verified pricing attract 3x more direct buyer chats.'}
                </div>
              ) : (
                <div style={{ display: 'flex', flexDirection: 'column', gap: '12px' }}>
                  {filteredLeads.map((lead) => (
                    <article
                      key={lead.id}
                      style={{
                        padding: '14px 16px',
                        borderRadius: '12px',
                        background: 'var(--bk-surface-2)',
                        border: '1px solid var(--bk-border-soft)',
                        display: 'flex',
                        flexDirection: 'column',
                        gap: '10px',
                      }}
                    >
                      <div
                        style={{
                          display: 'flex',
                          justifyContent: 'space-between',
                          alignItems: 'flex-start',
                          flexWrap: 'wrap',
                          gap: '10px',
                        }}
                      >
                        <div>
                          <div style={{ display: 'flex', alignItems: 'center', gap: '8px', flexWrap: 'wrap' }}>
                            <strong style={{ fontSize: '15px' }}>{lead.buyerName}</strong>
                            {lead.buyerVerified && (
                              <span
                                style={{
                                  fontSize: '11px',
                                  fontWeight: 700,
                                  padding: '2px 8px',
                                  borderRadius: '999px',
                                  background: 'var(--bk-emerald-soft)',
                                  color: 'var(--bk-emerald)',
                                }}
                              >
                                ✓ {t('badgeVerified')}
                              </span>
                            )}
                            <span
                              style={{
                                fontSize: '11px',
                                fontWeight: 700,
                                padding: '2px 8px',
                                borderRadius: '999px',
                                background: 'var(--bk-accent-soft)',
                                color: 'var(--bk-accent-strong)',
                              }}
                            >
                              {lead.stage}
                            </span>
                            {lead.unreadCount > 0 && (
                              <span
                                style={{
                                  fontSize: '11px',
                                  fontWeight: 700,
                                  padding: '2px 8px',
                                  borderRadius: '999px',
                                  background: 'var(--bk-amber-soft)',
                                  color: 'var(--bk-amber)',
                                }}
                              >
                                {lead.unreadCount} unread
                              </span>
                            )}
                          </div>
                          <div style={{ fontSize: '13px', color: 'var(--bk-muted)', marginTop: '3px' }}>
                            {t('assistantListingContextPrefix')} <strong>{lead.listingTitle}</strong>
                            {lead.listingPriceInr !== null ? ` · ${formatCompactInr(lead.listingPriceInr)}` : ''}
                          </div>
                        </div>

                        <Link
                          href={`/deals?c=${encodeURIComponent(lead.conversationId)}`}
                          className="sx-broker-btn sx-broker-btn-primary"
                        >
                          Open Deal Thread →
                        </Link>
                      </div>

                      <div
                        style={{
                          fontSize: '13px',
                          padding: '8px 10px',
                          borderRadius: '8px',
                          background: 'var(--bk-surface)',
                          border: '1px solid var(--bk-border-soft)',
                        }}
                      >
                        <div>💬 {lead.latestMessage}</div>
                        <div style={{ display: 'flex', gap: '14px', flexWrap: 'wrap', marginTop: '6px', fontSize: '12px' }}>
                          {lead.pendingOfferInr !== null && (
                            <span style={{ color: 'var(--bk-emerald)', fontWeight: 700 }}>
                              💰 Offer: {formatInr(lead.pendingOfferInr)}
                            </span>
                          )}
                          {lead.upcomingVisitAt && (
                            <span style={{ color: 'var(--bk-accent-strong)', fontWeight: 700 }}>
                              📅 Visit: {new Date(lead.upcomingVisitAt).toLocaleString('en-IN')}
                            </span>
                          )}
                        </div>
                      </div>

                      <div className="sx-info-note" style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                        <label
                          htmlFor={`note-${lead.id}`}
                          style={{ fontSize: '12px', fontWeight: 600, color: 'var(--bk-muted)', whiteSpace: 'nowrap' }}
                        >
                          Private Broker Note:
                        </label>
                        <input
                          id={`note-${lead.id}`}
                          type="text"
                          className="sx-broker-input"
                          value={leadNotes[lead.id] ?? ''}
                          onChange={(e) => handleLeadNoteChange(lead.id, e.target.value)}
                          placeholder="Saved locally on this device (budget, follow-up date, loan status)…"
                          style={{ flex: 1, padding: '6px 10px', fontSize: '12.5px' }}
                        />
                      </div>
                    </article>
                  ))}
                </div>
              )}
            </section>
          )}

          {/* ============================================================== */}
          {/* TAB 4: MARKET INTELLIGENCE & PRICING DESK                      */}
          {/* ============================================================== */}
          {activeTab === 'intel' && (
            <>
              <section className="sx-broker-card">
                <div
                  style={{
                    display: 'flex',
                    justifyContent: 'space-between',
                    alignItems: 'center',
                    flexWrap: 'wrap',
                    gap: '12px',
                    marginBottom: '14px',
                  }}
                >
                  <div>
                    <h1 style={{ margin: 0, fontSize: '21px' }}>Market Intelligence &amp; Pricing Desk</h1>
                    <p style={{ margin: '2px 0 0', fontSize: '13px', color: 'var(--bk-muted)' }}>
                      Fair-price P25 / Median / P75 valuation bands, historical trends, and k-anonymous area heatmaps.
                    </p>
                  </div>
                  <Link href="/explore" className="sx-broker-btn">
                    Open Interactive Map (/explore) →
                  </Link>
                </div>

                <form
                  onSubmit={(e) => void runMarketIntel(e)}
                  style={{
                    display: 'grid',
                    gridTemplateColumns: 'repeat(auto-fit, minmax(175px, 1fr))',
                    gap: '10px',
                    padding: '14px',
                    borderRadius: '12px',
                    background: 'var(--bk-surface-2)',
                    marginBottom: '16px',
                  }}
                >
                  <label style={{ display: 'flex', flexDirection: 'column', gap: '4px', fontSize: '12px', fontWeight: 600 }}>
                    Category
                    <select
                      className="sx-broker-select"
                      value={intelCategoryKey}
                      onChange={(e) => setIntelCategoryKey(e.target.value)}
                    >
                      {INTEL_CATEGORIES.map((c) => (
                        <option key={c.categoryKey} value={c.categoryKey}>
                          {c.label}
                        </option>
                      ))}
                    </select>
                  </label>

                  <label style={{ display: 'flex', flexDirection: 'column', gap: '4px', fontSize: '12px', fontWeight: 600 }}>
                    City / District
                    <select
                      className="sx-broker-select"
                      value={intelCityKey}
                      onChange={(e) => setIntelCityKey(e.target.value)}
                    >
                      {CITY_PRESETS.map((c) => (
                        <option key={c.key} value={c.key}>
                          {c.label}
                        </option>
                      ))}
                    </select>
                  </label>

                  <label style={{ display: 'flex', flexDirection: 'column', gap: '4px', fontSize: '12px', fontWeight: 600 }}>
                    {t('sellListingTypeLabel')}
                    <select
                      className="sx-broker-select"
                      value={intelListingType}
                      onChange={(e) => setIntelListingType(e.target.value as ListingType)}
                    >
                      <option value="SALE">{t('sellTypeSale')}</option>
                      <option value="RENT">{t('sellTypeRent')}</option>
                      <option value="GIVEAWAY">{t('sellTypeGiveaway')}</option>
                    </select>
                  </label>

                  {selectedIntelCategory.modeKey === 'real_estate' && (
                    <label style={{ display: 'flex', flexDirection: 'column', gap: '4px', fontSize: '12px', fontWeight: 600 }}>
                      Area (Sq.Ft)
                      <input
                        type="number"
                        className="sx-broker-input"
                        value={intelAreaSqft}
                        onChange={(e) => setIntelAreaSqft(e.target.value)}
                        placeholder="e.g. 1450"
                      />
                    </label>
                  )}

                  {selectedIntelCategory.modeKey === 'motors' && (
                    <label style={{ display: 'flex', flexDirection: 'column', gap: '4px', fontSize: '12px', fontWeight: 600 }}>
                      Odometer (Km)
                      <input
                        type="number"
                        className="sx-broker-input"
                        value={intelOdometerKm}
                        onChange={(e) => setIntelOdometerKm(e.target.value)}
                        placeholder="e.g. 32000"
                      />
                    </label>
                  )}

                  <label style={{ display: 'flex', flexDirection: 'column', gap: '4px', fontSize: '12px', fontWeight: 600 }}>
                    Asking Price (₹ Optional)
                    <input
                      type="number"
                      className="sx-broker-input"
                      value={intelAskingPrice}
                      onChange={(e) => setIntelAskingPrice(e.target.value)}
                      placeholder="e.g. 8500000"
                    />
                  </label>

                  <div style={{ display: 'flex', alignItems: 'flex-end' }}>
                    <button
                      type="submit"
                      className="sx-broker-btn sx-broker-btn-primary"
                      disabled={loadingIntel}
                      style={{ width: '100%' }}
                    >
                      {loadingIntel ? 'Analyzing…' : 'Estimate Valuation'}
                    </button>
                  </div>
                </form>

                {/* Valuation Band Result */}
                {estimateResult ? (
                  <div
                    style={{
                      padding: '16px',
                      borderRadius: '12px',
                      background: 'var(--bk-surface-2)',
                      border: '1px solid var(--bk-border)',
                      marginBottom: '16px',
                    }}
                  >
                    <div
                      style={{
                        display: 'flex',
                        justifyContent: 'space-between',
                        alignItems: 'center',
                        flexWrap: 'wrap',
                        gap: '8px',
                        marginBottom: '12px',
                      }}
                    >
                      <strong style={{ fontSize: '15px' }}>
                        {t('fairPriceTitle')} · {selectedCity.label}
                      </strong>
                      <span
                        style={{
                          fontSize: '12px',
                          fontWeight: 700,
                          padding: '3px 10px',
                          borderRadius: '999px',
                          background: 'var(--bk-accent-soft)',
                          color: 'var(--bk-accent-strong)',
                        }}
                      >
                        Verdict: {estimateResult.insight.verdict} · {estimateResult.insight.sampleCount} comps
                      </span>
                    </div>

                    <div className="sx-broker-kpi-grid" style={{ marginBottom: '10px' }}>
                      <div className="sx-broker-card" style={{ padding: '12px' }}>
                        <div style={{ fontSize: '11.5px', color: 'var(--bk-muted)', fontWeight: 700 }}>
                          P25 (Value Floor)
                        </div>
                        <div style={{ fontSize: '20px', fontWeight: 800, marginTop: '2px' }}>
                          {estimateResult.insight.p25Inr !== null
                            ? formatCompactInr(estimateResult.insight.p25Inr)
                            : 'Suppressed'}
                        </div>
                      </div>
                      <div
                        className="sx-broker-card"
                        style={{ padding: '12px', borderColor: 'var(--bk-accent)' }}
                      >
                        <div style={{ fontSize: '11.5px', color: 'var(--bk-accent-strong)', fontWeight: 700 }}>
                          MEDIAN (Fair Market)
                        </div>
                        <div style={{ fontSize: '22px', fontWeight: 800, marginTop: '2px' }}>
                          {estimateResult.insight.medianInr !== null
                            ? formatCompactInr(estimateResult.insight.medianInr)
                            : 'Suppressed'}
                        </div>
                      </div>
                      <div className="sx-broker-card" style={{ padding: '12px' }}>
                        <div style={{ fontSize: '11.5px', color: 'var(--bk-muted)', fontWeight: 700 }}>
                          P75 (Premium Ceiling)
                        </div>
                        <div style={{ fontSize: '20px', fontWeight: 800, marginTop: '2px' }}>
                          {estimateResult.insight.p75Inr !== null
                            ? formatCompactInr(estimateResult.insight.p75Inr)
                            : 'Suppressed'}
                        </div>
                      </div>
                    </div>

                    <p style={{ margin: 0, fontSize: '13px', color: 'var(--bk-muted)' }}>
                      {estimateResult.insight.summaryText} (Confidence:{' '}
                      {Math.round(estimateResult.insight.confidence * 100)}%)
                    </p>
                  </div>
                ) : (
                  <div style={{ fontSize: '13px', color: 'var(--bk-muted)', marginBottom: '16px' }}>
                    {loadingIntel
                      ? 'Calculating comparable fair-price band…'
                      : 'Submit the form above to fetch live P25 / Median / P75 valuation bands.'}
                  </div>
                )}

                {/* Trend & Heatmap Grid */}
                <div
                  style={{
                    display: 'grid',
                    gridTemplateColumns: 'repeat(auto-fit, minmax(min(300px, 100%), 1fr))',
                    gap: '14px',
                  }}
                >
                  {/* Price Trend */}
                  <div
                    style={{
                      padding: '14px',
                      borderRadius: '12px',
                      background: 'var(--bk-surface-2)',
                      border: '1px solid var(--bk-border-soft)',
                    }}
                  >
                    <h2 style={{ margin: '0 0 10px', fontSize: '15px' }}>
                      12-Month Price Trend ({selectedCity.district})
                    </h2>
                    {trendResult && trendResult.points.length > 0 ? (
                      <div style={{ display: 'flex', flexDirection: 'column', gap: '8px' }}>
                        {trendResult.points.slice(-8).map((pt) => (
                          <div
                            key={pt.periodStart}
                            style={{
                              display: 'flex',
                              justifyContent: 'space-between',
                              fontSize: '12.5px',
                              padding: '6px 8px',
                              borderRadius: '6px',
                              background: 'var(--bk-surface)',
                            }}
                          >
                            <span style={{ fontWeight: 600 }}>{pt.periodStart.slice(0, 10)}</span>
                            <span>
                              {pt.suppressed || pt.medianInr === null
                                ? `k-anon suppressed (n=${pt.sampleCount})`
                                : `${formatCompactInr(pt.medianInr)} (n=${pt.sampleCount})`}
                            </span>
                          </div>
                        ))}
                      </div>
                    ) : (
                      <div style={{ fontSize: '13px', color: 'var(--bk-muted)' }}>
                        No trend series points available for this district/category yet.
                      </div>
                    )}
                  </div>

                  {/* Area Heatmap Summary */}
                  <div
                    style={{
                      padding: '14px',
                      borderRadius: '12px',
                      background: 'var(--bk-surface-2)',
                      border: '1px solid var(--bk-border-soft)',
                    }}
                  >
                    <div
                      style={{
                        display: 'flex',
                        justifyContent: 'space-between',
                        alignItems: 'center',
                        gap: '8px',
                        marginBottom: '10px',
                      }}
                    >
                      <h2 style={{ margin: 0, fontSize: '15px' }}>{t('exploreHeatmapTitle')}</h2>
                      <select
                        className="sx-broker-select"
                        value={heatmapMetric}
                        onChange={(e) => setHeatmapMetric(e.target.value as HeatmapMetric)}
                        style={{ padding: '4px 8px', fontSize: '12px' }}
                      >
                        <option value="MEDIAN_PRICE">Median Price</option>
                        <option value="LISTING_DENSITY">Listing Density</option>
                        <option value="DEMAND_INDEX">Demand Index</option>
                      </select>
                    </div>

                    {heatmapResult ? (
                      <div style={{ display: 'flex', flexDirection: 'column', gap: '8px' }}>
                        <div style={{ fontSize: '12.5px', color: 'var(--bk-muted)' }}>
                          {heatmapResult.cells.length} active grid cells ·{' '}
                          {heatmapResult.suppressedCellCount} privacy-suppressed (k &lt;{' '}
                          {heatmapResult.kThreshold})
                        </div>
                        {heatmapResult.cells
                          .filter((c) => !c.suppressed)
                          .slice(0, 6)
                          .map((cell) => (
                            <div
                              key={cell.cellId}
                              style={{
                                display: 'flex',
                                justifyContent: 'space-between',
                                fontSize: '12.5px',
                                padding: '6px 8px',
                                borderRadius: '6px',
                                background: 'var(--bk-surface)',
                              }}
                            >
                              <code>{cell.cellId}</code>
                              <span>
                                {cell.medianInr !== null ? formatCompactInr(cell.medianInr) : cell.value ?? '—'} ·{' '}
                                {cell.sampleCount} ads
                              </span>
                            </div>
                          ))}
                        <Link
                          href={`/explore?mode=${selectedIntelCategory.modeKey}`}
                          className="sx-broker-btn"
                          style={{ marginTop: '4px' }}
                        >
                          Inspect Full Spatial Heatmap on /explore →
                        </Link>
                      </div>
                    ) : (
                      <div style={{ fontSize: '13px', color: 'var(--bk-muted)' }}>
                        Run valuation above to load spatial heatmap cells.
                      </div>
                    )}
                  </div>
                </div>
              </section>
            </>
          )}

          {/* ============================================================== */}
          {/* TAB 5: BROKER PLANS & PRIVILEGES                               */}
          {/* ============================================================== */}
          {activeTab === 'plans' && (
            <>
              <section className="sx-broker-card">
                <div style={{ marginBottom: '16px' }}>
                  <h1 style={{ margin: 0, fontSize: '21px' }}>Broker Plans &amp; Privileges</h1>
                  <p style={{ margin: '4px 0 0', fontSize: '13.5px', color: 'var(--bk-muted)' }}>
                    Every tier includes our <strong>0% Commission Exclusive 1-to-1 Lead Guarantee</strong> —
                    leads are never resold to multiple competing brokers.
                  </p>
                </div>

                <div
                  style={{
                    display: 'grid',
                    gridTemplateColumns: 'repeat(auto-fit, minmax(220px, 1fr))',
                    gap: '14px',
                    marginBottom: '20px',
                  }}
                >
                  {PRICING_TIERS.map((tier) => (
                    <article
                      key={tier.id}
                      style={{
                        padding: '18px 16px',
                        borderRadius: '12px',
                        background: tier.highlight ? 'var(--bk-accent-soft)' : 'var(--bk-surface-2)',
                        border: tier.highlight
                          ? '2px solid var(--bk-accent)'
                          : '1px solid var(--bk-border-soft)',
                        display: 'flex',
                        flexDirection: 'column',
                        justifyContent: 'space-between',
                        gap: '12px',
                      }}
                    >
                      <div>
                        <span
                          style={{
                            display: 'inline-block',
                            fontSize: '11px',
                            fontWeight: 800,
                            padding: '2px 8px',
                            borderRadius: '999px',
                            background: tier.highlight ? 'var(--bk-accent)' : 'var(--bk-surface)',
                            color: tier.highlight ? '#ffffff' : 'var(--bk-muted)',
                            marginBottom: '8px',
                          }}
                        >
                          {tier.badge}
                        </span>
                        <h2 style={{ margin: '0 0 4px', fontSize: '17px' }}>{tier.name}</h2>
                        <div style={{ display: 'flex', alignItems: 'baseline', gap: '4px', marginBottom: '12px' }}>
                          <span style={{ fontSize: '26px', fontWeight: 800 }}>{tier.priceLabel}</span>
                          <span style={{ fontSize: '12.5px', color: 'var(--bk-muted)' }}>{tier.period}</span>
                        </div>
                        <ul
                          style={{
                            margin: 0,
                            paddingLeft: '18px',
                            fontSize: '12.5px',
                            display: 'flex',
                            flexDirection: 'column',
                            gap: '6px',
                          }}
                        >
                          <li><strong>{tier.activeAds}</strong></li>
                          <li>{tier.boostCredits}</li>
                          <li>{tier.mcpQuota}</li>
                          <li>{tier.teamSeats}</li>
                          <li>{tier.importer}</li>
                          <li>{tier.crm}</li>
                          <li style={{ color: 'var(--bk-emerald)', fontWeight: 700 }}>{tier.commission}</li>
                        </ul>
                      </div>

                      <Link
                        href="/me#verification"
                        className={`sx-broker-btn ${tier.highlight ? 'sx-broker-btn-primary' : ''}`}
                        style={{ width: '100%' }}
                      >
                        {tier.highlight
                          ? 'Verify GST/RERA for 60 Days Free'
                          : tier.id === 'free'
                            ? 'Current Base Plan'
                            : `Choose ${tier.name}`}
                      </Link>
                    </article>
                  ))}
                </div>

                {/* Embedded Broker Referral Widget */}
                <div
                  style={{
                    padding: '18px',
                    borderRadius: '12px',
                    background: 'var(--bk-surface-2)',
                    border: '1px solid var(--bk-emerald)',
                    display: 'flex',
                    justifyContent: 'space-between',
                    alignItems: 'center',
                    flexWrap: 'wrap',
                    gap: '14px',
                  }}
                >
                  <div style={{ maxWidth: '600px' }}>
                    <div
                      style={{
                        fontSize: '11.5px',
                        fontWeight: 800,
                        textTransform: 'uppercase',
                        color: 'var(--bk-emerald)',
                      }}
                    >
                      Broker Referral Rewards
                    </div>
                    <h3 style={{ margin: '4px 0 6px', fontSize: '17px' }}>
                      {t('meReferralHeroTitle')}
                    </h3>
                    <p style={{ margin: '0 0 8px', fontSize: '13px', color: 'var(--bk-muted)' }}>
                      &ldquo;Join Sell-Ox as a Verified Broker — 60 days Pro free, 0% commission, exclusive 1-to-1 leads!&rdquo;
                    </p>
                    <div style={{ display: 'flex', gap: '12px', flexWrap: 'wrap', fontSize: '12.5px', fontWeight: 700 }}>
                      <span>
                        {t('meReferralYourCodeLabel')}: <code>{referrals?.referralCode ?? t('statusLoading')}</code>
                      </span>
                      <span>{t('meReferralVerifiedLabel')}: {referrals?.qualifiedReferralsCount ?? 0}</span>
                      <span>{t('meReferralFreeBoostCreditsLabel', { days: 5 })}: {referrals?.boostCreditsAvailable ?? 0}</span>
                    </div>
                  </div>
                  <button
                    type="button"
                    className="sx-broker-btn sx-broker-btn-primary"
                    onClick={() => void handleCopyBrokerReferral()}
                  >
                    {copiedReferral ? `✓ ${t('actionCopied')}` : `📋 ${t('meReferralShareInviteLink')}`}
                  </button>
                </div>
              </section>
            </>
          )}

          {/* ============================================================== */}
          {/* TAB 6: AI / MCP & API HUB                                      */}
          {/* ============================================================== */}
          {activeTab === 'ai' && (
            <section className="sx-broker-card">
              <div
                style={{
                  display: 'flex',
                  justifyContent: 'space-between',
                  alignItems: 'center',
                  flexWrap: 'wrap',
                  gap: '12px',
                  marginBottom: '16px',
                }}
              >
                <div>
                  <h1 style={{ margin: 0, fontSize: '21px' }}>AI / MCP &amp; Public API Hub</h1>
                  <p style={{ margin: '2px 0 0', fontSize: '13px', color: 'var(--bk-muted)' }}>
                    Connect AI copilots (Claude, Cursor, Gemini CLI) and agency ERP feeds to Sell-Ox.
                  </p>
                </div>
                <div style={{ display: 'flex', gap: '8px', flexWrap: 'wrap' }}>
                  <Link href="/me/ai" className="sx-broker-btn sx-broker-btn-primary">
                    {t('aiConnectAppBarTitle')} (/me/ai)
                  </Link>
                  <Link href="/inbox/agent-actions" className="sx-broker-btn">
                    {t('agentActionsAppBarTitle')} →
                  </Link>
                </div>
              </div>

              {loadingAiHub && !mcpStatus ? (
                <div style={{ padding: '24px', textAlign: 'center', color: 'var(--bk-muted)' }}>
                  {t('statusLoading')}
                </div>
              ) : (
                <>
                  <div className="sx-broker-kpi-grid" style={{ marginBottom: '18px' }}>
                    <div
                      style={{
                        padding: '14px',
                        borderRadius: '10px',
                        background: 'var(--bk-surface-2)',
                        border: '1px solid var(--bk-border-soft)',
                      }}
                    >
                      <div style={{ fontSize: '12px', color: 'var(--bk-muted)', fontWeight: 600 }}>
                        MCP Server Status
                      </div>
                      <div
                        style={{
                          fontSize: '20px',
                          fontWeight: 800,
                          margin: '4px 0',
                          color:
                            mcpStatus?.serverStatus === 'ONLINE'
                              ? 'var(--bk-emerald)'
                              : 'var(--bk-amber)',
                        }}
                      >
                        {mcpStatus?.serverStatus === 'ONLINE'
                          ? t('aiConnectServerOnline')
                          : mcpStatus?.serverStatus === 'OFFLINE'
                            ? t('aiConnectServerOffline')
                            : (mcpStatus?.serverStatus ?? 'READY')}
                      </div>
                      <div style={{ fontSize: '11.5px', color: 'var(--bk-muted)', wordBreak: 'break-all' }}>
                        {mcpStatus?.mcpEndpointUrl ?? 'https://onwaymarket.in/mcp'}
                      </div>
                    </div>

                    <div
                      style={{
                        padding: '14px',
                        borderRadius: '10px',
                        background: 'var(--bk-surface-2)',
                        border: '1px solid var(--bk-border-soft)',
                      }}
                    >
                      <div style={{ fontSize: '12px', color: 'var(--bk-muted)', fontWeight: 600 }}>
                        Daily MCP Call Quota ({mcpStatus?.quota.tier ?? (isDealer ? 'PRO' : 'FREE')})
                      </div>
                      <div style={{ fontSize: '20px', fontWeight: 800, margin: '4px 0' }}>
                        {(mcpStatus?.quota.dailyUsed ?? 0).toLocaleString('en-IN')} /{' '}
                        {(mcpStatus?.quota.dailyLimit ?? (isDealer ? 10_000 : 100)).toLocaleString('en-IN')}
                      </div>
                      <div style={{ fontSize: '12px', color: 'var(--bk-muted)' }}>
                        Broker Pro unlocks 10,000 calls/day
                      </div>
                    </div>

                    <div
                      style={{
                        padding: '14px',
                        borderRadius: '10px',
                        background: 'var(--bk-surface-2)',
                        border: '1px solid var(--bk-border-soft)',
                      }}
                    >
                      <div style={{ fontSize: '12px', color: 'var(--bk-muted)', fontWeight: 600 }}>
                        {t('oauthClientsTitle')}
                      </div>
                      <div style={{ fontSize: '20px', fontWeight: 800, margin: '4px 0' }}>
                        {mcpStatus?.activePatCount ?? 0} PAT · {mcpStatus?.connectedOauthClientsCount ?? 0} OAuth
                      </div>
                      <div style={{ fontSize: '12px', color: 'var(--bk-muted)' }}>
                        Writes: {mcpStatus?.writesEnabled ? 'Enabled (Approval-gated)' : 'Read-only'}
                      </div>
                    </div>
                  </div>

                  {/* Public API Keys Summary */}
                  <div>
                    <div
                      style={{
                        display: 'flex',
                        justifyContent: 'space-between',
                        alignItems: 'center',
                        marginBottom: '10px',
                      }}
                    >
                      <h2 style={{ margin: 0, fontSize: '16px' }}>Public REST API Keys</h2>
                      <Link href="/me/ai" style={{ fontSize: '13px', color: 'var(--bk-accent-strong)', fontWeight: 600 }}>
                        Issue / Rotate Keys →
                      </Link>
                    </div>

                    {publicKeys.length === 0 ? (
                      <div
                        style={{
                          padding: '16px',
                          borderRadius: '10px',
                          background: 'var(--bk-surface-2)',
                          fontSize: '13px',
                          color: 'var(--bk-muted)',
                        }}
                      >
                        No Public API keys provisioned yet. Create a sandbox or live key in{' '}
                        <Link href="/me/ai" style={{ color: 'var(--bk-accent-strong)', fontWeight: 600 }}>
                          /me/ai
                        </Link>{' '}
                        to sync listings with your agency website or ERP.
                      </div>
                    ) : (
                      <div className="sx-broker-table-wrap">
                        <table className="sx-broker-table">
                          <thead>
                            <tr>
                              <th>Key Name</th>
                              <th>Prefix</th>
                              <th>Tier</th>
                              <th>Scopes</th>
                              <th>Status</th>
                            </tr>
                          </thead>
                          <tbody>
                            {publicKeys.map((k) => (
                              <tr key={k.id}>
                                <td style={{ fontWeight: 600 }}>{k.name}</td>
                                <td><code>{k.keyPrefix}</code></td>
                                <td>{k.tier}</td>
                                <td style={{ fontSize: '12px' }}>{k.scopes.join(', ')}</td>
                                <td>
                                  <span
                                    style={{
                                      fontSize: '11.5px',
                                      fontWeight: 700,
                                      color:
                                        k.status === 'ACTIVE'
                                          ? 'var(--bk-emerald)'
                                          : 'var(--bk-danger)',
                                    }}
                                  >
                                    {k.status}
                                  </span>
                                </td>
                              </tr>
                            ))}
                          </tbody>
                        </table>
                      </div>
                    )}
                  </div>
                </>
              )}
            </section>
          )}
        </div>
      </div>
    </div>
  );
}
