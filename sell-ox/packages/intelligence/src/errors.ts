import type { ErrorCode } from '@sellox/contracts';

/**
 * Canonical Intelligence error categories (`11_INTELLIGENCE_TRUST_SAFETY.md §1.2, §1.6`).
 */
export type IntelligenceErrorKind =
  | 'TIMEOUT'
  | 'RATE_LIMITED'
  | 'SCHEMA_INVALID'
  | 'SAFETY_BLOCKED'
  | 'UPSTREAM_DOWN'
  | 'CIRCUIT_OPEN'
  | 'CONFIGURATION_ERROR';

export interface IntelligenceErrorOptions {
  readonly operation?: string;
  readonly statusCode?: number;
  readonly retryable?: boolean;
  readonly errorCode?: ErrorCode;
  readonly cause?: unknown;
}

function defaultErrorCodeForKind(kind: IntelligenceErrorKind): ErrorCode {
  switch (kind) {
    case 'RATE_LIMITED':
      return 'RATE_LIMITED';
    case 'SAFETY_BLOCKED':
      return 'VALIDATION_ERROR';
    case 'CONFIGURATION_ERROR':
      return 'INTERNAL_ERROR';
    case 'TIMEOUT':
    case 'SCHEMA_INVALID':
    case 'UPSTREAM_DOWN':
    case 'CIRCUIT_OPEN':
      return 'UPSTREAM_UNAVAILABLE';
  }
}

function defaultRetryableForKind(kind: IntelligenceErrorKind): boolean {
  switch (kind) {
    case 'TIMEOUT':
    case 'RATE_LIMITED':
    case 'UPSTREAM_DOWN':
      return true;
    case 'SCHEMA_INVALID':
    case 'SAFETY_BLOCKED':
    case 'CIRCUIT_OPEN':
    case 'CONFIGURATION_ERROR':
      return false;
  }
}

/**
 * Base typed error thrown by `@sellox/intelligence` providers & resilience wrappers.
 */
export class IntelligenceError extends Error {
  public readonly kind: IntelligenceErrorKind;
  public readonly errorCode: ErrorCode;
  public readonly retryable: boolean;
  public readonly operation?: string;
  public readonly statusCode?: number;

  constructor(
    kind: IntelligenceErrorKind,
    message: string,
    options?: IntelligenceErrorOptions,
  ) {
    super(message, options?.cause !== undefined ? { cause: options.cause } : undefined);
    this.name = 'IntelligenceError';
    Object.setPrototypeOf(this, new.target.prototype);

    this.kind = kind;
    this.errorCode = options?.errorCode ?? defaultErrorCodeForKind(kind);
    this.retryable = options?.retryable ?? defaultRetryableForKind(kind);
    if (options?.operation !== undefined) {
      this.operation = options.operation;
    }
    if (options?.statusCode !== undefined) {
      this.statusCode = options.statusCode;
    }
  }
}

/**
 * Thrown immediately when the `CircuitBreaker` is `OPEN` (or `HALF_OPEN` probe slot full),
 * preventing cascade overload against an unhealthy AI upstream (`11 §1.6`).
 */
export class CircuitOpenError extends IntelligenceError {
  public readonly retryAfterMs: number;
  public readonly circuitState: 'OPEN' | 'HALF_OPEN';

  constructor(
    retryAfterMs: number,
    options?: {
      readonly operation?: string;
      readonly circuitState?: 'OPEN' | 'HALF_OPEN';
    },
  ) {
    const state = options?.circuitState ?? 'OPEN';
    const opPrefix = options?.operation ? `[${options.operation}] ` : '';
    super(
      'CIRCUIT_OPEN',
      `${opPrefix}Intelligence circuit breaker is ${state}; retry after ${Math.max(0, Math.ceil(retryAfterMs))}ms`,
      {
        ...(options?.operation !== undefined ? { operation: options.operation } : {}),
        statusCode: 503,
        retryable: false,
        errorCode: 'UPSTREAM_UNAVAILABLE',
      },
    );
    this.name = 'CircuitOpenError';
    this.retryAfterMs = Math.max(0, retryAfterMs);
    this.circuitState = state;
  }
}

/**
 * Thrown when an AI provider call exceeds its per-feature timeout budget (`11 §1.4 D`).
 */
export class AiTimeoutError extends IntelligenceError {
  public readonly timeoutMs: number;

  constructor(
    timeoutMs: number,
    options?: {
      readonly operation?: string;
      readonly cause?: unknown;
    },
  ) {
    const opPrefix = options?.operation ? `[${options.operation}] ` : '';
    super('TIMEOUT', `${opPrefix}AI provider operation timed out after ${timeoutMs}ms`, {
      ...(options?.operation !== undefined ? { operation: options.operation } : {}),
      ...(options?.cause !== undefined ? { cause: options.cause } : {}),
      statusCode: 504,
      retryable: true,
      errorCode: 'UPSTREAM_UNAVAILABLE',
    });
    this.name = 'AiTimeoutError';
    this.timeoutMs = timeoutMs;
  }
}

/**
 * Thrown when upstream LLM JSON output is malformed or fails strict Zod schema validation (`11 §1.4 B`).
 */
export class AiSchemaValidationError extends IntelligenceError {
  public readonly validationIssues: readonly string[];
  public readonly rawOutputPreview?: string;

  constructor(
    validationIssues: readonly string[],
    options?: {
      readonly operation?: string;
      readonly rawOutputPreview?: string;
      readonly cause?: unknown;
    },
  ) {
    const opPrefix = options?.operation ? `[${options.operation}] ` : '';
    super(
      'SCHEMA_INVALID',
      `${opPrefix}AI structured output failed schema validation: ${validationIssues.join('; ')}`,
      {
        ...(options?.operation !== undefined ? { operation: options.operation } : {}),
        ...(options?.cause !== undefined ? { cause: options.cause } : {}),
        statusCode: 502,
        retryable: false,
        errorCode: 'UPSTREAM_UNAVAILABLE',
      },
    );
    this.name = 'AiSchemaValidationError';
    this.validationIssues = Object.freeze([...validationIssues]);
    if (options?.rawOutputPreview !== undefined) {
      this.rawOutputPreview = options.rawOutputPreview.slice(0, 240);
    }
  }
}

export function isRetryableIntelligenceError(err: unknown): boolean {
  if (err instanceof IntelligenceError) {
    return err.retryable;
  }
  return false;
}
