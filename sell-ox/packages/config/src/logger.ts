import pino, { type DestinationStream, type Logger, type LoggerOptions } from 'pino';
import type { LogLevel, NodeEnv } from './env.js';

export type { DestinationStream, Logger };

/**
 * Canonical PII, credential, auth-token & private-coordinate redaction paths
 * enforced across `api/`, `workers/`, and `mcp/` (02 §6.5, 13 §6.1, 00 D-20 & D-26).
 *
 * Includes explicit header paths plus top-level (`field`), 1-level (`*.field`),
 * and 2-level (`*.*.field`) `fast-redact` wildcards so secrets and exact private
 * locations never reach stdout regardless of log payload nesting.
 */
const SENSITIVE_FIELD_NAMES = [
  'authorization',
  'cookie',
  'otp',
  'otpCode',
  'staticOtp',
  'APP_REVIEW_STATIC_OTP',
  'code',
  'token',
  'accessToken',
  'refreshToken',
  'pat',
  'phone',
  'phoneE164',
  'email',
  'secret',
  'password',
  'exactLocation',
  'location',
] as const;

export const LOGGER_REDACT_PATHS: readonly string[] = Object.freeze([
  'req.headers.authorization',
  'req.headers.cookie',
  'req.headers["x-internal-service-token"]',
  'headers["x-internal-service-token"]',
  'body.location',
  ...SENSITIVE_FIELD_NAMES.map((field) => `*.${field}`),
  ...SENSITIVE_FIELD_NAMES,
  ...SENSITIVE_FIELD_NAMES.map((field) => `*.*.${field}`),
]);

export const DEFAULT_REDACT_CENSOR = '[REDACTED]' as const;

export interface CreateLoggerOptions {
  readonly service?: string | undefined;
  readonly env?: NodeEnv | string | undefined;
  readonly level?: LogLevel | undefined;
  readonly censor?: string | undefined;
  readonly additionalRedactPaths?: readonly string[] | undefined;
  readonly base?: Readonly<Record<string, unknown>> | undefined;
  readonly destination?: DestinationStream | undefined;
}

/**
 * Creates a structured JSON Pino logger configured with Sell-Ox's mandatory
 * PII, token, OTP, and private-coordinate redaction paths.
 */
export function createLogger(options: CreateLoggerOptions = {}): Logger {
  const service = options.service ?? 'sellox';
  const env = options.env ?? process.env.NODE_ENV ?? 'development';
  const level = options.level ?? 'info';
  const censor = options.censor ?? DEFAULT_REDACT_CENSOR;

  const redactPaths = options.additionalRedactPaths
    ? Array.from(new Set([...LOGGER_REDACT_PATHS, ...options.additionalRedactPaths]))
    : [...LOGGER_REDACT_PATHS];

  const pinoOptions: LoggerOptions = {
    name: service,
    level,
    timestamp: pino.stdTimeFunctions.isoTime,
    formatters: {
      level: (label) => ({ level: label }),
    },
    base: {
      service,
      env,
      ...(options.base ?? {}),
    },
    redact: {
      paths: redactPaths,
      censor,
      remove: false,
    },
  };

  if (options.destination !== undefined) {
    return pino(pinoOptions, options.destination);
  }

  return pino(pinoOptions);
}
