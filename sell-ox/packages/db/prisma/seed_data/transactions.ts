import type {
  AlertFrequency,
  ConversationStatus,
  DealStage,
  MessageType,
  ReportReason,
  ReportStatus,
  RiskLevel,
  RiskSignalType,
} from '@prisma/client';
import { LISTING_BY_ID, SEED_DUPLICATE_PHASH_LISTING_PAIRS, SEED_LISTINGS, type SeedListingDef } from './listings.js';
import { LOCALITY_BY_SLUG, createMulberry32, seedUuid } from './localities.js';
import { SEED_USERS, USER_BY_SLUG } from './users.js';

/**
 * Deterministic transactional seed data (P0-DB-04, 03 §9): ~24 conversations + messages,
 * watches, saved searches, price history, reports and risk signals.
 * Timestamps are expressed as offsets (minutes/days ago) relative to the seed run clock.
 */

export interface SeedMessageDef {
  readonly id: string;
  readonly conversationId: string;
  readonly senderId: string | null;
  readonly type: MessageType;
  readonly body: string;
  readonly riskFlags: readonly string[];
  readonly minutesAgo: number;
}

export interface SeedConversationDef {
  readonly id: string;
  readonly listingId: string;
  readonly buyerId: string;
  readonly sellerId: string;
  readonly status: ConversationStatus;
  readonly dealStage: DealStage;
  readonly phoneRevealedToBuyer: boolean;
  readonly messages: readonly SeedMessageDef[];
  readonly buyerUnread: number;
  readonly sellerUnread: number;
}

export interface SeedWatchDef {
  readonly userId: string;
  readonly listingId: string;
  readonly priceAtWatchInr: number;
  readonly daysAgo: number;
}

export interface SeedSavedSearchDef {
  readonly id: string;
  readonly userId: string;
  readonly name: string;
  readonly modeKey: string;
  readonly categoryId: string | null;
  readonly queryText: string | null;
  readonly filtersJson: Readonly<Record<string, string | number>>;
  readonly centerLat: number;
  readonly centerLng: number;
  readonly radiusM: number;
  readonly alertFrequency: AlertFrequency;
}

export interface SeedPriceHistoryDef {
  readonly id: string;
  readonly listingId: string;
  readonly oldPriceInr: number;
  readonly newPriceInr: number;
  readonly changedById: string;
  readonly daysAgo: number;
}

export interface SeedReportDef {
  readonly id: string;
  readonly reporterId: string;
  readonly targetListingId: string;
  readonly reason: ReportReason;
  readonly details: string;
  readonly status: ReportStatus;
}

export interface SeedRiskSignalDef {
  readonly id: string;
  readonly listingId: string;
  readonly userId: string;
  readonly signalType: RiskSignalType;
  readonly riskLevel: RiskLevel;
  readonly score: number;
  readonly details: Readonly<Record<string, string | number>>;
}

const rng = createMulberry32(0x7a11_0c05);

const regularUsers = SEED_USERS.filter((u) => u.role === 'USER');
const tradable = SEED_LISTINGS.filter((l) => l.status === 'ACTIVE' || l.status === 'RESERVED' || l.status === 'SOLD');

const EN_SCRIPT: ReadonlyArray<readonly [boolean, string]> = [
  [true, 'Hi, is this still available?'],
  [false, 'Yes, it is available. When would you like to see it?'],
  [true, 'Can you do a little lower on the price?'],
  [false, 'I can reduce a bit for a quick deal.'],
  [true, 'Great, I can visit this weekend near a public place.'],
  [false, 'Sure, we can meet at a safe meet spot nearby.'],
];
const ML_SCRIPT: ReadonlyArray<readonly [boolean, string]> = [
  [true, 'ഹായ്, ഇത് ഇപ്പോഴും ലഭ്യമാണോ?'],
  [false, 'അതെ, ലഭ്യമാണ്. എപ്പോൾ കാണാൻ വരും?'],
  [true, 'വില കുറച്ച് കുറയ്ക്കാമോ?'],
  [false, 'പെട്ടെന്ന് എടുക്കുന്നെങ്കിൽ കുറയ്ക്കാം.'],
];

const STAGES: readonly DealStage[] = ['ENQUIRY', 'NEGOTIATING', 'NEGOTIATING', 'AGREED', 'VISIT_SCHEDULED', 'COMPLETED', 'ENQUIRY', 'CANCELLED'];

function buildConversations(): SeedConversationDef[] {
  const out: SeedConversationDef[] = [];
  const used = new Set<string>();
  const step = Math.floor(tradable.length / 24);
  for (let n = 0; n < 24; n += 1) {
    let listing: SeedListingDef | undefined = tradable[(n * step + 5) % tradable.length];
    if (!listing) continue;
    // Never reuse a listing so (listing, buyer) pairs stay unique and independent.
    let probe = 0;
    while (listing && used.has(listing.id) && probe < tradable.length) {
      probe += 1;
      listing = tradable[(n * step + 5 + probe) % tradable.length];
    }
    if (!listing) continue;
    used.add(listing.id);
    const sellerId = listing.sellerId;
    const buyer = regularUsers.filter((u) => u.id !== sellerId)[(n * 3) % (regularUsers.length - 1)];
    if (!buyer) continue;
    const seller = SEED_USERS.find((u) => u.id === sellerId);
    const script = (seller?.language === 'ml' || buyer.language === 'ml') && n % 2 === 0 ? ML_SCRIPT : EN_SCRIPT;
    const convId = seedUuid(`conversation:${String(n + 1).padStart(2, '0')}`);
    const length = 2 + (n % (script.length - 1));
    const messages: SeedMessageDef[] = [];
    for (let m = 0; m < length; m += 1) {
      const [fromBuyer, body] = script[m] as readonly [boolean, string];
      const flags: string[] = [];
      let text = body;
      if (n === 7 && m === length - 1) {
        text = 'Please pay advance via UPI QR to hold it.';
        flags.push('CHAT_ADVANCE_PAYMENT');
      }
      messages.push({
        id: seedUuid(`message:${String(n + 1).padStart(2, '0')}:${String(m)}`),
        conversationId: convId,
        senderId: fromBuyer ? buyer.id : sellerId,
        type: 'TEXT',
        body: text,
        riskFlags: flags,
        minutesAgo: (length - m) * 35 + n * 90,
      });
    }
    const stage = STAGES[n % STAGES.length] ?? 'ENQUIRY';
    const last = messages[messages.length - 1];
    out.push({
      id: convId,
      listingId: listing.id,
      buyerId: buyer.id,
      sellerId,
      status: 'OPEN',
      dealStage: stage,
      phoneRevealedToBuyer: stage === 'AGREED' || stage === 'VISIT_SCHEDULED' || stage === 'COMPLETED',
      messages,
      buyerUnread: last && last.senderId === sellerId ? 1 : 0,
      sellerUnread: last && last.senderId === buyer.id ? 1 : 0,
    });
  }
  return out;
}

function buildWatches(): SeedWatchDef[] {
  const seen = new Set<string>();
  const out: SeedWatchDef[] = [];
  for (let n = 0; out.length < 48 && n < 400; n += 1) {
    const listing = SEED_LISTINGS[Math.floor(rng() * SEED_LISTINGS.length)];
    const user = regularUsers[Math.floor(rng() * regularUsers.length)];
    if (!listing || !user || listing.sellerId === user.id || listing.status !== 'ACTIVE') continue;
    const key = `${user.id}:${listing.id}`;
    if (seen.has(key)) continue;
    seen.add(key);
    out.push({ userId: user.id, listingId: listing.id, priceAtWatchInr: Math.round(listing.priceInr * 1.04), daysAgo: 1 + Math.floor(rng() * 10) });
  }
  return out;
}

function buildSavedSearches(): SeedSavedSearchDef[] {
  const specs: ReadonlyArray<{
    slug: string;
    name: string;
    mode: string;
    cat: string | null;
    q: string | null;
    max: number | null;
    loc: string;
    radius: number;
    freq: AlertFrequency;
  }> = [
    { slug: 'anjali', name: '2BHK near Technopark', mode: 'real_estate', cat: 'real_estate.apartment', q: '2BHK', max: 9000000, loc: 'technopark-phase-1', radius: 5000, freq: 'INSTANT' },
    { slug: 'rahul', name: 'Used scooters under 80k', mode: 'motors', cat: 'motors.scooter', q: null, max: 80000, loc: 'kazhakkoottam', radius: 8000, freq: 'DAILY' },
    { slug: 'lakshmi', name: 'Plots in Sreekaryam', mode: 'real_estate', cat: 'real_estate.land', q: 'plot', max: 6000000, loc: 'sreekaryam', radius: 4000, freq: 'INSTANT' },
    { slug: 'meera', name: 'Laptops under 40k', mode: 'gadgets', cat: 'gadgets.laptop', q: 'laptop', max: 40000, loc: 'kulathoor', radius: 10000, freq: 'WEEKLY' },
    { slug: 'arun', name: 'Fridge or washing machine', mode: 'appliances', cat: null, q: 'fridge', max: 25000, loc: 'technopark-phase-3', radius: 6000, freq: 'INSTANT' },
    { slug: 'deepak', name: 'Sofa sets', mode: 'furniture', cat: 'furniture.sofa', q: 'sofa', max: 30000, loc: 'ulloor', radius: 7000, freq: 'DAILY' },
    { slug: 'divya', name: 'Cars under 8 lakh', mode: 'motors', cat: 'motors.car', q: null, max: 800000, loc: 'technopark-phase-2', radius: 12000, freq: 'INSTANT' },
    { slug: 'kavya', name: 'Anything near Thampanoor', mode: 'all', cat: null, q: null, max: null, loc: 'thampanoor', radius: 3000, freq: 'OFF' },
  ];
  const out: SeedSavedSearchDef[] = [];
  for (const s of specs) {
    const user = USER_BY_SLUG.get(s.slug);
    const loc = LOCALITY_BY_SLUG.get(s.loc);
    if (!user || !loc) throw new Error(`saved search spec refs missing: ${s.slug}/${s.loc}`);
    const catId = s.cat ? SEED_LISTINGS.find((l) => l.categoryKey === s.cat)?.categoryId ?? null : null;
    const filters: Record<string, string | number> = {};
    if (s.cat) filters.categoryKey = s.cat;
    if (s.max !== null) filters.priceMax = s.max;
    out.push({
      id: seedUuid(`saved_search:${s.slug}`),
      userId: user.id,
      name: s.name,
      modeKey: s.mode,
      categoryId: catId,
      queryText: s.q,
      filtersJson: filters,
      centerLat: loc.lat,
      centerLng: loc.lng,
      radiusM: s.radius,
      alertFrequency: s.freq,
    });
  }
  return out;
}

function buildPriceHistory(): SeedPriceHistoryDef[] {
  const out: SeedPriceHistoryDef[] = [];
  const candidates = SEED_LISTINGS.filter((l) => l.status === 'ACTIVE' && l.priceInr > 0);
  for (let i = 0; i < 30; i += 1) {
    const l = candidates[(i * 11 + 3) % candidates.length];
    if (!l) continue;
    const old = Math.round((l.priceInr * (1.06 + (i % 4) * 0.03)) / 100) * 100;
    out.push({
      id: seedUuid(`price_history:${String(i + 1).padStart(2, '0')}`),
      listingId: l.id,
      oldPriceInr: old,
      newPriceInr: l.priceInr,
      changedById: l.sellerId,
      daysAgo: 1 + (i % 7),
    });
  }
  return out;
}

function buildReports(): SeedReportDef[] {
  const reasons: ReadonlyArray<readonly [ReportReason, ReportStatus, string]> = [
    ['SCAM', 'OPEN', 'Seller asked for advance payment before showing the item.'],
    ['MISLEADING', 'OPEN', 'Photos do not match the description.'],
    ['ALREADY_SOLD', 'IN_REVIEW', 'Seller confirmed it was sold last week.'],
    ['DUPLICATE', 'OPEN', 'Same photos used on another account.'],
    ['WRONG_CATEGORY', 'DISMISSED', 'Listed under the wrong category.'],
  ];
  const out: SeedReportDef[] = [];
  reasons.forEach(([reason, status, details], i) => {
    const listing = SEED_LISTINGS.filter((l) => l.status === 'ACTIVE')[(i * 23 + 9) % 200];
    const reporter = regularUsers.find((u) => listing && u.id !== listing.sellerId && u.slug !== 'rohan');
    if (!listing || !reporter) return;
    out.push({ id: seedUuid(`report:${String(i + 1)}`), reporterId: reporter.id, targetListingId: listing.id, reason, details, status });
  });
  return out;
}

function buildRiskSignals(): SeedRiskSignalDef[] {
  const out: SeedRiskSignalDef[] = [];
  SEED_DUPLICATE_PHASH_LISTING_PAIRS.forEach(([original, duplicate], i) => {
    const dup = LISTING_BY_ID.get(duplicate);
    if (!dup) return;
    out.push({
      id: seedUuid(`risk_signal:dup_photo:${String(i + 1)}`),
      listingId: dup.id,
      userId: dup.sellerId,
      signalType: 'DUPLICATE_PHOTO',
      riskLevel: 'HIGH',
      score: 70 + i * 5,
      details: { matchedListingId: original, hammingDistance: 0 },
    });
  });
  const anomaly = SEED_LISTINGS.find((l) => l.status === 'ACTIVE' && l.priceVerdict === 'HIGH');
  if (anomaly) {
    out.push({
      id: seedUuid('risk_signal:price_anomaly:1'),
      listingId: anomaly.id,
      userId: anomaly.sellerId,
      signalType: 'PRICE_ANOMALY',
      riskLevel: 'MEDIUM',
      score: 45,
      details: { reason: 'price_above_p75_by_40pct' },
    });
  }
  const chat = buildConversations().find((c) => c.messages.some((m) => m.riskFlags.length > 0));
  if (chat) {
    out.push({
      id: seedUuid('risk_signal:chat_advance:1'),
      listingId: chat.listingId,
      userId: chat.sellerId,
      signalType: 'CHAT_ADVANCE_PAYMENT',
      riskLevel: 'MEDIUM',
      score: 55,
      details: { conversationId: chat.id },
    });
  }
  return out;
}

export const SEED_CONVERSATIONS: readonly SeedConversationDef[] = buildConversations();
export const SEED_WATCHES: readonly SeedWatchDef[] = buildWatches();
export const SEED_SAVED_SEARCHES: readonly SeedSavedSearchDef[] = buildSavedSearches();
export const SEED_PRICE_HISTORY: readonly SeedPriceHistoryDef[] = buildPriceHistory();
export const SEED_REPORTS: readonly SeedReportDef[] = buildReports();
export const SEED_RISK_SIGNALS: readonly SeedRiskSignalDef[] = buildRiskSignals();
