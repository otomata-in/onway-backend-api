import { randomBytes, randomUUID } from 'node:crypto';
import { lookup } from 'node:dns/promises';
import { type DealerCatalogSource, Prisma, type PrismaClient } from '@sellox/db';
import { ApiHttpError } from '../../plugins/error-handler.js';
import {
  type NormalizedVehicleRecord,
  PARTNER_SYNC_USER_AGENT,
  assertAllowedFirstPartyCatalogUrl,
  computeVehicleHash,
  extractVehiclesFromJsonLdHtml,
  isAllowedByRobotsTxt,
  isPrivateOrLoopbackHost,
  normalizeGoogleSheetCsvUrl,
  parseVehicleCsv,
  parseWhatsappCarBroadcast,
} from './catalogIngestion.js';
import { getKeralaDistrictCenter } from './overpassDiscovery.js';

/** How often the API looks for sources whose own sync interval has passed. */
export const CATALOG_SYNC_SWEEP_MS = 10 * 60_000;
const FETCH_TIMEOUT_MS = 20_000;
const MAX_REDIRECTS = 5;
const MAX_FEED_BYTES = 5_000_000;
const AUTO_SYNC_SOURCE_TYPES = ['GOOGLE_SHEET', 'CSV', 'OWN_WEBSITE_FEED'] as const;

const DEFAULT_MOTORS_CATEGORY_ID = '00000000-0000-4000-8000-000000000099';

function generateListingPublicCode(): string {
  return `SX-${randomBytes(3).toString('hex').toUpperCase()}`;
}

function buildVehicleAttributes(item: NormalizedVehicleRecord): Record<string, unknown> {
  return {
    ...(item.brand ? { brand: item.brand } : {}),
    ...(item.model ? { model: item.model } : {}),
    ...(item.variant ? { variant: item.variant } : {}),
    ...(item.year !== null ? { year: item.year } : {}),
    ...(item.fuelType ? { fuel_type: item.fuelType } : {}),
    ...(item.transmission ? { transmission: item.transmission } : {}),
    ...(item.odometerKm !== null ? { km_driven: item.odometerKm } : {}),
    ...(item.owners !== null ? { owners: item.owners } : {}),
    ...(item.registrationCode ? { registration_code: item.registrationCode } : {}),
    external_sku: item.externalSku,
    ...(item.imageUrls && item.imageUrls.length > 0 ? { image_urls: item.imageUrls } : {}),
  };
}

function parseJsonFeedPayload(payload: unknown): NormalizedVehicleRecord[] {
  const rawList = Array.isArray(payload)
    ? payload
    : typeof payload === 'object' && payload !== null
      ? Array.isArray((payload as Record<string, unknown>).vehicles)
        ? ((payload as Record<string, unknown>).vehicles as unknown[])
        : Array.isArray((payload as Record<string, unknown>).items)
          ? ((payload as Record<string, unknown>).items as unknown[])
          : []
      : [];

  const records: NormalizedVehicleRecord[] = [];
  for (let i = 0; i < rawList.length; i++) {
    const entry = rawList[i];
    if (typeof entry !== 'object' || entry === null) continue;
    const rec = entry as Record<string, unknown>;
    const title = typeof rec.title === 'string' ? rec.title.trim() : typeof rec.name === 'string' ? rec.name.trim() : '';
    const externalSku =
      typeof rec.externalSku === 'string' && rec.externalSku.trim()
        ? rec.externalSku.trim()
        : typeof rec.sku === 'string' && rec.sku.trim()
          ? rec.sku.trim()
          : `feed-${i + 1}`;
    if (!title) continue;
    const statusRaw = typeof rec.status === 'string' ? rec.status.toUpperCase() : 'ACTIVE';
    records.push({
      externalSku,
      title,
      brand: typeof rec.brand === 'string' ? rec.brand : null,
      model: typeof rec.model === 'string' ? rec.model : null,
      variant: typeof rec.variant === 'string' ? rec.variant : null,
      year: typeof rec.year === 'number' ? rec.year : null,
      fuelType: typeof rec.fuelType === 'string' ? rec.fuelType : null,
      transmission: typeof rec.transmission === 'string' ? rec.transmission : null,
      odometerKm: typeof rec.odometerKm === 'number' ? rec.odometerKm : null,
      owners: typeof rec.owners === 'number' ? rec.owners : null,
      registrationCode: typeof rec.registrationCode === 'string' ? rec.registrationCode : null,
      priceInr: typeof rec.priceInr === 'number' ? Math.max(0, Math.round(rec.priceInr)) : 0,
      locality: typeof rec.locality === 'string' ? rec.locality : null,
      status: statusRaw === 'SOLD' ? 'SOLD' : 'ACTIVE',
      description: typeof rec.description === 'string' && rec.description.trim() ? rec.description.trim() : title,
    });
  }
  return records;
}

export type HostResolver = (hostname: string) => Promise<readonly string[]>;

export const resolveHostAddresses: HostResolver = async (hostname) =>
  (await lookup(hostname, { all: true })).map((entry) => entry.address);

/**
 * Wraps `fetch` so that every hop, including redirects, must be an allowed public host.
 * Without this a dealer link could redirect the server to its own private services.
 */
export function createGuardedCatalogFetch(
  fetchImpl: typeof fetch,
  resolveHost?: HostResolver,
): typeof fetch {
  return async (input, init) => {
    let url = new URL(input instanceof Request ? input.url : input);
    const isSheet = url.hostname === 'docs.google.com';
    const signal = AbortSignal.timeout(FETCH_TIMEOUT_MS);
    for (let hop = 0; hop <= MAX_REDIRECTS; hop++) {
      assertAllowedFirstPartyCatalogUrl(url.toString(), isSheet ? 'GOOGLE_SHEET' : undefined);
      if (resolveHost) {
        const addresses = await resolveHost(url.hostname.replace(/^\[|\]$/g, ''));
        if (addresses.length === 0 || addresses.some(isPrivateOrLoopbackHost)) {
          throw new ApiHttpError('VALIDATION_ERROR', 'Catalog link does not point to a public host', {
            statusCode: 400,
          });
        }
      }
      const resp = await fetchImpl(url, { ...init, redirect: 'manual', signal });
      const location =
        resp.status >= 300 && resp.status < 400 ? resp.headers.get('location') : null;
      if (!location) return resp;
      await resp.body?.cancel();
      url = new URL(location, url);
    }
    throw new ApiHttpError('UPSTREAM_UNAVAILABLE', 'Catalog link redirects too many times');
  };
}

async function readCappedText(resp: Response): Promise<string> {
  if (!resp.body) return resp.text();
  const chunks: Uint8Array[] = [];
  let size = 0;
  const reader = resp.body.getReader();
  for (;;) {
    const { done, value } = await reader.read();
    if (done) break;
    size += value.byteLength;
    if (size > MAX_FEED_BYTES) {
      await reader.cancel();
      throw new ApiHttpError('VALIDATION_ERROR', 'Catalog feed is larger than 5 MB', {
        statusCode: 400,
      });
    }
    chunks.push(value);
  }
  return new TextDecoder().decode(Buffer.concat(chunks));
}

interface SavedSyncSettings {
  readonly publishImmediately: boolean;
  readonly district: string;
}

/** The choices from the dealer's last successful sync, reused by scheduled syncs. */
function savedSettings(source: DealerCatalogSource): SavedSyncSettings | null {
  const summary = source.lastSyncSummary as { settings?: Partial<SavedSyncSettings> } | null;
  const settings = summary?.settings;
  return typeof settings?.publishImmediately === 'boolean' && typeof settings.district === 'string'
    ? { publishImmediately: settings.publishImmediately, district: settings.district }
    : null;
}

function withSavedSettings(
  source: DealerCatalogSource,
  summary: Record<string, string>,
): Prisma.InputJsonObject {
  const settings = savedSettings(source);
  return settings ? { ...summary, settings: { ...settings } } : summary;
}

export interface CatalogSyncInput extends SavedSyncSettings {
  readonly csvText?: string | undefined;
  readonly whatsappText?: string | undefined;
  readonly items?: readonly PushedVehicleItem[] | undefined;
}

export interface PushedVehicleItem {
  readonly externalSku: string;
  readonly title: string;
  readonly brand?: string | null | undefined;
  readonly model?: string | null | undefined;
  readonly variant?: string | null | undefined;
  readonly year?: number | null | undefined;
  readonly fuelType?: string | null | undefined;
  readonly transmission?: string | null | undefined;
  readonly odometerKm?: number | null | undefined;
  readonly owners?: number | null | undefined;
  readonly registrationCode?: string | null | undefined;
  readonly priceInr: number;
  readonly locality?: string | null | undefined;
  readonly status: 'ACTIVE' | 'SOLD';
  readonly description?: string | undefined;
  readonly imageUrls?: readonly string[] | undefined;
}

export interface CatalogSyncSummary {
  readonly parsedCount: number;
  readonly createdCount: number;
  readonly updatedCount: number;
  readonly unchangedCount: number;
  readonly markedSoldCount: number;
  readonly activeCarsCount: number;
}

/** Reads a dealer catalog, diffs it against its listings and applies the changes. */
export async function executeCatalogSync({
  prisma,
  fetchImpl,
  now,
  source,
  input,
  actorUserId,
}: {
  readonly prisma: PrismaClient;
  readonly fetchImpl: typeof fetch;
  readonly now: () => Date;
  readonly source: DealerCatalogSource;
  readonly input: CatalogSyncInput;
  readonly actorUserId: string;
}): Promise<CatalogSyncSummary> {
  const { csvText, whatsappText, items: pushedItems, publishImmediately, district } = input;
  let fetchedFromUrl = false;
  let parsedItems: NormalizedVehicleRecord[] = [];

  if (source.sourceType === 'GOOGLE_SHEET') {
    if (typeof csvText === 'string' && csvText.trim().length > 0) {
      parsedItems = parseVehicleCsv(csvText);
    } else {
      if (!source.sourceUrl) {
        throw new ApiHttpError('VALIDATION_ERROR', 'GOOGLE_SHEET source requires sourceUrl', {
          statusCode: 400,
        });
      }
      assertAllowedFirstPartyCatalogUrl(source.sourceUrl, 'GOOGLE_SHEET');
      const csvUrl = normalizeGoogleSheetCsvUrl(source.sourceUrl);
      const resp = await fetchImpl(csvUrl, {
        method: 'GET',
        headers: { 'User-Agent': PARTNER_SYNC_USER_AGENT, Accept: 'text/csv,text/plain' },
      });
      if (!resp.ok) {
        throw new ApiHttpError(
          'UPSTREAM_UNAVAILABLE',
          `Failed to fetch Google Sheet CSV (HTTP ${resp.status})`,
        );
      }
      fetchedFromUrl = true;
      parsedItems = parseVehicleCsv(await readCappedText(resp));
    }
  } else if (source.sourceType === 'CSV') {
    if (typeof csvText === 'string' && csvText.trim().length > 0) {
      parsedItems = parseVehicleCsv(csvText);
    } else if (source.sourceUrl) {
      assertAllowedFirstPartyCatalogUrl(source.sourceUrl, 'CSV');
      const resp = await fetchImpl(source.sourceUrl, {
        method: 'GET',
        headers: { 'User-Agent': PARTNER_SYNC_USER_AGENT, Accept: 'text/csv,text/plain' },
      });
      if (!resp.ok) {
        throw new ApiHttpError(
          'UPSTREAM_UNAVAILABLE',
          `Failed to fetch CSV feed (HTTP ${resp.status})`,
        );
      }
      fetchedFromUrl = true;
      parsedItems = parseVehicleCsv(await readCappedText(resp));
    } else {
      throw new ApiHttpError('VALIDATION_ERROR', 'csvText or sourceUrl is required for CSV sync', {
        statusCode: 400,
      });
    }
  } else if (source.sourceType === 'WHATSAPP_BATCH') {
    if (!whatsappText || !whatsappText.trim()) {
      throw new ApiHttpError(
        'VALIDATION_ERROR',
        'whatsappText is required for WHATSAPP_BATCH sync',
        { statusCode: 400 },
      );
    }
    parsedItems = parseWhatsappCarBroadcast(whatsappText);
  } else if (source.sourceType === 'OWN_WEBSITE_FEED') {
    if (!source.sourceUrl) {
      throw new ApiHttpError(
        'VALIDATION_ERROR',
        'OWN_WEBSITE_FEED source requires sourceUrl',
        { statusCode: 400 },
      );
    }
    assertAllowedFirstPartyCatalogUrl(source.sourceUrl, 'OWN_WEBSITE_FEED');
    const robotsAllowed = await isAllowedByRobotsTxt(source.sourceUrl, fetchImpl);
    if (!robotsAllowed) {
      await prisma.dealerCatalogSource.update({
        where: { id: source.id },
        data: {
          lastSyncedAt: now(),
          lastSyncStatus: 'BLOCKED_BY_ROBOTS',
          lastSyncSummary: withSavedSettings(source, { reason: 'Disallowed by robots.txt' }),
        },
      });
      throw new ApiHttpError(
        'FORBIDDEN',
        'Dealer website robots.txt disallows automated catalog sync for this URL.',
      );
    }
    const resp = await fetchImpl(source.sourceUrl, {
      method: 'GET',
      headers: {
        'User-Agent': PARTNER_SYNC_USER_AGENT,
        Accept: 'application/json,text/html',
      },
    });
    if (!resp.ok) {
      throw new ApiHttpError(
        'UPSTREAM_UNAVAILABLE',
        `Failed to fetch dealer website feed (HTTP ${resp.status})`,
      );
    }
    const contentType = resp.headers.get('content-type') ?? '';
    const bodyText = await readCappedText(resp);
    fetchedFromUrl = true;
    if (
      contentType.includes('application/json') ||
      bodyText.trim().startsWith('{') ||
      bodyText.trim().startsWith('[')
    ) {
      parsedItems = parseJsonFeedPayload(JSON.parse(bodyText));
    } else {
      parsedItems = extractVehiclesFromJsonLdHtml(bodyText, source.sourceUrl);
    }
  } else if (source.sourceType === 'API_PUSH') {
    if (!pushedItems) {
      throw new ApiHttpError('VALIDATION_ERROR', 'items array is required for API_PUSH sync', {
        statusCode: 400,
      });
    }
    parsedItems = pushedItems.map((item) => ({
      externalSku: item.externalSku,
      title: item.title,
      brand: item.brand ?? null,
      model: item.model ?? null,
      variant: item.variant ?? null,
      year: item.year ?? null,
      fuelType: item.fuelType ?? null,
      transmission: item.transmission ?? null,
      odometerKm: item.odometerKm ?? null,
      owners: item.owners ?? null,
      registrationCode: item.registrationCode ?? null,
      priceInr: item.priceInr,
      locality: item.locality ?? null,
      status: item.status,
      description: item.description ?? item.title,
      ...(item.imageUrls ? { imageUrls: item.imageUrls } : {}),
    }));
  }

  // An emptied, moved or misread feed must not mark the dealer's whole stock as sold.
  if (fetchedFromUrl && parsedItems.length === 0) {
    throw new ApiHttpError(
      'VALIDATION_ERROR',
      'No vehicles were found at the catalog link, so nothing was changed. Check that the link is public and has a header row.',
      { statusCode: 400 },
    );
  }

  const syncedAt = now();
  const existingMaps = await prisma.dealerCatalogItemMap.findMany({
    where: { sourceId: source.id },
  });
  const existingBySku = new Map(existingMaps.map((m) => [m.externalSku, m]));
  const seenSkus = new Set<string>();

  const categoryRow =
    typeof prisma.category?.findFirst === 'function'
      ? await prisma.category.findFirst({
          where: { key: { in: ['motors.cars', 'motors.car'] } },
          select: { id: true, key: true },
        })
      : null;
  const categoryId = categoryRow?.id ?? DEFAULT_MOTORS_CATEGORY_ID;
  const coords = getKeralaDistrictCenter(district);

  let createdCount = 0;
  let updatedCount = 0;
  let unchangedCount = 0;
  let markedSoldCount = 0;

  for (const item of parsedItems) {
    seenSkus.add(item.externalSku);
    const nextHash = computeVehicleHash(item);
    const existingMap = existingBySku.get(item.externalSku);
    const attributes = buildVehicleAttributes(item);

    if (!existingMap) {
      if (item.status === 'SOLD') {
        unchangedCount++;
        continue;
      }

      const listingId = randomUUID();
      const publicCode = generateListingPublicCode();
      const listingStatus = publishImmediately ? 'ACTIVE' : 'DRAFT';
      const publishedAt = publishImmediately ? syncedAt : null;
      const localityName = item.locality ?? district;

      await prisma.$executeRaw(Prisma.sql`
        INSERT INTO public.listings (
          id, public_code, seller_id, mode_key, category_id, category_key,
          locality_name, district, listing_type, status,
          title, description, language, price_inr, negotiable, open_to_exchange,
          condition, attributes, location, public_location, location_precision,
          public_lat, public_lng, fuzz_epoch, relist_count, version,
          published_at, created_at, updated_at
        ) VALUES (
          ${listingId}::uuid,
          ${publicCode},
          ${source.dealerUserId}::uuid,
          'motors',
          ${categoryId}::uuid,
          'motors.cars',
          ${localityName},
          ${district},
          'SALE'::"ListingType",
          ${listingStatus}::"ListingStatus",
          ${item.title},
          ${item.description},
          'en'::"Language",
          ${item.priceInr},
          true,
          false,
          'GOOD'::"ItemCondition",
          ${JSON.stringify(attributes)}::jsonb,
          ST_SetSRID(ST_MakePoint(${coords.lng}::double precision, ${coords.lat}::double precision), 4326)::geography,
          ST_SetSRID(ST_MakePoint(${coords.lng}::double precision, ${coords.lat}::double precision), 4326)::geography,
          'APPROXIMATE'::"LocationPrecision",
          ${coords.lat},
          ${coords.lng},
          0,
          0,
          1,
          ${publishedAt},
          ${syncedAt},
          ${syncedAt}
        )
      `);

      await prisma.dealerCatalogItemMap.create({
        data: {
          sourceId: source.id,
          externalSku: item.externalSku,
          listingId,
          lastHash: nextHash,
          status: 'ACTIVE',
        },
      });
      createdCount++;
    } else if (item.status === 'SOLD') {
      if (existingMap.status !== 'SOLD') {
        await prisma.listing.update({
          where: { id: existingMap.listingId },
          data: { status: 'SOLD', soldAt: syncedAt },
        });
        await prisma.dealerCatalogItemMap.update({
          where: { id: existingMap.id },
          data: { status: 'SOLD', lastHash: nextHash },
        });
        markedSoldCount++;
      } else {
        unchangedCount++;
      }
    } else if (existingMap.lastHash !== nextHash || existingMap.status === 'SOLD') {
      const currentListing = await prisma.listing.findUnique({
        where: { id: existingMap.listingId },
        select: { id: true, priceInr: true, status: true },
      });

      await prisma.listing.update({
        where: { id: existingMap.listingId },
        data: {
          title: item.title,
          description: item.description,
          priceInr: item.priceInr,
          localityName: item.locality ?? district,
          attributes: attributes as Prisma.InputJsonValue,
          ...(existingMap.status === 'SOLD'
            ? { status: publishImmediately ? 'ACTIVE' : 'DRAFT', soldAt: null }
            : {}),
        },
      });

      if (currentListing && currentListing.priceInr !== item.priceInr) {
        await prisma.listingPriceHistory.create({
          data: {
            listingId: existingMap.listingId,
            oldPriceInr: currentListing.priceInr,
            newPriceInr: item.priceInr,
            changedById: actorUserId,
            source: 'IMPORT',
          },
        });
      }

      await prisma.dealerCatalogItemMap.update({
        where: { id: existingMap.id },
        data: { lastHash: nextHash, status: 'ACTIVE' },
      });
      updatedCount++;
    } else {
      unchangedCount++;
    }
  }

  // Auto-sold reconciliation: mark previously active SKUs missing from this sync as SOLD
  for (const existingMap of existingMaps) {
    if (existingMap.status !== 'SOLD' && !seenSkus.has(existingMap.externalSku)) {
      await prisma.listing.update({
        where: { id: existingMap.listingId },
        data: { status: 'SOLD', soldAt: syncedAt },
      });
      await prisma.dealerCatalogItemMap.update({
        where: { id: existingMap.id },
        data: { status: 'SOLD' },
      });
      markedSoldCount++;
    }
  }

  const activeCarsCount = await prisma.dealerCatalogItemMap.count({
    where: { sourceId: source.id, status: 'ACTIVE' },
  });

  const summary = {
    parsedCount: parsedItems.length,
    createdCount,
    updatedCount,
    unchangedCount,
    markedSoldCount,
    activeCarsCount,
  };

  await prisma.dealerCatalogSource.update({
    where: { id: source.id },
    data: {
      lastSyncedAt: syncedAt,
      lastSyncStatus: 'SUCCESS',
      lastSyncSummary: { ...summary, settings: { publishImmediately, district } },
      activeCarsCount,
    },
  });

  return summary;
}

/**
 * Syncs every enabled link-based source whose interval has passed. A source only joins once its
 * dealer has synced it successfully by hand, and the same publish/draft choice is reused.
 */
export async function runDueCatalogSyncs({
  prisma,
  fetchImpl,
  now,
  log,
}: {
  readonly prisma: PrismaClient;
  readonly fetchImpl: typeof fetch;
  readonly now: () => Date;
  readonly log: {
    info: (obj: object, msg: string) => void;
    warn: (obj: object, msg: string) => void;
  };
}): Promise<number> {
  const sources = await prisma.dealerCatalogSource.findMany({
    where: {
      enabled: true,
      sourceType: { in: [...AUTO_SYNC_SOURCE_TYPES] },
      sourceUrl: { not: null },
      lastSyncedAt: { not: null },
    },
    orderBy: { lastSyncedAt: 'asc' },
  });

  let synced = 0;
  for (const source of sources) {
    const settings = savedSettings(source);
    const startedAt = now();
    const dueAt = (source.lastSyncedAt?.getTime() ?? 0) + source.syncIntervalHours * 3_600_000;
    if (!settings || dueAt > startedAt.getTime()) continue;

    const dealer = await prisma.user.findUnique({
      where: { id: source.dealerUserId },
      select: { status: true, deletedAt: true },
    });
    if (!dealer || dealer.status !== 'ACTIVE' || dealer.deletedAt) continue;

    // Claim it, so a manual sync or a second API process cannot run it at the same time.
    const claim = await prisma.dealerCatalogSource.updateMany({
      where: { id: source.id, lastSyncedAt: source.lastSyncedAt },
      data: { lastSyncedAt: startedAt },
    });
    if (claim.count === 0) continue;

    try {
      const summary = await executeCatalogSync({
        prisma,
        fetchImpl,
        now,
        source,
        input: settings,
        actorUserId: source.dealerUserId,
      });
      synced++;
      log.info({ sourceId: source.id, ...summary }, 'Scheduled catalog sync finished');
    } catch (err) {
      log.warn({ err, sourceId: source.id }, 'Scheduled catalog sync failed');
      const reason =
        err instanceof ApiHttpError ? err.message : 'The catalog link could not be read';
      await prisma.dealerCatalogSource.update({
        where: { id: source.id },
        data: {
          lastSyncStatus: 'FAILED',
          lastSyncSummary: withSavedSettings(source, { reason }),
        },
      });
    }
  }
  return synced;
}
