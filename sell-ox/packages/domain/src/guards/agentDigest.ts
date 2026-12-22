import { createHash, timingSafeEqual } from 'node:crypto';
import { DomainError } from '../errors/DomainError.js';

/**
 * Deterministic canonical JSON serializer:
 * - object keys sorted lexicographically at every depth
 * - object entries with `undefined` values omitted
 * - `Date` values serialized via `.toISOString()`
 * - non-finite numbers rejected
 */
export function canonicalizeJson(value: unknown): string {
  if (value === null) {
    return 'null';
  }

  const valueType = typeof value;
  if (valueType === 'boolean' || valueType === 'string') {
    return JSON.stringify(value);
  }

  if (valueType === 'number') {
    if (!Number.isFinite(value)) {
      throw DomainError.validation('Payload cannot contain non-finite numbers', [
        { field: 'payload', issue: 'non_finite_number', message: 'NaN and Infinity are disallowed' },
      ]);
    }
    return JSON.stringify(value);
  }

  if (valueType === 'undefined') {
    return 'null';
  }

  if (value instanceof Date) {
    if (Number.isNaN(value.getTime())) {
      throw DomainError.validation('Payload cannot contain invalid Date values', [
        { field: 'payload', issue: 'invalid_date', message: 'Invalid Date encountered' },
      ]);
    }
    return JSON.stringify(value.toISOString());
  }

  if (Array.isArray(value)) {
    const serializedItems = value.map((item) =>
      item === undefined ? 'null' : canonicalizeJson(item),
    );
    return `[${serializedItems.join(',')}]`;
  }

  if (valueType === 'object') {
    const record = value as Record<string, unknown>;
    const sortedKeys = Object.keys(record)
      .filter((key) => record[key] !== undefined)
      .sort();
    const entries = sortedKeys.map(
      (key) => `${JSON.stringify(key)}:${canonicalizeJson(record[key])}`,
    );
    return `{${entries.join(',')}}`;
  }

  throw DomainError.validation(`Unsupported value type "${valueType}" in canonical payload`, [
    { field: 'payload', issue: 'unsupported_type', message: `Cannot serialize type ${valueType}` },
  ]);
}

/**
 * Computes the deterministic SHA-256 hex digest of any JSON-compatible payload.
 */
export function computePayloadDigest(payload: unknown): string {
  const canonical = canonicalizeJson(payload);
  return createHash('sha256').update(canonical, 'utf8').digest('hex');
}

/**
 * Verifies two SHA-256 payload digests in constant time.
 * Raises `DomainError` (`CONFLICT`) on mismatch for HITL `AgentAction` integrity.
 */
export function assertPayloadDigestMatches(expectedDigest: string, actualDigest: string): void {
  const expectedBuf = Buffer.from(expectedDigest, 'utf8');
  const actualBuf = Buffer.from(actualDigest, 'utf8');

  const matches =
    expectedBuf.length === actualBuf.length &&
    expectedBuf.length > 0 &&
    timingSafeEqual(expectedBuf, actualBuf);

  if (!matches) {
    throw DomainError.conflict('AgentAction payload digest mismatch', {
      messageKey: 'errors.agent_action_digest_mismatch',
      details: [
        {
          field: 'payloadDigest',
          issue: 'digest_mismatch',
          message: 'Payload digest does not match the approved snapshot',
        },
      ],
    });
  }
}
