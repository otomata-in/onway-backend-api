import { createHash } from 'node:crypto';
import { ApiHttpError } from '../../plugins/error-handler.js';

export const PARTNER_SYNC_USER_AGENT = 'SellOxPartnerSync/1.0 (+https://onwaymarket.in)';

/**
 * Hard denylist of third-party classifieds, aggregators, directories, and social platforms.
 * Only authorized first-party dealer catalogs (or dealer-shared Google Sheets) are permitted.
 */
export const DISALLOWED_THIRD_PARTY_DOMAINS: readonly string[] = Object.freeze([
  'olx.in',
  'olx.com',
  'cardekho.com',
  'cars24.com',
  'spinny.com',
  'carwale.com',
  'droom.in',
  'facebook.com',
  'fb.com',
  'instagram.com',
  'justdial.com',
  'sulekha.com',
  'quikr.com',
  'google.com',
  'maps.google.com',
  'indiamart.com',
  'tradeindia.com',
]);

export interface NormalizedVehicleRecord {
  readonly externalSku: string;
  readonly title: string;
  readonly brand: string | null;
  readonly model: string | null;
  readonly variant: string | null;
  readonly year: number | null;
  readonly fuelType: string | null;
  readonly transmission: string | null;
  readonly odometerKm: number | null;
  readonly owners: number | null;
  readonly registrationCode: string | null;
  readonly priceInr: number;
  readonly locality: string | null;
  readonly status: 'ACTIVE' | 'SOLD';
  readonly description: string;
  readonly imageUrls?: readonly string[];
}

export function isPrivateOrLoopbackHost(hostname: string): boolean {
  const host = hostname.toLowerCase().replace(/^\[|\]$/g, '');
  if (
    host === 'localhost' ||
    host.endsWith('.localhost') ||
    host === '::1' ||
    host === '0.0.0.0' ||
    host === '::'
  ) {
    return true;
  }

  // IPv6 link-local / unique local / IPv4-mapped loopback
  if (
    host.startsWith('fe80:') ||
    /^f[cd][0-9a-f]{2}:/.test(host) ||
    host.startsWith('::ffff:127.') ||
    host.startsWith('::ffff:10.') ||
    host.startsWith('::ffff:192.168.') ||
    host.startsWith('::ffff:169.254.')
  ) {
    return true;
  }

  // IPv4 literal checks
  const ipv4Match = /^(\d{1,3})\.(\d{1,3})\.(\d{1,3})\.(\d{1,3})$/.exec(host);
  if (ipv4Match) {
    const a = Number(ipv4Match[1]);
    const b = Number(ipv4Match[2]);
    if (a === 127 || a === 10 || a === 0) {
      return true;
    }
    if (a === 100 && b >= 64 && b <= 127) {
      return true;
    }
    if (a === 192 && b === 168) {
      return true;
    }
    if (a === 169 && b === 254) {
      return true;
    }
    if (a === 172 && b >= 16 && b <= 31) {
      return true;
    }
  }

  return false;
}

function matchesDomain(hostname: string, domain: string): boolean {
  return hostname === domain || hostname.endsWith(`.${domain}`);
}

/**
 * Validates that a catalog URL is an allowed first-party dealer URL (or `docs.google.com`
 * strictly when `sourceType === 'GOOGLE_SHEET'`). Rejects third-party classifieds,
 * aggregators, social media platforms, and private/loopback SSRF targets with HTTP 400.
 */
export function assertAllowedFirstPartyCatalogUrl(
  rawUrl: string,
  sourceType?: string,
): URL {
  const trimmed = rawUrl.trim();
  if (!trimmed) {
    throw new ApiHttpError('VALIDATION_ERROR', 'Catalog URL must not be empty', {
      statusCode: 400,
    });
  }

  let parsed: URL;
  try {
    parsed = new URL(trimmed);
  } catch {
    throw new ApiHttpError('VALIDATION_ERROR', 'Invalid catalog URL format', {
      statusCode: 400,
    });
  }

  if (parsed.protocol !== 'http:' && parsed.protocol !== 'https:') {
    throw new ApiHttpError(
      'VALIDATION_ERROR',
      'Only http:// and https:// catalog URLs are permitted',
      { statusCode: 400 },
    );
  }

  const hostname = parsed.hostname.toLowerCase().replace(/\.$/, '');
  if (!hostname || isPrivateOrLoopbackHost(hostname)) {
    throw new ApiHttpError(
      'VALIDATION_ERROR',
      'Private, loopback, and link-local addresses are not permitted for catalog sync',
      { statusCode: 400 },
    );
  }

  // Allow docs.google.com ONLY when sourceType === 'GOOGLE_SHEET'
  if (hostname === 'docs.google.com') {
    if (sourceType === 'GOOGLE_SHEET') {
      return parsed;
    }
    throw new ApiHttpError(
      'VALIDATION_ERROR',
      'docs.google.com URLs are only allowed for GOOGLE_SHEET catalog sources',
      { statusCode: 400 },
    );
  }

  for (const denied of DISALLOWED_THIRD_PARTY_DOMAINS) {
    if (matchesDomain(hostname, denied)) {
      throw new ApiHttpError(
        'VALIDATION_ERROR',
        `Third-party classifieds and aggregator domain "${denied}" is strictly prohibited. Only authorized first-party dealer catalogs are allowed.`,
        { statusCode: 400 },
      );
    }
  }

  return parsed;
}

interface RobotsRule {
  readonly directive: 'allow' | 'disallow';
  readonly pattern: string;
}

function matchesRobotsPattern(pathAndQuery: string, pattern: string): boolean {
  if (!pattern) {
    return false;
  }
  const hasEndAnchor = pattern.endsWith('$');
  const raw = hasEndAnchor ? pattern.slice(0, -1) : pattern;
  const escaped = raw
    .replace(/[.+?^${}()|[\]\\]/g, '\\$&')
    .replace(/\*/g, '.*');
  const regex = new RegExp(`^${escaped}${hasEndAnchor ? '$' : ''}`);
  return regex.test(pathAndQuery);
}

/**
 * Evaluates a `robots.txt` body against a path for `SellOxPartnerSync` (falling back to `*`).
 */
export function evaluateRobotsTxt(robotsBody: string, pathAndQuery: string): boolean {
  const groups: Array<{ agents: string[]; rules: RobotsRule[] }> = [];
  let currentGroup: { agents: string[]; rules: RobotsRule[] } | null = null;
  let lastLineWasAgent = false;

  for (const rawLine of robotsBody.split(/\r?\n/)) {
    const line = rawLine.replace(/#.*$/, '').trim();
    if (!line) {
      continue;
    }
    const colonIdx = line.indexOf(':');
    if (colonIdx === -1) {
      continue;
    }
    const field = line.slice(0, colonIdx).trim().toLowerCase();
    const value = line.slice(colonIdx + 1).trim();

    if (field === 'user-agent') {
      if (!currentGroup || !lastLineWasAgent) {
        currentGroup = { agents: [], rules: [] };
        groups.push(currentGroup);
      }
      currentGroup.agents.push(value.toLowerCase());
      lastLineWasAgent = true;
    } else if (field === 'disallow' || field === 'allow') {
      if (!currentGroup) {
        continue;
      }
      lastLineWasAgent = false;
      currentGroup.rules.push({
        directive: field,
        pattern: value,
      });
    } else {
      lastLineWasAgent = false;
    }
  }

  const specificRules: RobotsRule[] = [];
  const wildcardRules: RobotsRule[] = [];

  for (const group of groups) {
    if (group.agents.some((ua) => ua === 'selloxpartnersync' || ua.startsWith('selloxpartnersync/'))) {
      specificRules.push(...group.rules);
    } else if (group.agents.includes('*')) {
      wildcardRules.push(...group.rules);
    }
  }

  const activeRules = specificRules.length > 0 ? specificRules : wildcardRules;
  if (activeRules.length === 0) {
    return true;
  }

  let bestMatch: RobotsRule | null = null;
  for (const rule of activeRules) {
    if (rule.directive === 'disallow' && rule.pattern === '') {
      // Empty Disallow allows everything unless overridden by a more specific rule
      continue;
    }
    if (!matchesRobotsPattern(pathAndQuery, rule.pattern)) {
      continue;
    }
    if (
      !bestMatch ||
      rule.pattern.length > bestMatch.pattern.length ||
      (rule.pattern.length === bestMatch.pattern.length && rule.directive === 'allow')
    ) {
      bestMatch = rule;
    }
  }

  return bestMatch ? bestMatch.directive === 'allow' : true;
}

/**
 * Checks `${origin}/robots.txt` using `User-Agent: SellOxPartnerSync/1.0` to verify
 * whether automated catalog sync is allowed for `targetUrl`.
 */
export async function isAllowedByRobotsTxt(
  targetUrl: string,
  fetchImpl: typeof fetch = globalThis.fetch,
): Promise<boolean> {
  const url = new URL(targetUrl);
  const robotsUrl = `${url.origin}/robots.txt`;
  const pathAndQuery = `${url.pathname || '/'}${url.search}`;

  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), 10_000);
  try {
    const response = await fetchImpl(robotsUrl, {
      method: 'GET',
      headers: {
        'User-Agent': PARTNER_SYNC_USER_AGENT,
        Accept: 'text/plain',
      },
      signal: controller.signal,
    });

    if (response.status === 404 || response.status === 410) {
      return true;
    }
    if (!response.ok) {
      // Conservative fail-closed on 5xx or unexpected blocks
      return false;
    }

    const body = await response.text();
    return evaluateRobotsTxt(body, pathAndQuery);
  } catch {
    return false;
  } finally {
    clearTimeout(timer);
  }
}

/**
 * Converts Google Sheets `/edit` URLs into direct CSV export URLs (`/export?format=csv`),
 * preserving `gid` when present.
 */
export function normalizeGoogleSheetCsvUrl(rawUrl: string): string {
  const url = new URL(rawUrl.trim());
  if (url.hostname.toLowerCase() !== 'docs.google.com') {
    return url.toString();
  }

  const sheetMatch = /\/spreadsheets\/d\/([a-zA-Z0-9_-]+)/.exec(url.pathname);
  if (!sheetMatch) {
    return url.toString();
  }

  const sheetId = sheetMatch[1];
  let gid = url.searchParams.get('gid');
  if (!gid && url.hash) {
    const hashGid = /gid=(\d+)/.exec(url.hash);
    if (hashGid) {
      gid = hashGid[1] ?? null;
    }
  }

  const exportUrl = new URL(`https://docs.google.com/spreadsheets/d/${sheetId}/export`);
  exportUrl.searchParams.set('format', 'csv');
  if (gid) {
    exportUrl.searchParams.set('gid', gid);
  }
  return exportUrl.toString();
}

/**
 * Parses Indian Rupee price expressions (`5.45L`, `12.5 Lakh`, `1.2 Cr`, `₹5,45,000`, `545000`).
 */
export function parseIndianPriceInr(raw: string | number | null | undefined): number {
  if (typeof raw === 'number' && Number.isFinite(raw)) {
    return Math.max(0, Math.round(raw));
  }
  if (typeof raw !== 'string') {
    return 0;
  }
  const text = raw.trim();
  if (!text) {
    return 0;
  }

  // Crore formats: 1.2 Cr, 1.25 Crore
  const crMatch = /(?:₹|rs\.?\s*)?(\d+(?:\.\d+)?)\s*(?:cr(?:ore)?s?)\b/i.exec(text);
  if (crMatch?.[1]) {
    return Math.round(Number(crMatch[1]) * 10_000_000);
  }

  // Lakh formats: 5.45L, 5.45 L, 5.45 Lakh, 5.45 Lakhs, 5.45 Lac
  const lakhMatch = /(?:₹|rs\.?\s*)?(\d+(?:\.\d+)?)\s*(?:lakhs?|lacs?|l)\b/i.exec(text);
  if (lakhMatch?.[1]) {
    return Math.round(Number(lakhMatch[1]) * 100_000);
  }

  // Plain / comma-formatted numbers: ₹5,45,000 or 545000
  const numeric = text.replace(/[₹,\s]/g, '').replace(/^rs\.?/i, '');
  const parsed = Number(numeric);
  if (Number.isFinite(parsed) && parsed >= 0) {
    return Math.round(parsed);
  }
  return 0;
}

function parseOdometerKm(raw: string | number | null | undefined): number | null {
  if (typeof raw === 'number' && Number.isFinite(raw) && raw >= 0) {
    return Math.round(raw);
  }
  if (typeof raw !== 'string') {
    return null;
  }
  const text = raw.trim();
  if (!text) {
    return null;
  }
  const kMatch = /(\d+(?:\.\d+)?)\s*k\b/i.exec(text);
  if (kMatch?.[1]) {
    return Math.round(Number(kMatch[1]) * 1000);
  }
  const numMatch = /(\d[\d,]*)/.exec(text);
  if (numMatch?.[1]) {
    const val = Number(numMatch[1].replace(/,/g, ''));
    return Number.isFinite(val) ? Math.round(val) : null;
  }
  return null;
}

function parseIntegerOrNull(raw: string | number | null | undefined): number | null {
  if (typeof raw === 'number' && Number.isFinite(raw)) {
    return Math.round(raw);
  }
  if (typeof raw !== 'string') {
    return null;
  }
  const match = /\d+/.exec(raw.trim());
  if (!match) {
    return null;
  }
  const val = Number(match[0]);
  return Number.isFinite(val) ? val : null;
}

function normalizeStatus(raw: string | null | undefined): 'ACTIVE' | 'SOLD' {
  const upper = (raw ?? '').trim().toUpperCase();
  if (
    upper === 'SOLD' ||
    upper === 'SOLD_OUT' ||
    upper === 'SOLDOUT' ||
    upper === 'OUT_OF_STOCK' ||
    upper === 'OUTOFSTOCK' ||
    upper === 'UNAVAILABLE' ||
    upper === 'INACTIVE' ||
    upper === 'DISCONTINUED'
  ) {
    return 'SOLD';
  }
  return 'ACTIVE';
}

function parseCsvRows(csvText: string): string[][] {
  const rows: string[][] = [];
  let row: string[] = [];
  let field = '';
  let inQuotes = false;

  const text = csvText.replace(/^\uFEFF/, '');
  for (let i = 0; i < text.length; i++) {
    const ch = text[i]!;
    if (inQuotes) {
      if (ch === '"') {
        if (text[i + 1] === '"') {
          field += '"';
          i++;
        } else {
          inQuotes = false;
        }
      } else {
        field += ch;
      }
    } else if (ch === '"') {
      inQuotes = true;
    } else if (ch === ',') {
      row.push(field.trim());
      field = '';
    } else if (ch === '\r') {
      if (text[i + 1] === '\n') {
        i++;
      }
      row.push(field.trim());
      if (row.some((cell) => cell.length > 0)) {
        rows.push(row);
      }
      row = [];
      field = '';
    } else if (ch === '\n') {
      row.push(field.trim());
      if (row.some((cell) => cell.length > 0)) {
        rows.push(row);
      }
      row = [];
      field = '';
    } else {
      field += ch;
    }
  }

  if (field.length > 0 || row.length > 0) {
    row.push(field.trim());
    if (row.some((cell) => cell.length > 0)) {
      rows.push(row);
    }
  }

  return rows;
}

/**
 * Parses a dealer vehicle inventory CSV into normalized vehicle records.
 * Handles `SOLD` rows cleanly so reconciliation can mark them sold.
 */
export function parseVehicleCsv(csvText: string): NormalizedVehicleRecord[] {
  const rows = parseCsvRows(csvText);
  if (rows.length < 2) {
    return [];
  }

  const headers = rows[0]!.map((h) => h.toLowerCase().replace(/[^a-z0-9]/g, ''));
  const colIndex = (...aliases: string[]): number => {
    for (const alias of aliases) {
      const idx = headers.indexOf(alias);
      if (idx !== -1) {
        return idx;
      }
    }
    return -1;
  };

  const idxSku = colIndex('sku', 'externalsku', 'id', 'stockno', 'stockid');
  const idxTitle = colIndex('title', 'name', 'vehicletitle');
  const idxBrand = colIndex('brand', 'make', 'manufacturer');
  const idxModel = colIndex('model');
  const idxVariant = colIndex('variant', 'trim');
  const idxYear = colIndex('year', 'modelyear', 'mfg');
  const idxFuel = colIndex('fuel', 'fueltype');
  const idxTrans = colIndex('transmission', 'gearbox');
  const idxOdo = colIndex('odometerkm', 'odometer', 'km', 'kms', 'kmdriven', 'mileage');
  const idxOwners = colIndex('owners', 'owner', 'ownercount');
  const idxReg = colIndex('registration', 'registrationcode', 'reg', 'regno', 'rto');
  const idxPrice = colIndex('priceinr', 'price', 'askingprice', 'amount');
  const idxLocality = colIndex('locality', 'location', 'city', 'place');
  const idxStatus = colIndex('status', 'availability', 'state');
  const idxDesc = colIndex('description', 'notes', 'remarks');

  const getCell = (row: string[], idx: number): string => (idx >= 0 ? (row[idx] ?? '').trim() : '');

  const records: NormalizedVehicleRecord[] = [];
  for (let i = 1; i < rows.length; i++) {
    const row = rows[i]!;
    const rawSku = getCell(row, idxSku);
    const brand = getCell(row, idxBrand) || null;
    const model = getCell(row, idxModel) || null;
    const variant = getCell(row, idxVariant) || null;
    const year = parseIntegerOrNull(getCell(row, idxYear));
    const fuelType = getCell(row, idxFuel) || null;
    const transmission = getCell(row, idxTrans) || null;
    const odometerKm = parseOdometerKm(getCell(row, idxOdo));
    const owners = parseIntegerOrNull(getCell(row, idxOwners));
    const registrationCode = getCell(row, idxReg) || null;
    const priceInr = parseIndianPriceInr(getCell(row, idxPrice));
    const locality = getCell(row, idxLocality) || null;
    const status = normalizeStatus(getCell(row, idxStatus));
    const rawTitle = getCell(row, idxTitle);

    const computedTitle =
      rawTitle ||
      [year ? String(year) : '', brand ?? '', model ?? '', variant ?? '']
        .filter(Boolean)
        .join(' ')
        .trim();

    if (!computedTitle && !rawSku) {
      continue;
    }

    const title = computedTitle || `Vehicle ${rawSku}`;
    const externalSku =
      rawSku ||
      `csv-${createHash('sha256')
        .update(`${title}|${registrationCode ?? ''}|${year ?? ''}|${i}`)
        .digest('hex')
        .slice(0, 12)}`;

    const rawDesc = getCell(row, idxDesc);
    const description =
      rawDesc ||
      [
        title,
        fuelType ? `Fuel: ${fuelType}` : '',
        transmission ? `Transmission: ${transmission}` : '',
        odometerKm !== null ? `Odometer: ${odometerKm.toLocaleString('en-IN')} km` : '',
        registrationCode ? `Reg: ${registrationCode}` : '',
        locality ? `Location: ${locality}` : '',
      ]
        .filter(Boolean)
        .join(' | ');

    records.push({
      externalSku,
      title,
      brand,
      model,
      variant,
      year,
      fuelType,
      transmission,
      odometerKm,
      owners,
      registrationCode,
      priceInr,
      locality,
      status,
      description,
    });
  }

  return records;
}

const KNOWN_CAR_BRANDS: readonly { readonly canonical: string; readonly pattern: RegExp }[] = [
  { canonical: 'Maruti Suzuki', pattern: /\bmaruti\s+suzuki\b/i },
  { canonical: 'Maruti', pattern: /\bmaruti\b/i },
  { canonical: 'Hyundai', pattern: /\bhyundai\b/i },
  { canonical: 'Tata', pattern: /\btata\b/i },
  { canonical: 'Mahindra', pattern: /\bmahindra\b/i },
  { canonical: 'Honda', pattern: /\bhonda\b/i },
  { canonical: 'Toyota', pattern: /\btoyota\b/i },
  { canonical: 'Kia', pattern: /\bkia\b/i },
  { canonical: 'Volkswagen', pattern: /\b(?:volkswagen|vw)\b/i },
  { canonical: 'Skoda', pattern: /\bskoda\b/i },
  { canonical: 'Renault', pattern: /\brenault\b/i },
  { canonical: 'Nissan', pattern: /\bnissan\b/i },
  { canonical: 'Ford', pattern: /\bford\b/i },
  { canonical: 'MG', pattern: /\b(?:mg\s+motors?|mg)\b/i },
  { canonical: 'Jeep', pattern: /\bjeep\b/i },
  { canonical: 'BMW', pattern: /\bbmw\b/i },
  { canonical: 'Mercedes-Benz', pattern: /\b(?:mercedes(?:-benz)?|benz)\b/i },
  { canonical: 'Audi', pattern: /\baudi\b/i },
  { canonical: 'Volvo', pattern: /\bvolvo\b/i },
  { canonical: 'Chevrolet', pattern: /\bchevrolet\b/i },
  { canonical: 'Fiat', pattern: /\bfiat\b/i },
  { canonical: 'Datsun', pattern: /\bdatsun\b/i },
  { canonical: 'Isuzu', pattern: /\bisuzu\b/i },
  { canonical: 'Citroen', pattern: /\bcitroen\b/i },
  { canonical: 'Suzuki', pattern: /\bsuzuki\b/i },
];

const KERALA_LOCALITIES: readonly string[] = [
  'Thiruvananthapuram',
  'Trivandrum',
  'Pathanamthitta',
  'Irinjalakuda',
  'Perinthalmanna',
  'Changanassery',
  'Karunagappally',
  'Kottarakkara',
  'Neyyattinkara',
  'Muvattupuzha',
  'Perumbavoor',
  'Kodungallur',
  'Kunnamkulam',
  'Kalamassery',
  'Ernakulam',
  'Kozhikode',
  'Malappuram',
  'Alappuzha',
  'Kasaragod',
  'Chalakudy',
  'Guruvayur',
  'Edappally',
  'Thodupuzha',
  'Thalassery',
  'Kayamkulam',
  'Chengannur',
  'Thiruvalla',
  'Kanhangad',
  'Thrissur',
  'Palakkad',
  'Kottayam',
  'Kakkanad',
  'Angamaly',
  'Ottapalam',
  'Payyanur',
  'Vatakara',
  'Attingal',
  'Calicut',
  'Wayanad',
  'Manjeri',
  'Kannur',
  'Kollam',
  'Idukki',
  'Kochi',
  'Aluva',
  'Tirur',
  'Adoor',
  'Pala',
];

function extractModelAndVariant(block: string, brandMatch: RegExpExecArray | null): {
  model: string | null;
  variant: string | null;
} {
  if (!brandMatch) {
    return { model: null, variant: null };
  }
  const afterBrand = block.slice(brandMatch.index + brandMatch[0].length).trim();
  const stopRegex =
    /\b(?:KL|TN|KA|MH|DL|AP|TS|GA|PY)[-\s]?\d{1,2}\b|\b(?:petrol|diesel|cng|electric|hybrid|ev|automatic|manual|amt|cvt|dct|auto|km|kms|lakh|lakhs|lac|cr|crore|owner|single|1st|2nd|3rd|rs\.?)\b|\d[\d,]*\s*(?:k\s*)?kms?\b|\d+(?:\.\d+)?\s*(?:l|lakh|cr)\b|[₹\n,|/•]/i;
  const stopMatch = stopRegex.exec(afterBrand);
  const candidate = (stopMatch ? afterBrand.slice(0, stopMatch.index) : afterBrand)
    .replace(/^[-–:.\s]+|[-–:.\s]+$/g, '')
    .trim();

  if (!candidate) {
    return { model: null, variant: null };
  }

  const tokens = candidate.split(/\s+/).filter(Boolean);
  if (tokens.length === 0) {
    return { model: null, variant: null };
  }
  const model = tokens[0] ?? null;
  const variant = tokens.length > 1 ? tokens.slice(1, 4).join(' ') : null;
  return { model, variant };
}

/**
 * Parses blank-line-separated WhatsApp car stock broadcast messages into
 * structured `NormalizedVehicleRecord` entries.
 */
export function parseWhatsappCarBroadcast(text: string): NormalizedVehicleRecord[] {
  const normalizedText = text.trim();
  if (!normalizedText) {
    return [];
  }

  const rawBlocks = normalizedText
    .split(/\r?\n\s*\r?\n+/)
    .map((b) => b.trim())
    .filter((b) => b.length > 0);

  const records: NormalizedVehicleRecord[] = [];

  for (const block of rawBlocks) {
    // Year (2005..2026)
    const yearMatch = /\b(20(?:0[5-9]|1[0-9]|2[0-6]))\b/.exec(block);
    const year = yearMatch?.[1] ? Number(yearMatch[1]) : null;

    // Brand
    let brand: string | null = null;
    let brandMatch: RegExpExecArray | null = null;
    for (const entry of KNOWN_CAR_BRANDS) {
      const m = entry.pattern.exec(block);
      if (m) {
        brand = entry.canonical;
        brandMatch = m;
        break;
      }
    }

    const { model, variant } = extractModelAndVariant(block, brandMatch);

    // Fuel type
    let fuelType: string | null = null;
    if (/\bpetrol\b/i.test(block)) {
      fuelType = 'Petrol';
    } else if (/\bdiesel\b/i.test(block)) {
      fuelType = 'Diesel';
    } else if (/\bcng\b/i.test(block)) {
      fuelType = 'CNG';
    } else if (/\b(?:electric|ev)\b/i.test(block)) {
      fuelType = 'Electric';
    } else if (/\bhybrid\b/i.test(block)) {
      fuelType = 'Hybrid';
    }

    // Transmission
    let transmission: string | null = null;
    if (/\bamt\b/i.test(block)) {
      transmission = 'AMT';
    } else if (/\bcvt\b/i.test(block)) {
      transmission = 'CVT';
    } else if (/\b(?:dct|dsg)\b/i.test(block)) {
      transmission = 'DCT';
    } else if (/\b(?:automatic|auto|at)\b/i.test(block)) {
      transmission = 'Automatic';
    } else if (/\b(?:manual|mt)\b/i.test(block)) {
      transmission = 'Manual';
    }

    // Odometer
    let odometerKm: number | null = null;
    const odoKMatch = /\b(\d+(?:\.\d+)?)\s*k\s*kms?\b/i.exec(block);
    if (odoKMatch?.[1]) {
      odometerKm = Math.round(Number(odoKMatch[1]) * 1000);
    } else {
      const odoFullMatch = /\b(\d{1,3}(?:,\d{2,3})+|\d{4,6})\s*kms?\b/i.exec(block);
      if (odoFullMatch?.[1]) {
        odometerKm = Number(odoFullMatch[1].replace(/,/g, ''));
      }
    }

    // Owners
    let owners: number | null = null;
    if (/\b(?:1st|first|single)\s*owner\b/i.test(block)) {
      owners = 1;
    } else if (/\b(?:2nd|second)\s*owner\b/i.test(block)) {
      owners = 2;
    } else if (/\b(?:3rd|third)\s*owner\b/i.test(block)) {
      owners = 3;
    }

    // Registration code (e.g. KL-08, KL 07, KL08)
    const regMatch = /\b(KL|TN|KA|MH|DL|AP|TS|GA|PY)[-\s]?(\d{1,2})\b/i.exec(block);
    const registrationCode = regMatch
      ? `${regMatch[1]!.toUpperCase()}-${regMatch[2]!.padStart(2, '0')}`
      : null;

    // Price in INR
    let priceInr = 0;
    const crMatch = /(?:₹|rs\.?\s*)?(\d+(?:\.\d+)?)\s*(?:cr(?:ore)?s?)\b/i.exec(block);
    const lakhMatch = /(?:₹|rs\.?\s*)?(\d+(?:\.\d+)?)\s*(?:lakhs?|lacs?|l)\b/i.exec(block);
    const rupeeMatch = /(?:₹|rs\.?\s*)(\d{1,2}(?:,\d{2})+,\d{3}|\d{1,3}(?:,\d{3})+|\d{5,8})\b/i.exec(
      block,
    );
    if (crMatch) {
      priceInr = parseIndianPriceInr(crMatch[0]);
    } else if (lakhMatch) {
      priceInr = parseIndianPriceInr(lakhMatch[0]);
    } else if (rupeeMatch) {
      priceInr = parseIndianPriceInr(rupeeMatch[0]);
    }

    // Locality
    let locality: string | null = null;
    const explicitLoc = /(?:location|place|city|area)\s*[:-]\s*([A-Za-z][A-Za-z\s]{1,30})/i.exec(
      block,
    );
    if (explicitLoc?.[1]) {
      locality = explicitLoc[1].trim();
    } else {
      for (const loc of KERALA_LOCALITIES) {
        if (new RegExp(`\\b${loc}\\b`, 'i').test(block)) {
          locality = loc;
          break;
        }
      }
    }

    const status: 'ACTIVE' | 'SOLD' = /\bSOLD(?:\s+OUT)?\b/i.test(block) ? 'SOLD' : 'ACTIVE';

    // Skip non-vehicle chatter blocks that have neither a brand nor a year+price
    if (!brand && !(year && priceInr > 0)) {
      continue;
    }

    const titleParts = [
      year ? String(year) : '',
      brand ?? '',
      model ?? '',
      variant ?? '',
    ].filter(Boolean);
    const title =
      titleParts.length > 0
        ? titleParts.join(' ')
        : block.split(/\r?\n/)[0]!.slice(0, 80).trim();

    const skuSeed = [
      year ?? '',
      (brand ?? '').toLowerCase(),
      (model ?? '').toLowerCase(),
      (variant ?? '').toLowerCase(),
      (registrationCode ?? '').toLowerCase(),
      (fuelType ?? '').toLowerCase(),
    ].join('|');

    const externalSku = `wa-${createHash('sha256').update(skuSeed).digest('hex').slice(0, 12)}`;

    records.push({
      externalSku,
      title,
      brand,
      model,
      variant,
      year,
      fuelType,
      transmission,
      odometerKm,
      owners,
      registrationCode,
      priceInr,
      locality,
      status,
      description: block,
    });
  }

  return records;
}

function normalizeSchemaTypes(rawType: unknown): string[] {
  if (typeof rawType === 'string') {
    return [rawType];
  }
  if (Array.isArray(rawType)) {
    return rawType.filter((t): t is string => typeof t === 'string');
  }
  return [];
}

function resolveMaybeUrl(raw: unknown, baseUrl: string): string | null {
  if (typeof raw !== 'string' || !raw.trim()) {
    return null;
  }
  try {
    return new URL(raw.trim(), baseUrl).toString();
  } catch {
    return null;
  }
}

function mapSchemaObjectToVehicle(
  obj: Record<string, unknown>,
  baseUrl: string,
  index: number,
): NormalizedVehicleRecord | null {
  const types = normalizeSchemaTypes(obj['@type']).map((t) => t.toLowerCase());
  const isVehicleType = types.some(
    (t) => t === 'car' || t === 'vehicle' || t === 'motorizedbicycle' || t === 'product',
  );
  if (!isVehicleType) {
    return null;
  }

  const title = typeof obj.name === 'string' ? obj.name.trim() : '';
  if (!title) {
    return null;
  }

  const brandRaw = obj.brand;
  const brand =
    typeof brandRaw === 'string'
      ? brandRaw.trim() || null
      : typeof brandRaw === 'object' &&
          brandRaw !== null &&
          typeof (brandRaw as Record<string, unknown>).name === 'string'
        ? String((brandRaw as Record<string, unknown>).name).trim() || null
        : null;

  const model = typeof obj.model === 'string' ? obj.model.trim() || null : null;
  const variant =
    typeof obj.vehicleConfiguration === 'string'
      ? obj.vehicleConfiguration.trim() || null
      : null;

  const year = parseIntegerOrNull(
    (obj.vehicleModelDate ?? obj.modelDate ?? obj.productionDate) as string | number | undefined,
  );
  const fuelType = typeof obj.fuelType === 'string' ? obj.fuelType.trim() || null : null;
  const transmission =
    typeof obj.vehicleTransmission === 'string' ? obj.vehicleTransmission.trim() || null : null;

  const odoRaw = obj.mileageFromOdometer;
  const odometerKm =
    typeof odoRaw === 'object' && odoRaw !== null
      ? parseOdometerKm((odoRaw as Record<string, unknown>).value as string | number | undefined)
      : parseOdometerKm(odoRaw as string | number | undefined);

  const owners = parseIntegerOrNull(obj.numberOfPreviousOwners as string | number | undefined);

  const offersRaw = obj.offers;
  const primaryOffer = Array.isArray(offersRaw)
    ? (offersRaw[0] as Record<string, unknown> | undefined)
    : typeof offersRaw === 'object' && offersRaw !== null
      ? (offersRaw as Record<string, unknown>)
      : undefined;

  const priceInr = parseIndianPriceInr(
    (primaryOffer?.price ?? obj.price) as string | number | undefined,
  );

  const availability =
    typeof primaryOffer?.availability === 'string' ? primaryOffer.availability : '';
  const status: 'ACTIVE' | 'SOLD' =
    /outofstock|soldout|discontinued/i.test(availability) ? 'SOLD' : 'ACTIVE';

  const rawSku =
    (typeof obj.sku === 'string' && obj.sku.trim()) ||
    (typeof obj.vehicleIdentificationNumber === 'string' && obj.vehicleIdentificationNumber.trim()) ||
    (typeof obj.identifier === 'string' && obj.identifier.trim()) ||
    (typeof obj.url === 'string' && obj.url.trim()) ||
    '';

  const externalSku =
    rawSku ||
    `ld-${createHash('sha256')
      .update(`${baseUrl}|${title}|${year ?? ''}|${index}`)
      .digest('hex')
      .slice(0, 12)}`;

  const imageUrls: string[] = [];
  const rawImage = obj.image;
  if (typeof rawImage === 'string') {
    const resolved = resolveMaybeUrl(rawImage, baseUrl);
    if (resolved) imageUrls.push(resolved);
  } else if (Array.isArray(rawImage)) {
    for (const img of rawImage) {
      const candidate =
        typeof img === 'string'
          ? img
          : typeof img === 'object' && img !== null
            ? (img as Record<string, unknown>).url
            : null;
      const resolved = resolveMaybeUrl(candidate, baseUrl);
      if (resolved) imageUrls.push(resolved);
    }
  } else if (typeof rawImage === 'object' && rawImage !== null) {
    const resolved = resolveMaybeUrl((rawImage as Record<string, unknown>).url, baseUrl);
    if (resolved) imageUrls.push(resolved);
  }

  const description =
    typeof obj.description === 'string' && obj.description.trim().length > 0
      ? obj.description.trim()
      : title;

  return {
    externalSku,
    title,
    brand,
    model,
    variant,
    year,
    fuelType,
    transmission,
    odometerKm,
    owners,
    registrationCode: null,
    priceInr,
    locality: null,
    status,
    description,
    ...(imageUrls.length > 0 ? { imageUrls } : {}),
  };
}

function collectJsonLdNodes(node: unknown, out: Record<string, unknown>[]): void {
  if (!node || typeof node !== 'object') {
    return;
  }
  if (Array.isArray(node)) {
    for (const item of node) {
      collectJsonLdNodes(item, out);
    }
    return;
  }
  const rec = node as Record<string, unknown>;
  if (Array.isArray(rec['@graph'])) {
    collectJsonLdNodes(rec['@graph'], out);
  }
  const types = normalizeSchemaTypes(rec['@type']).map((t) => t.toLowerCase());
  if (types.includes('itemlist') && Array.isArray(rec.itemListElement)) {
    for (const el of rec.itemListElement) {
      if (typeof el === 'object' && el !== null && 'item' in el) {
        collectJsonLdNodes((el as Record<string, unknown>).item, out);
      } else {
        collectJsonLdNodes(el, out);
      }
    }
    return;
  }
  out.push(rec);
}

/**
 * Extracts first-party Schema.org `Car` / `Vehicle` / `Product` / `ItemList` JSON-LD blocks
 * from a dealer's own website HTML.
 */
export function extractVehiclesFromJsonLdHtml(
  html: string,
  baseUrl: string,
): NormalizedVehicleRecord[] {
  const scriptRegex =
    /<script\b[^>]*type=["']application\/ld\+json["'][^>]*>([\s\S]*?)<\/script>/gi;
  const candidateNodes: Record<string, unknown>[] = [];
  let match: RegExpExecArray | null;

  while ((match = scriptRegex.exec(html)) !== null) {
    const rawJson = match[1]?.trim();
    if (!rawJson) {
      continue;
    }
    try {
      const parsed: unknown = JSON.parse(rawJson);
      collectJsonLdNodes(parsed, candidateNodes);
    } catch {
      // Ignore malformed JSON-LD script blocks cleanly
    }
  }

  const results: NormalizedVehicleRecord[] = [];
  const seenSkus = new Set<string>();
  for (let i = 0; i < candidateNodes.length; i++) {
    const mapped = mapSchemaObjectToVehicle(candidateNodes[i]!, baseUrl, i);
    if (mapped && !seenSkus.has(mapped.externalSku)) {
      seenSkus.add(mapped.externalSku);
      results.push(mapped);
    }
  }

  return results;
}

/**
 * Computes a deterministic SHA-256 hash of a vehicle's key listing fields
 * for idempotent diffing and price/status change detection.
 */
export function computeVehicleHash(
  item: Pick<
    NormalizedVehicleRecord,
    'title' | 'priceInr' | 'status' | 'odometerKm' | 'year' | 'fuelType' | 'transmission' | 'locality'
  >,
): string {
  const canonical = JSON.stringify({
    title: item.title,
    priceInr: item.priceInr,
    status: item.status,
    odometerKm: item.odometerKm ?? null,
    year: item.year ?? null,
    fuelType: item.fuelType ?? null,
    transmission: item.transmission ?? null,
    locality: item.locality ?? null,
  });
  return createHash('sha256').update(canonical).digest('hex');
}
