/**
 * Zero-leak MCP DTO redactor and response bounding helpers (`05 §4.1`, `05 §4.3`, `11 §9.1`).
 *
 * Strips seller PII, private/exact coordinates, internal risk details, password/token hashes,
 * and `boundary` polygons on `APPROXIMATE` listings. Enforces `limit <= 20` bounded responses.
 */

export const DEFAULT_MCP_LIST_LIMIT = 10 as const;
export const MAX_MCP_LIST_LIMIT = 20 as const;

/**
 * Keys unconditionally stripped from every MCP tool/resource payload regardless of nesting depth.
 */
export const FORBIDDEN_MCP_FIELDS: ReadonlySet<string> = new Set([
  'phone',
  'phoneE164',
  'phone_e164',
  'email',
  'location',
  'exactLocation',
  'exact_location',
  'exactLat',
  'exact_lat',
  'exactLng',
  'exact_lng',
  'riskScore',
  'risk_score',
  'passwordHash',
  'password_hash',
  'tokenHash',
  'token_hash',
]);

const RISK_SIGNAL_PARENT_KEYS: ReadonlySet<string> = new Set([
  'riskSignal',
  'riskSignals',
  'risk_signal',
  'risk_signals',
]);

const BOUNDED_ARRAY_KEYS: ReadonlySet<string> = new Set([
  'items',
  'listings',
  'results',
]);

function isPlainObject(value: unknown): value is Record<string, unknown> {
  if (typeof value !== 'object' || value === null || Array.isArray(value)) {
    return false;
  }
  if (value instanceof Date || value instanceof RegExp) {
    return false;
  }
  const proto = Object.getPrototypeOf(value) as unknown;
  return proto === Object.prototype || proto === null;
}

function isApproximatePrecisionObject(obj: Record<string, unknown>): boolean {
  const topPrecision = obj.locationPrecision ?? obj.location_precision ?? obj.precision;
  if (typeof topPrecision === 'string' && topPrecision.toUpperCase() === 'APPROXIMATE') {
    return true;
  }

  const publicLocation = obj.publicLocation ?? obj.public_location;
  if (isPlainObject(publicLocation)) {
    const nestedPrecision = publicLocation.precision;
    if (typeof nestedPrecision === 'string' && nestedPrecision.toUpperCase() === 'APPROXIMATE') {
      return true;
    }
  }

  return false;
}

function isRiskSignalObject(obj: Record<string, unknown>, parentKey?: string): boolean {
  if (parentKey !== undefined && RISK_SIGNAL_PARENT_KEYS.has(parentKey)) {
    return true;
  }
  return (
    'signalType' in obj ||
    'signal_type' in obj ||
    (('riskLevel' in obj || 'risk_level' in obj) && 'details' in obj)
  );
}

/**
 * Clamps any requested MCP list/search `limit` into `[1, MAX_MCP_LIST_LIMIT]` (`<= 20`).
 */
export function clampMcpLimit(limit?: number | null): number {
  if (limit === undefined || limit === null || !Number.isFinite(limit)) {
    return DEFAULT_MCP_LIST_LIMIT;
  }
  const floored = Math.floor(limit);
  if (floored < 1) {
    return 1;
  }
  return Math.min(floored, MAX_MCP_LIST_LIMIT);
}

function redactNode(
  value: unknown,
  seen: WeakSet<object>,
  parentKey?: string,
  maxItems?: number,
): unknown {
  if (value === null || value === undefined || typeof value !== 'object') {
    return value;
  }
  if (value instanceof Date) {
    return value;
  }
  if (seen.has(value)) {
    return undefined;
  }
  seen.add(value);

  if (Array.isArray(value)) {
    const slice = maxItems !== undefined && parentKey !== undefined && BOUNDED_ARRAY_KEYS.has(parentKey)
      ? value.slice(0, maxItems)
      : value;
    return slice.map((item) => redactNode(item, seen, parentKey, maxItems));
  }

  if (!isPlainObject(value)) {
    return value;
  }

  const hideBoundary = isApproximatePrecisionObject(value);
  const stripSignalDetails = isRiskSignalObject(value, parentKey);

  const out: Record<string, unknown> = {};
  for (const [key, entry] of Object.entries(value)) {
    if (FORBIDDEN_MCP_FIELDS.has(key)) {
      continue;
    }
    if (hideBoundary && key === 'boundary') {
      continue;
    }
    if (stripSignalDetails && key === 'details') {
      continue;
    }
    out[key] = redactNode(entry, seen, key, maxItems);
  }
  return out;
}

/**
 * Deeply clones and strips all forbidden PII, exact-location, secret-hash, `RiskSignal.details`,
 * and `APPROXIMATE` `boundary` fields from any MCP DTO.
 */
export function redactDto<T>(value: T): T {
  return redactNode(value, new WeakSet<object>()) as T;
}

/**
 * Bounds an array to `clampMcpLimit(limit)` (`<= 20`) and redacts every element.
 */
export function redactBoundedList<T>(items: readonly T[], limit?: number): T[] {
  const cap = clampMcpLimit(limit);
  return items.slice(0, cap).map((item) => redactDto(item));
}

export interface RedactResponseOptions {
  /** Maximum number of items returned for bounded list responses (`1..20`, default `20`). */
  readonly limit?: number;
}

/**
 * Applies zero-leak DTO redaction and enforces `limit <= 20` bounding on top-level arrays
 * or `items` / `listings` / `results` collections.
 */
export function redactToolResponse<T>(payload: T, options: RedactResponseOptions = {}): T {
  const cap = clampMcpLimit(options.limit ?? MAX_MCP_LIST_LIMIT);
  if (Array.isArray(payload)) {
    return payload.slice(0, cap).map((item) => redactDto(item)) as T;
  }
  return redactNode(payload, new WeakSet<object>(), undefined, cap) as T;
}
