export type BoundingBox = readonly [south: number, west: number, north: number, east: number];

export const OVERPASS_PRIMARY_URL = 'https://overpass-api.de/api/interpreter';
export const OVERPASS_FALLBACK_URL = 'https://overpass.kumi.systems/api/interpreter';
export const OVERPASS_USER_AGENT = 'SellOxPartnerDiscovery/1.0 (+https://onwaymarket.in)';
export const OVERPASS_TIMEOUT_MS = 20_000;

/**
 * Bounding boxes `[south, west, north, east]` for all 14 districts of Kerala, India.
 */
export const KERALA_DISTRICT_BBOXES: Readonly<Record<string, BoundingBox>> = Object.freeze({
  Thrissur: [10.18, 75.95, 10.78, 76.55],
  Ernakulam: [9.78, 76.15, 10.30, 76.85],
  Kozhikode: [11.12, 75.50, 11.78, 76.14],
  Thiruvananthapuram: [8.28, 76.68, 8.85, 77.28],
  Palakkad: [10.35, 76.02, 11.24, 76.90],
  Malappuram: [10.72, 75.82, 11.50, 76.55],
  Kannur: [11.66, 75.18, 12.28, 75.92],
  Kottayam: [9.40, 76.35, 9.88, 76.95],
  Kollam: [8.76, 76.45, 9.20, 77.26],
  Alappuzha: [9.08, 76.28, 9.88, 76.68],
  Idukki: [9.25, 76.65, 10.36, 77.42],
  Pathanamthitta: [9.05, 76.56, 9.48, 77.32],
  Wayanad: [11.45, 75.78, 11.98, 76.44],
  Kasaragod: [12.04, 74.85, 12.80, 75.46],
});

export interface OverpassElement {
  readonly type?: string;
  readonly id?: number | string;
  readonly lat?: number;
  readonly lon?: number;
  readonly center?: {
    readonly lat?: number;
    readonly lon?: number;
  };
  readonly tags?: Readonly<Record<string, string | undefined>>;
}

export interface DiscoveredDealerLead {
  readonly externalRef: string;
  readonly name: string;
  readonly locality: string | null;
  readonly address: string | null;
  readonly lat: number | null;
  readonly lng: number | null;
  readonly phone: string | null;
  readonly websiteUrl: string | null;
  readonly district: string;
  readonly state: string;
}

/**
 * Resolves a district name (case-insensitive) to its canonical Kerala district name and bbox.
 */
export function resolveKeralaDistrictBbox(
  district: string,
): { readonly canonicalDistrict: string; readonly bbox: BoundingBox } | null {
  const normalized = district.trim().toLowerCase();
  if (!normalized) {
    return null;
  }
  for (const [key, bbox] of Object.entries(KERALA_DISTRICT_BBOXES)) {
    if (key.toLowerCase() === normalized) {
      return { canonicalDistrict: key, bbox };
    }
  }
  return null;
}

/**
 * Computes the geographic center `[lat, lng]` for a Kerala district (defaults to Thrissur).
 */
export function getKeralaDistrictCenter(district: string): { readonly lat: number; readonly lng: number } {
  const resolved = resolveKeralaDistrictBbox(district);
  const bbox = resolved?.bbox ?? KERALA_DISTRICT_BBOXES.Thrissur!;
  return {
    lat: Number(((bbox[0] + bbox[2]) / 2).toFixed(6)),
    lng: Number(((bbox[1] + bbox[3]) / 2).toFixed(6)),
  };
}

/**
 * Builds an Overpass QL query for car showrooms & dealers (`shop=car` and `amenity=car_dealer`)
 * inside the specified Kerala district's bounding box.
 */
export function buildOverpassDealerQuery(district: string): string {
  const resolved = resolveKeralaDistrictBbox(district);
  if (!resolved) {
    const supported = Object.keys(KERALA_DISTRICT_BBOXES).join(', ');
    throw new Error(`Unsupported Kerala district "${district}". Supported districts: ${supported}`);
  }
  const [south, west, north, east] = resolved.bbox;
  const bboxStr = `${south},${west},${north},${east}`;
  return [
    '[out:json][timeout:20];',
    '(',
    `  node["shop"="car"](${bboxStr});`,
    `  way["shop"="car"](${bboxStr});`,
    `  relation["shop"="car"](${bboxStr});`,
    `  node["amenity"="car_dealer"](${bboxStr});`,
    `  way["amenity"="car_dealer"](${bboxStr});`,
    `  relation["amenity"="car_dealer"](${bboxStr});`,
    ');',
    'out center tags;',
  ].join('\n');
}

function cleanString(value: unknown): string | null {
  if (typeof value !== 'string') {
    return null;
  }
  const trimmed = value.trim();
  return trimmed.length > 0 ? trimmed : null;
}

function buildAddressFromTags(tags: Readonly<Record<string, string | undefined>>): string | null {
  const full = cleanString(tags['addr:full']);
  if (full) {
    return full;
  }
  const parts = [
    cleanString(tags['addr:housename']),
    cleanString(tags['addr:housenumber']),
    cleanString(tags['addr:street']),
    cleanString(tags['addr:suburb']),
    cleanString(tags['addr:city'] ?? tags['addr:town'] ?? tags['addr:village']),
    cleanString(tags['addr:postcode']),
  ].filter((part): part is string => part !== null);

  return parts.length > 0 ? parts.join(', ') : null;
}

function normalizeWebsiteUrl(raw: string | null): string | null {
  if (!raw) {
    return null;
  }
  const trimmed = raw.trim();
  if (!trimmed) {
    return null;
  }
  if (/^https?:\/\//i.test(trimmed)) {
    return trimmed;
  }
  return `https://${trimmed}`;
}

function scoreLeadRichness(lead: DiscoveredDealerLead): number {
  let score = 0;
  if (lead.phone) score += 3;
  if (lead.websiteUrl) score += 3;
  if (lead.address) score += 2;
  if (lead.locality) score += 1;
  if (lead.lat !== null && lead.lng !== null) score += 1;
  return score;
}

/**
 * Maps raw Overpass API elements into deduplicated `DiscoveredDealerLead` records.
 */
export function parseOverpassElements(
  elements: readonly OverpassElement[],
  district: string,
  state = 'Kerala',
): DiscoveredDealerLead[] {
  const resolved = resolveKeralaDistrictBbox(district);
  const canonicalDistrict = resolved?.canonicalDistrict ?? district.trim();
  const canonicalState = state.trim() || 'Kerala';

  const byExternalRef = new Map<string, DiscoveredDealerLead>();

  for (const el of elements) {
    const elType = cleanString(el.type);
    const elId = el.id !== undefined && el.id !== null ? String(el.id).trim() : '';
    if (!elType || !elId) {
      continue;
    }

    const tags = el.tags ?? {};
    const name =
      cleanString(tags['name:en']) ??
      cleanString(tags.name) ??
      cleanString(tags.brand);
    if (!name) {
      continue;
    }

    const latRaw = typeof el.lat === 'number' ? el.lat : el.center?.lat;
    const lngRaw = typeof el.lon === 'number' ? el.lon : el.center?.lon;
    const lat = typeof latRaw === 'number' && Number.isFinite(latRaw) ? latRaw : null;
    const lng = typeof lngRaw === 'number' && Number.isFinite(lngRaw) ? lngRaw : null;

    const locality =
      cleanString(tags['addr:suburb']) ??
      cleanString(tags['addr:city']) ??
      cleanString(tags['addr:town']) ??
      cleanString(tags['addr:village']) ??
      cleanString(tags['addr:place']) ??
      null;

    const address = buildAddressFromTags(tags);
    const phone =
      cleanString(tags.phone) ??
      cleanString(tags['contact:phone']) ??
      cleanString(tags['contact:mobile']) ??
      cleanString(tags.mobile) ??
      null;

    const websiteUrl = normalizeWebsiteUrl(
      cleanString(tags.website) ??
        cleanString(tags['contact:website']) ??
        cleanString(tags.url) ??
        null,
    );

    const externalRef = `osm:${elType}/${elId}`;
    const candidate: DiscoveredDealerLead = {
      externalRef,
      name,
      locality,
      address,
      lat,
      lng,
      phone,
      websiteUrl,
      district: canonicalDistrict,
      state: canonicalState,
    };

    const existing = byExternalRef.get(externalRef);
    if (!existing || scoreLeadRichness(candidate) > scoreLeadRichness(existing)) {
      byExternalRef.set(externalRef, candidate);
    }
  }

  // Secondary deduplication: collapse duplicate OSM node+way entries for the same showroom
  // (same normalized name + same locality or same ~100m coordinate grid cell).
  const dedupedBySignature = new Map<string, DiscoveredDealerLead>();
  for (const lead of byExternalRef.values()) {
    const normName = lead.name.toLowerCase().replace(/[^a-z0-9]+/g, '');
    const normLoc = (lead.locality ?? '').toLowerCase().replace(/[^a-z0-9]+/g, '');
    const coordBucket =
      lead.lat !== null && lead.lng !== null
        ? `${lead.lat.toFixed(3)},${lead.lng.toFixed(3)}`
        : '';
    const signature = normLoc ? `${normName}|loc:${normLoc}` : `${normName}|geo:${coordBucket}`;

    const existing = dedupedBySignature.get(signature);
    if (!existing) {
      dedupedBySignature.set(signature, lead);
    } else if (scoreLeadRichness(lead) > scoreLeadRichness(existing)) {
      dedupedBySignature.set(signature, {
        ...lead,
        phone: lead.phone ?? existing.phone,
        websiteUrl: lead.websiteUrl ?? existing.websiteUrl,
        address: lead.address ?? existing.address,
        locality: lead.locality ?? existing.locality,
      });
    } else {
      dedupedBySignature.set(signature, {
        ...existing,
        phone: existing.phone ?? lead.phone,
        websiteUrl: existing.websiteUrl ?? lead.websiteUrl,
        address: existing.address ?? lead.address,
        locality: existing.locality ?? lead.locality,
      });
    }
  }

  return Array.from(dedupedBySignature.values());
}

/**
 * Queries OpenStreetMap Overpass API (with automatic fallback mirror & 20s timeout)
 * to legally discover public car showroom / dealer POIs in a Kerala district.
 */
export async function discoverShowroomsViaOverpass(
  district: string,
  state = 'Kerala',
  fetchImpl: typeof fetch = globalThis.fetch,
): Promise<DiscoveredDealerLead[]> {
  const query = buildOverpassDealerQuery(district);
  const endpoints = [OVERPASS_PRIMARY_URL, OVERPASS_FALLBACK_URL] as const;
  let lastError: unknown;

  for (const endpoint of endpoints) {
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), OVERPASS_TIMEOUT_MS);
    try {
      const response = await fetchImpl(endpoint, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/x-www-form-urlencoded; charset=UTF-8',
          Accept: 'application/json',
          'User-Agent': OVERPASS_USER_AGENT,
        },
        body: `data=${encodeURIComponent(query)}`,
        signal: controller.signal,
      });

      if (!response.ok) {
        lastError = new Error(`Overpass endpoint ${endpoint} returned HTTP ${response.status}`);
        continue;
      }

      const payload = (await response.json()) as { elements?: unknown };
      const elements = Array.isArray(payload?.elements)
        ? (payload.elements as OverpassElement[])
        : [];
      return parseOverpassElements(elements, district, state);
    } catch (err) {
      lastError = err;
    } finally {
      clearTimeout(timer);
    }
  }

  throw new Error(
    `Failed to discover showrooms via Overpass API for district "${district}": ${
      lastError instanceof Error ? lastError.message : String(lastError)
    }`,
  );
}
