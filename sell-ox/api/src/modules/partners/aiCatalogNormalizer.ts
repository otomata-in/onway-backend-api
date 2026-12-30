import { createHash } from 'node:crypto';
import { z } from 'zod';
import {
  type NormalizedVehicleRecord,
  parseIndianPriceInr,
  parseVehicleCsv,
  parseWhatsappCarBroadcast,
} from './catalogIngestion.js';

export const DEFAULT_GEMINI_NORMALIZER_MODEL = 'gemini-2.5-flash-lite';
export const MAX_AI_NORMALIZER_CHARS = 24_000;
const GEMINI_TIMEOUT_MS = 20_000;

export interface AiNormalizeCatalogOptions {
  readonly rawText: string;
  readonly formatHint?: 'WHATSAPP' | 'CSV' | 'AUTO' | undefined;
  readonly defaultLocality?: string | undefined;
  readonly geminiApiKey?: string | undefined;
  readonly geminiModel?: string | undefined;
  readonly fetchImpl?: typeof fetch | undefined;
}

export interface AiNormalizeCatalogResult {
  readonly items: NormalizedVehicleRecord[];
  readonly engine: 'ai_gemini' | 'deterministic_fallback';
  readonly warnings: string[];
}

function countDelimiterOutsideQuotes(line: string, delimiter: ',' | '\t'): number {
  let count = 0;
  let inQuotes = false;
  for (let i = 0; i < line.length; i++) {
    const ch = line[i]!;
    if (ch === '"') {
      if (inQuotes && line[i + 1] === '"') {
        i++;
      } else {
        inQuotes = !inQuotes;
      }
    } else if (!inQuotes && ch === delimiter) {
      count++;
    }
  }
  return count;
}

/**
 * Detects whether raw input text looks like structured CSV/TSV (`>= 2` lines with
 * consistent comma or tab delimiters) vs free-form WhatsApp / disordered stock text.
 */
export function detectInputFormat(
  rawText: string,
  formatHint: 'WHATSAPP' | 'CSV' | 'AUTO' = 'AUTO',
): 'CSV' | 'WHATSAPP' {
  if (formatHint === 'CSV') {
    return 'CSV';
  }
  if (formatHint === 'WHATSAPP') {
    return 'WHATSAPP';
  }

  const lines = rawText
    .replace(/^\uFEFF/, '')
    .split(/\r?\n/)
    .map((line) => line.trim())
    .filter((line) => line.length > 0);

  if (lines.length < 2) {
    return 'WHATSAPP';
  }

  const sample = lines.slice(0, 10);
  const header = sample[0]!;
  const dataLines = sample.slice(1);

  for (const delimiter of ['\t', ','] as const) {
    const headerCount = countDelimiterOutsideQuotes(header, delimiter);
    if (headerCount < 1) {
      continue;
    }

    if (headerCount >= 2) {
      const consistentCount = dataLines.filter((line) => {
        const c = countDelimiterOutsideQuotes(line, delimiter);
        return c >= 2 && Math.abs(c - headerCount) <= 1;
      }).length;
      if (consistentCount / dataLines.length >= 0.7) {
        return 'CSV';
      }
    } else {
      // 2-column CSV/TSV: require exact match on every sampled line and header-like first row
      const looksLikeCarPost = /\b20(?:0[5-9]|1[0-9]|2[0-6])\b|₹|\blakh\b|\blac\b/i.test(header);
      if (
        !looksLikeCarPost &&
        dataLines.every((line) => countDelimiterOutsideQuotes(line, delimiter) === headerCount)
      ) {
        return 'CSV';
      }
    }
  }

  return 'WHATSAPP';
}

function tsvToCsvIfNeeded(rawText: string): string {
  const lines = rawText
    .replace(/^\uFEFF/, '')
    .split(/\r?\n/)
    .filter((line) => line.trim().length > 0);
  if (lines.length < 2) {
    return rawText;
  }
  const firstTabs = countDelimiterOutsideQuotes(lines[0]!, '\t');
  const firstCommas = countDelimiterOutsideQuotes(lines[0]!, ',');
  if (firstTabs >= 1 && firstTabs > firstCommas) {
    return lines
      .map((line) =>
        line
          .split('\t')
          .map((cell) => {
            const trimmed = cell.trim();
            if (trimmed.includes(',') || trimmed.includes('"')) {
              return `"${trimmed.replace(/"/g, '""')}"`;
            }
            return trimmed;
          })
          .join(','),
      )
      .join('\n');
  }
  return rawText;
}

function buildNormalizerPrompt(
  rawText: string,
  detectedFormat: 'CSV' | 'WHATSAPP',
  defaultLocality?: string,
): string {
  const localityHint = defaultLocality
    ? `If a vehicle's locality/city is not explicitly mentioned, use "${defaultLocality}".`
    : 'If a vehicle locality/city is not mentioned, set "locality" to null.';

  return [
    'You are an expert Indian used-car dealership inventory normalizer for Kerala and India.',
    `The input below (detected format: ${detectedFormat}) may be ANY disordered dealer stock text:`,
    '- English, Malayalam, or Manglish (Malayalam written in English letters)',
    '- Emoji-heavy WhatsApp forwards or multi-line broadcasts',
    '- Non-standard CSV/TSV/Excel sheets with custom headers like "Expected Rate", "Running", "Place", "Reg No", "Single Hand", "Model", "Remarks", etc.',
    '',
    'Parse every real vehicle listing into a strict JSON object with the exact shape:',
    '{',
    '  "items": [',
    '    {',
    '      "externalSku": "string or null (preserve existing SKU/stock ID if present, else null)",',
    '      "title": "Clean English title, e.g. 2019 Maruti Swift VXI",',
    '      "brand": "Canonical brand name or null, e.g. Maruti Suzuki, Hyundai, Toyota",',
    '      "model": "Model name or null, e.g. Swift, Creta, Innova Crysta",',
    '      "variant": "Trim/variant or null, e.g. VXI, SX, GX",',
    '      "year": 2019,',
    '      "fuelType": "Petrol | Diesel | CNG | Electric | Hybrid | null",',
    '      "transmission": "Manual | Automatic | AMT | CVT | DCT | null",',
    '      "odometerKm": 42000,',
    '      "owners": 1,',
    '      "registrationCode": "KL-08 or null",',
    '      "priceInr": 545000,',
    '      "locality": "Thrissur or null",',
    '      "status": "ACTIVE or SOLD",',
    '      "description": "Clean English summary of condition, service history, features, etc."',
    '    }',
    '  ]',
    '}',
    '',
    'Rules:',
    '1. ALWAYS translate Malayalam and Manglish text into clean, natural English in "title" and "description".',
    '2. Convert Indian price expressions (e.g. "5.45L", "8.75 asking", "12.5 Lakh", "1.2 Cr", "₹5,45,000") into exact integer INR in "priceInr".',
    '3. Convert odometer shorthand (e.g. "42k", "42,000 km", "42000 running") into exact integer km in "odometerKm".',
    '4. Convert owner text ("Single Hand", "1st owner", "ottakai", "second owner") into an integer in "owners".',
    '5. Normalize RTO registration codes (e.g. "KL 08", "KL08", "kl-8") to "KL-08".',
    '6. Set "status" to "SOLD" if the text says sold, sold out, booked, advance received, or unavailable; otherwise "ACTIVE".',
    `7. ${localityHint}`,
    '8. Ignore greetings, dealer headers, contact-only lines, or non-vehicle chatter. Return valid JSON ONLY.',
    '',
    'RAW INPUT:',
    rawText,
  ].join('\n');
}

const NullableTrimmedString = z
  .union([z.string(), z.number(), z.null(), z.undefined()])
  .transform((val) => {
    if (val === null || val === undefined) return null;
    const str = String(val).trim();
    return str.length > 0 ? str : null;
  });

const NullableInt = (min: number, max: number) =>
  z.union([z.number(), z.string(), z.null(), z.undefined()]).transform((val) => {
    if (val === null || val === undefined) return null;
    if (typeof val === 'number') {
      if (!Number.isFinite(val)) return null;
      const rounded = Math.round(val);
      return rounded >= min && rounded <= max ? rounded : null;
    }
    const text = val.trim();
    if (!text) return null;
    const kMatch = /^(\d+(?:\.\d+)?)\s*k$/i.exec(text);
    const num = kMatch?.[1]
      ? Math.round(Number(kMatch[1]) * 1000)
      : Number(text.replace(/[^0-9.-]/g, ''));
    if (!Number.isFinite(num)) return null;
    const rounded = Math.round(num);
    return rounded >= min && rounded <= max ? rounded : null;
  });

const RawAiVehicleItemSchema = z.object({
  externalSku: NullableTrimmedString.optional(),
  title: NullableTrimmedString.optional(),
  brand: NullableTrimmedString.optional(),
  model: NullableTrimmedString.optional(),
  variant: NullableTrimmedString.optional(),
  year: NullableInt(1980, 2030).optional(),
  fuelType: NullableTrimmedString.optional(),
  transmission: NullableTrimmedString.optional(),
  odometerKm: NullableInt(0, 5_000_000).optional(),
  owners: NullableInt(1, 10).optional(),
  registrationCode: NullableTrimmedString.optional(),
  priceInr: z.union([z.number(), z.string(), z.null(), z.undefined()]).transform((val) => {
    if (typeof val === 'number' && Number.isFinite(val)) {
      return Math.round(val);
    }
    if (typeof val === 'string') {
      return parseIndianPriceInr(val);
    }
    return 0;
  }),
  locality: NullableTrimmedString.optional(),
  status: z
    .union([z.string(), z.null(), z.undefined()])
    .transform((val): 'ACTIVE' | 'SOLD' => {
      const upper = (val ?? '').trim().toUpperCase();
      if (
        upper === 'SOLD' ||
        upper === 'SOLD_OUT' ||
        upper === 'SOLDOUT' ||
        upper === 'BOOKED' ||
        upper === 'UNAVAILABLE'
      ) {
        return 'SOLD';
      }
      return 'ACTIVE';
    }),
  description: NullableTrimmedString.optional(),
  imageUrls: z.array(z.string().url()).max(20).optional(),
});

const RawAiCatalogResponseSchema = z.object({
  items: z.array(RawAiVehicleItemSchema),
});

function extractGeminiJsonText(payload: unknown): string | null {
  if (typeof payload !== 'object' || payload === null) {
    return null;
  }
  const candidates = (payload as { candidates?: unknown }).candidates;
  if (!Array.isArray(candidates) || candidates.length === 0) {
    return null;
  }
  const first = candidates[0] as { content?: { parts?: unknown } } | undefined;
  const parts = first?.content?.parts;
  if (!Array.isArray(parts)) {
    return null;
  }
  const joined = parts
    .map((part) =>
      typeof part === 'object' && part !== null && typeof (part as { text?: unknown }).text === 'string'
        ? (part as { text: string }).text
        : '',
    )
    .join('')
    .trim();

  if (!joined) {
    return null;
  }

  // Strip optional markdown code fences if present
  const fenced = /^```(?:json)?\s*([\s\S]*?)\s*```$/i.exec(joined);
  return fenced?.[1]?.trim() ?? joined;
}

function buildDeterministicAiSku(fields: {
  title: string;
  brand: string | null;
  model: string | null;
  variant: string | null;
  year: number | null;
  registrationCode: string | null;
  fuelType: string | null;
}): string {
  const seed = [
    fields.year ?? '',
    (fields.brand ?? '').toLowerCase(),
    (fields.model ?? '').toLowerCase(),
    (fields.variant ?? '').toLowerCase(),
    (fields.registrationCode ?? '').toLowerCase(),
    (fields.fuelType ?? '').toLowerCase(),
    fields.title.toLowerCase(),
  ].join('|');

  return `ai-${createHash('sha256').update(seed).digest('hex').slice(0, 12)}`;
}

/**
 * Hybrid AI Smart Normalizer for disordered Indian used-car stock text and custom CSVs.
 * Uses Gemini structured JSON output when configured and falls back seamlessly to the
 * deterministic CSV / WhatsApp parser on missing API key, HTTP error, timeout, or invalid output.
 */
export async function normalizeDisorderedCatalogWithAi(
  opts: AiNormalizeCatalogOptions,
): Promise<AiNormalizeCatalogResult> {
  const warnings: string[] = [];
  const trimmed = opts.rawText.trim();
  if (trimmed.length === 0) {
    return {
      items: [],
      engine: 'deterministic_fallback',
      warnings,
    };
  }

  let inputText = trimmed;
  if (inputText.length > MAX_AI_NORMALIZER_CHARS) {
    inputText = inputText.slice(0, MAX_AI_NORMALIZER_CHARS);
    warnings.push(
      `Input exceeded ${MAX_AI_NORMALIZER_CHARS} characters and was truncated for normalization.`,
    );
  }

  const detectedFormat = detectInputFormat(inputText, opts.formatHint ?? 'AUTO');
  const defaultLocality = opts.defaultLocality?.trim() || null;

  const runFallback = (reason: string): AiNormalizeCatalogResult => {
    warnings.push(reason);
    const rawItems =
      detectedFormat === 'CSV'
        ? parseVehicleCsv(tsvToCsvIfNeeded(inputText))
        : parseWhatsappCarBroadcast(inputText);

    const items = defaultLocality
      ? rawItems.map((item) => (item.locality ? item : { ...item, locality: defaultLocality }))
      : rawItems;

    return {
      items,
      engine: 'deterministic_fallback',
      warnings,
    };
  };

  const apiKey = opts.geminiApiKey?.trim();
  if (!apiKey) {
    return runFallback('Gemini API key is not configured; used deterministic parser fallback.');
  }

  const model = opts.geminiModel?.trim() || DEFAULT_GEMINI_NORMALIZER_MODEL;
  const fetchImpl = opts.fetchImpl ?? globalThis.fetch;
  const url = `https://generativelanguage.googleapis.com/v1beta/models/${encodeURIComponent(
    model,
  )}:generateContent?key=${encodeURIComponent(apiKey)}`;

  let response: Response;
  try {
    response = await fetchImpl(url, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Accept: 'application/json',
      },
      body: JSON.stringify({
        contents: [
          {
            role: 'user',
            parts: [
              {
                text: buildNormalizerPrompt(
                  inputText,
                  detectedFormat,
                  defaultLocality ?? undefined,
                ),
              },
            ],
          },
        ],
        generationConfig: {
          responseMimeType: 'application/json',
          temperature: 0.1,
        },
      }),
      signal: AbortSignal.timeout(GEMINI_TIMEOUT_MS),
    });
  } catch (err) {
    const detail = err instanceof Error ? err.message : 'Network or timeout error';
    return runFallback(`Gemini request failed (${detail}); used deterministic parser fallback.`);
  }

  if (!response.ok) {
    return runFallback(
      `Gemini returned HTTP ${response.status}; used deterministic parser fallback.`,
    );
  }

  let payload: unknown;
  try {
    payload = await response.json();
  } catch {
    return runFallback('Gemini response was not valid JSON; used deterministic parser fallback.');
  }

  const jsonText = extractGeminiJsonText(payload);
  if (!jsonText) {
    return runFallback('Gemini returned empty output; used deterministic parser fallback.');
  }

  let parsedJson: unknown;
  try {
    parsedJson = JSON.parse(jsonText);
  } catch {
    return runFallback(
      'Gemini structured output could not be parsed as JSON; used deterministic parser fallback.',
    );
  }

  const candidatePayload = Array.isArray(parsedJson) ? { items: parsedJson } : parsedJson;
  const validated = RawAiCatalogResponseSchema.safeParse(candidatePayload);
  if (!validated.success) {
    return runFallback(
      'Gemini output failed schema validation; used deterministic parser fallback.',
    );
  }

  const items: NormalizedVehicleRecord[] = [];
  const usedSkus = new Set<string>();
  let droppedInvalidPrice = 0;

  for (const raw of validated.data.items) {
    if (!Number.isFinite(raw.priceInr) || raw.priceInr <= 0) {
      droppedInvalidPrice++;
      continue;
    }

    const brand = raw.brand ?? null;
    const modelName = raw.model ?? null;
    const variant = raw.variant ?? null;
    const year = raw.year ?? null;
    const fuelType = raw.fuelType ?? null;
    const transmission = raw.transmission ?? null;
    const odometerKm = raw.odometerKm ?? null;
    const owners = raw.owners ?? null;
    const registrationCode = raw.registrationCode ?? null;
    const locality = raw.locality ?? defaultLocality;

    const computedTitle =
      raw.title ||
      [year ? String(year) : '', brand ?? '', modelName ?? '', variant ?? '']
        .filter(Boolean)
        .join(' ')
        .trim();

    if (!computedTitle) {
      continue;
    }

    const title = computedTitle.slice(0, 200);
    const baseSku =
      raw.externalSku?.slice(0, 120) ||
      buildDeterministicAiSku({
        title,
        brand,
        model: modelName,
        variant,
        year,
        registrationCode,
        fuelType,
      });

    let externalSku = baseSku;
    let suffix = 2;
    while (usedSkus.has(externalSku)) {
      externalSku = `${baseSku}-${suffix++}`;
    }
    usedSkus.add(externalSku);

    const description = (raw.description || title).slice(0, 4000);

    items.push({
      externalSku,
      title,
      brand,
      model: modelName,
      variant,
      year,
      fuelType,
      transmission,
      odometerKm,
      owners,
      registrationCode,
      priceInr: raw.priceInr,
      locality,
      status: raw.status,
      description,
      ...(raw.imageUrls && raw.imageUrls.length > 0 ? { imageUrls: raw.imageUrls } : {}),
    });
  }

  if (droppedInvalidPrice > 0) {
    warnings.push(
      `Dropped ${droppedInvalidPrice} item(s) with missing or non-positive priceInr.`,
    );
  }

  if (items.length === 0) {
    return runFallback(
      'Gemini returned no valid vehicle items; used deterministic parser fallback.',
    );
  }

  return {
    items,
    engine: 'ai_gemini',
    warnings,
  };
}
