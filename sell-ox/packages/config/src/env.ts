import { z } from 'zod';
import {
  EMBEDDING_DIM as CANONICAL_EMBEDDING_DIM,
  LOCAL_DEV_PORTS,
  LOCATION_FUZZING,
} from './constants.js';

/**
 * Canonical service validation profiles so individual services (e.g. `db` migrations,
 * `mcp`, `workers`, `api`) only require their applicable infrastructure secrets while
 * still enforcing strict types and unconditional production fail-closed safety guards.
 */
export const SERVICE_PROFILES = ['all', 'api', 'workers', 'mcp', 'db'] as const;
export type ServiceProfile = (typeof SERVICE_PROFILES)[number];

export interface ParseEnvOptions {
  readonly profile?: ServiceProfile | undefined;
}

/**
 * Fatal error thrown when non-production test/mock/bypass variables are active
 * under `NODE_ENV === "production"`.
 */
export class ProdConfigSecurityError extends Error {
  public readonly violations: readonly string[];

  constructor(violations: readonly string[]) {
    super(
      `FATAL [PROD_FAIL_CLOSED_GUARD]: Unsafe configuration detected under NODE_ENV=production:\n- ${violations.join('\n- ')}`,
    );
    this.name = 'ProdConfigSecurityError';
    this.violations = violations;
  }
}

/**
 * Fatal error thrown when environment variables fail Zod validation.
 */
export class EnvValidationError extends Error {
  public readonly issues: readonly z.ZodIssue[];

  constructor(issues: readonly z.ZodIssue[], profile: ServiceProfile) {
    const formatted = issues
      .map((issue) => `${issue.path.join('.') || '<root>'}: ${issue.message}`)
      .join('\n- ');
    super(`Invalid environment configuration for profile "${profile}":\n- ${formatted}`);
    this.name = 'EnvValidationError';
    this.issues = issues;
  }
}

const trimToUndefined = (val: unknown): unknown => {
  if (typeof val !== 'string') {
    return val;
  }
  const trimmed = val.trim();
  return trimmed.length === 0 ? undefined : trimmed;
};

const optionalNonEmptyString = () => z.preprocess(trimToUndefined, z.string().min(1).optional());

const optionalMinLengthSecret = (name: string, minLen = 32) =>
  z.preprocess(
    trimToUndefined,
    z.string().min(minLen, `${name} must be at least ${minLen} characters`).optional(),
  );

const optionalServiceTokenSchema = (name: string, minLen = 32) =>
  z.preprocess(
    trimToUndefined,
    z
      .string()
      .min(minLen, `${name} must be at least ${minLen} characters`)
      .refine(
        (raw) =>
          raw
            .split(',')
            .map((part) => part.trim())
            .filter((part) => part.length > 0)
            .every((part) => part.length >= minLen),
        {
          message: `${name} entries must each be at least ${minLen} characters`,
        },
      )
      .optional(),
  );

const booleanEnv = (defaultValue: boolean) =>
  z.preprocess((val) => {
    if (typeof val === 'boolean') {
      return val;
    }
    if (val === undefined || val === null) {
      return defaultValue;
    }
    if (typeof val === 'string') {
      const normalized = val.trim().toLowerCase();
      if (normalized === '') {
        return defaultValue;
      }
      if (normalized === 'true' || normalized === '1' || normalized === 'yes') {
        return true;
      }
      if (normalized === 'false' || normalized === '0' || normalized === 'no') {
        return false;
      }
    }
    return val;
  }, z.boolean());

const intPortSchema = (defaultPort: number) =>
  z.preprocess((val) => {
    const cleaned = trimToUndefined(val);
    if (cleaned === undefined) {
      return defaultPort;
    }
    if (typeof cleaned === 'number') {
      return cleaned;
    }
    if (typeof cleaned === 'string' && /^\d+$/.test(cleaned)) {
      return Number(cleaned);
    }
    return cleaned;
  }, z.number().int().min(1).max(65_535));

const intBoundedSchema = (defaultValue: number, min: number, max: number) =>
  z.preprocess((val) => {
    const cleaned = trimToUndefined(val);
    if (cleaned === undefined) {
      return defaultValue;
    }
    if (typeof cleaned === 'number') {
      return cleaned;
    }
    if (typeof cleaned === 'string' && /^-?\d+$/.test(cleaned)) {
      return Number(cleaned);
    }
    return cleaned;
  }, z.number().int().min(min).max(max));

const csvStringArraySchema = (defaultItems: readonly string[] = []) =>
  z.preprocess((val) => {
    if (Array.isArray(val)) {
      return val
        .map((item) => (typeof item === 'string' ? item.trim() : String(item)))
        .filter((item) => item.length > 0);
    }
    const cleaned = trimToUndefined(val);
    if (cleaned === undefined) {
      return [...defaultItems];
    }
    if (typeof cleaned === 'string') {
      return cleaned
        .split(',')
        .map((part) => part.trim())
        .filter((part) => part.length > 0);
    }
    return val;
  }, z.array(z.string().min(1)));

const postgresUrlString = z
  .string()
  .regex(
    /^postgres(?:ql)?:\/\/.+/i,
    'Must be a valid PostgreSQL connection URL (postgres:// or postgresql://)',
  );

const redisUrlString = z
  .string()
  .regex(/^rediss?:\/\/.+/i, 'Must be a valid Redis connection URL (redis:// or rediss://)');

const httpUrlString = z
  .string()
  .url('Must be a valid URL')
  .regex(/^https?:\/\/.+/i, 'Must use http:// or https:// protocol');

export const NODE_ENV_VALUES = ['development', 'test', 'production'] as const;
export type NodeEnv = (typeof NODE_ENV_VALUES)[number];

export const LOG_LEVEL_VALUES = [
  'fatal',
  'error',
  'warn',
  'info',
  'debug',
  'trace',
  'silent',
] as const;
export type LogLevel = (typeof LOG_LEVEL_VALUES)[number];

export const OTP_PROVIDER_VALUES = ['console', 'msg91', 'twilio', 'twofactor'] as const;
export type OtpProvider = (typeof OTP_PROVIDER_VALUES)[number];

export const AI_PROVIDER_VALUES = ['gemini', 'mock'] as const;
export type AiProvider = (typeof AI_PROVIDER_VALUES)[number];

export const FCM_MODE_VALUES = ['fcm', 'mock'] as const;
export type FcmMode = (typeof FCM_MODE_VALUES)[number];

export const PAYMENT_PROVIDER_VALUES = ['mock', 'razorpay'] as const;
export type PaymentProvider = (typeof PAYMENT_PROVIDER_VALUES)[number];

export const MASKED_CALL_PROVIDER_VALUES = ['mock', 'exotel'] as const;
export type MaskedCallProvider = (typeof MASKED_CALL_PROVIDER_VALUES)[number];

export const KYC_PROVIDER_VALUES = ['digilocker', 'manual_review'] as const;
export type KycProvider = (typeof KYC_PROVIDER_VALUES)[number];

export const EMAIL_PROVIDER_VALUES = ['console', 'resend'] as const;
export type EmailProvider = (typeof EMAIL_PROVIDER_VALUES)[number];

export const MOCK_AI_FAULT_VALUES = ['none', 'timeout', 'http_503', 'malformed_json'] as const;
export type MockAiFault = (typeof MOCK_AI_FAULT_VALUES)[number];

export const FORBIDDEN_PROD_APP_REVIEW_OTPS = [
  '000000',
  '111111',
  '123456',
  '654321',
  '999999',
] as const;
const FORBIDDEN_PROD_APP_REVIEW_OTP_SET = new Set<string>(FORBIDDEN_PROD_APP_REVIEW_OTPS);

const baseEnvObjectSchema = z.object({
  NODE_ENV: z.preprocess((v) => trimToUndefined(v) ?? 'development', z.enum(NODE_ENV_VALUES)),
  LOG_LEVEL: z.preprocess((v) => trimToUndefined(v) ?? 'info', z.enum(LOG_LEVEL_VALUES)),

  // Ports (00 §3)
  PORT: intPortSchema(LOCAL_DEV_PORTS.API),
  API_PORT: intPortSchema(LOCAL_DEV_PORTS.API),
  MCP_PORT: intPortSchema(LOCAL_DEV_PORTS.MCP),
  ADMIN_PORT: intPortSchema(LOCAL_DEV_PORTS.ADMIN),

  // Database & Redis (00 §13, 03 §1.3, PCC-13-Env)
  DATABASE_URL: z.preprocess(trimToUndefined, postgresUrlString.optional()),
  DIRECT_URL: z.preprocess(trimToUndefined, postgresUrlString.optional()),
  DB_POOL_LIMIT: intBoundedSchema(10, 1, 200),
  DB_SLOW_QUERY_MS: intBoundedSchema(200, 10, 60_000),
  REDIS_URL: z.preprocess(trimToUndefined, redisUrlString.optional()),
  REDIS_CACHE_URL: z.preprocess(trimToUndefined, redisUrlString.optional()),

  // Cryptographic Secrets & Peppers (>= 32 chars; 00 §13, 02 §6.1-6.2, PCC-13-Env)
  JWT_ACCESS_SECRET: optionalMinLengthSecret('JWT_ACCESS_SECRET', 32),
  JWT_ACCESS_SECRET_PREVIOUS: optionalMinLengthSecret('JWT_ACCESS_SECRET_PREVIOUS', 32),
  JWT_REFRESH_PEPPER: optionalMinLengthSecret('JWT_REFRESH_PEPPER', 32),
  LOCATION_FUZZ_SECRET: optionalMinLengthSecret(
    'LOCATION_FUZZ_SECRET',
    LOCATION_FUZZING.MIN_SECRET_LENGTH,
  ),
  IDENTITY_BAN_PEPPER: optionalMinLengthSecret('IDENTITY_BAN_PEPPER', 32),

  // Auth: OTP & Google OAuth (00 §13, 12 §10)
  OTP_PROVIDER: z.preprocess(trimToUndefined, z.enum(OTP_PROVIDER_VALUES)),
  OTP_PROVIDER_API_KEY: optionalNonEmptyString(),
  // Optional 2Factor.in approved DLT OTP template name (e.g. "sell-ox")
  TWOFACTOR_TEMPLATE_NAME: optionalNonEmptyString(),
  // Required when OTP_PROVIDER="twilio" (Twilio Verify)
  TWILIO_ACCOUNT_SID: optionalNonEmptyString(),
  TWILIO_AUTH_TOKEN: optionalNonEmptyString(),
  TWILIO_VERIFY_SERVICE_SID: optionalNonEmptyString(),
  OTP_BYPASS_TEST_CODE: z.preprocess(
    trimToUndefined,
    z
      .string()
      .regex(/^\d{6}$/, 'OTP_BYPASS_TEST_CODE must be a 6-digit numeric code')
      .optional(),
  ),
  APP_REVIEW_PHONE_E164: z.preprocess(
    trimToUndefined,
    z
      .string()
      .regex(
        /^\+[1-9]\d{9,14}$/,
        'APP_REVIEW_PHONE_E164 must be a valid E.164 phone number (e.g. +919999000111)',
      )
      .optional(),
  ),
  APP_REVIEW_STATIC_OTP: z.preprocess(
    trimToUndefined,
    z
      .string()
      .regex(/^\d{6}$/, 'APP_REVIEW_STATIC_OTP must be a 6-digit numeric code')
      .optional(),
  ),
  GOOGLE_OAUTH_CLIENT_IDS: csvStringArraySchema([]),

  // Object Storage & CDN (00 §13, PCC-13-Env)
  S3_ENDPOINT: z.preprocess(trimToUndefined, httpUrlString.optional()),
  S3_REGION: z.preprocess((v) => trimToUndefined(v) ?? 'auto', z.string().min(1)),
  S3_BUCKET: optionalNonEmptyString(),
  S3_ACCESS_KEY_ID: optionalNonEmptyString(),
  S3_SECRET_ACCESS_KEY: optionalNonEmptyString(),
  S3_FORCE_PATH_STYLE: booleanEnv(false),
  CDN_BASE_URL: z.preprocess(trimToUndefined, httpUrlString.optional()),

  // Intelligence / Gemini (00 §13, 11 §11 ITS-06, 12 §10)
  AI_PROVIDER: z.preprocess((v) => trimToUndefined(v) ?? 'gemini', z.enum(AI_PROVIDER_VALUES)),
  GEMINI_API_KEY: optionalNonEmptyString(),
  GEMINI_TEXT_MODEL: z.preprocess(
    (v) => trimToUndefined(v) ?? 'gemini-2.5-flash',
    z.string().min(1),
  ),
  GEMINI_VISION_MODEL: z.preprocess(
    (v) => trimToUndefined(v) ?? 'gemini-2.5-flash',
    z.string().min(1),
  ),
  GEMINI_EMBED_MODEL: z.preprocess(
    (v) => trimToUndefined(v) ?? 'text-embedding-004',
    z.string().min(1),
  ),
  GEMINI_IMAGE_EMBED_MODEL: z.preprocess(
    (v) => trimToUndefined(v) ?? 'multimodalembedding@001',
    z.string().min(1),
  ),
  EMBEDDING_DIM: z.preprocess(
    (val) => {
      const cleaned = trimToUndefined(val);
      if (cleaned === undefined) {
        return CANONICAL_EMBEDDING_DIM;
      }
      if (typeof cleaned === 'number') {
        return cleaned;
      }
      if (typeof cleaned === 'string' && /^\d+$/.test(cleaned)) {
        return Number(cleaned);
      }
      return cleaned;
    },
    z.literal(CANONICAL_EMBEDDING_DIM, {
      errorMap: () => ({
        message: `EMBEDDING_DIM must equal canonical dimension ${CANONICAL_EMBEDDING_DIM}`,
      }),
    }),
  ),
  MOCK_AI_FAULT: z.preprocess(trimToUndefined, z.enum(MOCK_AI_FAULT_VALUES).optional()),

  // Map Tiles & Routing (00 D-16, 00 §13, PCC-13-Env)
  MAP_TILE_URL: z.preprocess(
    (v) => trimToUndefined(v) ?? 'https://tile.openstreetmap.org/{z}/{x}/{y}.png',
    z.string().min(1),
  ),
  MAP_DARK_TILE_URL: optionalNonEmptyString(),
  MAP_TILE_ATTRIBUTION: z.preprocess(
    (v) => trimToUndefined(v) ?? '© OpenStreetMap contributors',
    z.string().min(1),
  ),
  ROUTING_BASE_URL: z.preprocess(trimToUndefined, httpUrlString.optional()),

  // Push Notifications (00 §13, 12 §10)
  FCM_MODE: z.preprocess((v) => trimToUndefined(v) ?? 'fcm', z.enum(FCM_MODE_VALUES)),
  FCM_PROJECT_ID: optionalNonEmptyString(),
  FCM_CLIENT_EMAIL: z.preprocess(
    trimToUndefined,
    z.string().email('FCM_CLIENT_EMAIL must be a valid email').optional(),
  ),
  FCM_PRIVATE_KEY: z.preprocess((v) => {
    const cleaned = trimToUndefined(v);
    if (typeof cleaned === 'string') {
      return cleaned.replace(/\\n/g, '\n');
    }
    return cleaned;
  }, z.string().min(1).optional()),

  // Masked Calls (Phase 2, 00 §13)
  MASKED_CALL_PROVIDER: z.preprocess(
    trimToUndefined,
    z.enum(MASKED_CALL_PROVIDER_VALUES).optional(),
  ),
  MASKED_CALL_API_KEY: optionalNonEmptyString(),

  // MCP Server & Internal Bridge (00 §11, 00 §13, 13 §9 OPS-01)
  MCP_PUBLIC_BASE_URL: z.preprocess(trimToUndefined, httpUrlString.optional()),
  API_INTERNAL_BASE_URL: z.preprocess(trimToUndefined, httpUrlString.optional()),
  MCP_INTERNAL_SERVICE_TOKEN: optionalServiceTokenSchema('MCP_INTERNAL_SERVICE_TOKEN', 32),
  FEATURE_MCP_WRITES: booleanEnv(false),
  OAUTH_ENABLED: booleanEnv(false),
  OAUTH_ISSUER: z.preprocess(trimToUndefined, httpUrlString.optional()),

  // Payments (Phase 2, 00 §13, 12 §10)
  PAYMENT_PROVIDER: z.preprocess(trimToUndefined, z.enum(PAYMENT_PROVIDER_VALUES).optional()),
  PAYMENT_KEY_ID: optionalNonEmptyString(),
  PAYMENT_KEY_SECRET: optionalNonEmptyString(),
  PAYMENT_WEBHOOK_SECRET: optionalMinLengthSecret('PAYMENT_WEBHOOK_SECRET', 32),

  // KYC / DigiLocker & Transactional Email OTP (Phase 3 Verification)
  KYC_PROVIDER: z.preprocess(
    (v) => trimToUndefined(v) ?? 'manual_review',
    z.enum(KYC_PROVIDER_VALUES),
  ),
  DIGILOCKER_CLIENT_ID: optionalNonEmptyString(),
  DIGILOCKER_CLIENT_SECRET: optionalNonEmptyString(),
  DIGILOCKER_REDIRECT_URI: z.preprocess(trimToUndefined, httpUrlString.optional()),
  DIGILOCKER_BASE_URL: z.preprocess(
    (v) => trimToUndefined(v) ?? 'https://digilocker.meripehchaan.gov.in',
    httpUrlString,
  ),
  KYC_WEBHOOK_SECRET: optionalNonEmptyString(),
  EMAIL_PROVIDER: z.preprocess(
    (v) => trimToUndefined(v) ?? 'console',
    z.enum(EMAIL_PROVIDER_VALUES),
  ),
  RESEND_API_KEY: optionalNonEmptyString(),
  EMAIL_FROM: z.preprocess(
    (v) => trimToUndefined(v) ?? 'Sell-Ox <noreply@onwaymarket.in>',
    z.string().min(1),
  ),

  // Statutory Compliance & Observability (00 §13, 11 §11, 13 §6, PCC-13-Env)
  GRIEVANCE_OFFICER_NAME: z.preprocess(
    (v) => trimToUndefined(v) ?? 'Sell-Ox Grievance Officer',
    z.string().min(1),
  ),
  GRIEVANCE_OFFICER_EMAIL: z.preprocess(
    (v) => trimToUndefined(v) ?? 'wavelet.in@gmail.com',
    z.string().email('GRIEVANCE_OFFICER_EMAIL must be a valid email'),
  ),
  OTEL_EXPORTER_OTLP_ENDPOINT: z.preprocess(trimToUndefined, httpUrlString.optional()),
  OTEL_SERVICE_NAME: z.preprocess((v) => trimToUndefined(v) ?? 'sellox', z.string().min(1)),
  METRICS_AUTH_TOKEN: optionalMinLengthSecret('METRICS_AUTH_TOKEN', 32),
  SENTRY_DSN: z.preprocess(trimToUndefined, httpUrlString.optional()),
  CORS_ALLOWED_ORIGINS: csvStringArraySchema([
    'http://localhost:4300',
    'https://claude.ai',
    'https://chatgpt.com',
    'https://aistudio.google.com',
  ]),
});

type BaseEnvShape = z.infer<typeof baseEnvObjectSchema>;

type RequireStringKeys<T, K extends keyof T> = Omit<T, K> & {
  readonly [P in K]-?: Exclude<T[P], undefined>;
};

export type AppEnv = RequireStringKeys<
  BaseEnvShape,
  | 'DATABASE_URL'
  | 'DIRECT_URL'
  | 'REDIS_URL'
  | 'JWT_ACCESS_SECRET'
  | 'JWT_REFRESH_PEPPER'
  | 'LOCATION_FUZZ_SECRET'
  | 'S3_ENDPOINT'
  | 'S3_BUCKET'
  | 'S3_ACCESS_KEY_ID'
  | 'S3_SECRET_ACCESS_KEY'
  | 'CDN_BASE_URL'
  | 'MCP_PUBLIC_BASE_URL'
  | 'API_INTERNAL_BASE_URL'
  | 'MCP_INTERNAL_SERVICE_TOKEN'
>;

export type ApiEnv = RequireStringKeys<
  BaseEnvShape,
  | 'DATABASE_URL'
  | 'REDIS_URL'
  | 'JWT_ACCESS_SECRET'
  | 'JWT_REFRESH_PEPPER'
  | 'LOCATION_FUZZ_SECRET'
  | 'S3_ENDPOINT'
  | 'S3_BUCKET'
  | 'S3_ACCESS_KEY_ID'
  | 'S3_SECRET_ACCESS_KEY'
  | 'CDN_BASE_URL'
  | 'MCP_PUBLIC_BASE_URL'
  | 'API_INTERNAL_BASE_URL'
  | 'MCP_INTERNAL_SERVICE_TOKEN'
>;

export type WorkersEnv = RequireStringKeys<
  BaseEnvShape,
  | 'DATABASE_URL'
  | 'REDIS_URL'
  | 'LOCATION_FUZZ_SECRET'
  | 'S3_ENDPOINT'
  | 'S3_BUCKET'
  | 'S3_ACCESS_KEY_ID'
  | 'S3_SECRET_ACCESS_KEY'
  | 'CDN_BASE_URL'
>;

export type McpEnv = RequireStringKeys<
  BaseEnvShape,
  | 'DATABASE_URL'
  | 'REDIS_URL'
  | 'JWT_ACCESS_SECRET'
  | 'JWT_REFRESH_PEPPER'
  | 'LOCATION_FUZZ_SECRET'
  | 'MCP_PUBLIC_BASE_URL'
  | 'API_INTERNAL_BASE_URL'
  | 'MCP_INTERNAL_SERVICE_TOKEN'
>;

export type DbEnv = RequireStringKeys<BaseEnvShape, 'DATABASE_URL' | 'DIRECT_URL'>;

export type EnvForProfile<P extends ServiceProfile> = P extends 'all'
  ? AppEnv
  : P extends 'api'
    ? ApiEnv
    : P extends 'workers'
      ? WorkersEnv
      : P extends 'mcp'
        ? McpEnv
        : DbEnv;

const PROFILE_REQUIRED_FIELDS: Readonly<Record<ServiceProfile, readonly (keyof BaseEnvShape)[]>> = {
  all: [
    'DATABASE_URL',
    'DIRECT_URL',
    'REDIS_URL',
    'JWT_ACCESS_SECRET',
    'JWT_REFRESH_PEPPER',
    'LOCATION_FUZZ_SECRET',
    'S3_ENDPOINT',
    'S3_BUCKET',
    'S3_ACCESS_KEY_ID',
    'S3_SECRET_ACCESS_KEY',
    'CDN_BASE_URL',
    'MCP_PUBLIC_BASE_URL',
    'API_INTERNAL_BASE_URL',
    'MCP_INTERNAL_SERVICE_TOKEN',
  ],
  api: [
    'DATABASE_URL',
    'REDIS_URL',
    'JWT_ACCESS_SECRET',
    'JWT_REFRESH_PEPPER',
    'LOCATION_FUZZ_SECRET',
    'S3_ENDPOINT',
    'S3_BUCKET',
    'S3_ACCESS_KEY_ID',
    'S3_SECRET_ACCESS_KEY',
    'CDN_BASE_URL',
    'MCP_PUBLIC_BASE_URL',
    'API_INTERNAL_BASE_URL',
    'MCP_INTERNAL_SERVICE_TOKEN',
  ],
  workers: [
    'DATABASE_URL',
    'REDIS_URL',
    'LOCATION_FUZZ_SECRET',
    'S3_ENDPOINT',
    'S3_BUCKET',
    'S3_ACCESS_KEY_ID',
    'S3_SECRET_ACCESS_KEY',
    'CDN_BASE_URL',
  ],
  mcp: [
    'DATABASE_URL',
    'REDIS_URL',
    'JWT_ACCESS_SECRET',
    'JWT_REFRESH_PEPPER',
    'LOCATION_FUZZ_SECRET',
    'MCP_PUBLIC_BASE_URL',
    'API_INTERNAL_BASE_URL',
    'MCP_INTERNAL_SERVICE_TOKEN',
  ],
  db: ['DATABASE_URL', 'DIRECT_URL'],
};

function resolveProfile(options?: ServiceProfile | ParseEnvOptions): ServiceProfile {
  if (typeof options === 'string') {
    return options;
  }
  return options?.profile ?? 'all';
}

/**
 * Enforces non-negotiable fail-closed production guards BEFORE and AFTER schema parsing.
 * Throws `ProdConfigSecurityError` if `NODE_ENV === "production"` and any mock/bypass
 * test flag is present.
 */
function assertProductionFailClosed(
  raw: Record<string, string | undefined>,
  profile: ServiceProfile,
): void {
  const rawNodeEnv = typeof raw.NODE_ENV === 'string' ? raw.NODE_ENV.trim() : 'development';
  if (rawNodeEnv !== 'production') {
    return;
  }

  const violations: string[] = [];

  if (trimToUndefined(raw.OTP_BYPASS_TEST_CODE) !== undefined) {
    violations.push(
      'OTP_BYPASS_TEST_CODE is set; test OTP bypass is strictly forbidden in production.',
    );
  }

  if (trimToUndefined(raw.MOCK_AI_FAULT) !== undefined) {
    violations.push('MOCK_AI_FAULT is set; AI fault injection is strictly forbidden in production.');
  }

  const rawAiProvider = trimToUndefined(raw.AI_PROVIDER);
  if (rawAiProvider === 'mock') {
    violations.push('AI_PROVIDER="mock" is strictly forbidden in production (must use "gemini").');
  }

  const rawOtpProvider = trimToUndefined(raw.OTP_PROVIDER);
  if (rawOtpProvider === 'console') {
    violations.push(
      'OTP_PROVIDER="console" is strictly forbidden in production (must use "msg91", "twilio", or "twofactor").',
    );
  } else if (rawOtpProvider === undefined && (profile === 'all' || profile === 'api')) {
    violations.push(
      'OTP_PROVIDER must be explicitly configured to "msg91", "twilio", or "twofactor" in production.',
    );
  }

  const rawFcmMode = trimToUndefined(raw.FCM_MODE);
  if (rawFcmMode === 'mock') {
    violations.push('FCM_MODE="mock" is strictly forbidden in production (must use "fcm").');
  }

  const rawPaymentProvider = trimToUndefined(raw.PAYMENT_PROVIDER);
  if (rawPaymentProvider === 'mock') {
    violations.push('PAYMENT_PROVIDER="mock" is strictly forbidden in production.');
  }

  const rawMaskedCallProvider = trimToUndefined(raw.MASKED_CALL_PROVIDER);
  if (rawMaskedCallProvider === 'mock') {
    violations.push('MASKED_CALL_PROVIDER="mock" is strictly forbidden in production.');
  }

  if (violations.length > 0) {
    throw new ProdConfigSecurityError(violations);
  }
}

export function parseEnv(
  raw?: NodeJS.ProcessEnv,
  options?: 'all' | { readonly profile?: 'all' | undefined },
): AppEnv;
export function parseEnv(
  raw: NodeJS.ProcessEnv | undefined,
  options: 'api' | { readonly profile: 'api' },
): ApiEnv;
export function parseEnv(
  raw: NodeJS.ProcessEnv | undefined,
  options: 'workers' | { readonly profile: 'workers' },
): WorkersEnv;
export function parseEnv(
  raw: NodeJS.ProcessEnv | undefined,
  options: 'mcp' | { readonly profile: 'mcp' },
): McpEnv;
export function parseEnv(
  raw: NodeJS.ProcessEnv | undefined,
  options: 'db' | { readonly profile: 'db' },
): DbEnv;
export function parseEnv<P extends ServiceProfile>(
  raw: NodeJS.ProcessEnv | undefined,
  options: P | { readonly profile: P },
): EnvForProfile<P>;
export function parseEnv(
  raw: NodeJS.ProcessEnv = process.env,
  options?: ServiceProfile | ParseEnvOptions,
): AppEnv | ApiEnv | WorkersEnv | McpEnv | DbEnv {
  const profile = resolveProfile(options);
  if (!SERVICE_PROFILES.includes(profile)) {
    throw new Error(`Unknown service profile "${String(profile)}"`);
  }

  // 1. Fail-closed production guard runs immediately on raw input so unsafe prod flags
  //    always abort startup with ProdConfigSecurityError regardless of other fields.
  assertProductionFailClosed(raw, profile);

  const rawNodeEnv =
    typeof raw.NODE_ENV === 'string' && raw.NODE_ENV.trim().length > 0
      ? raw.NODE_ENV.trim()
      : 'development';
  const isProd = rawNodeEnv === 'production';

  // 2. Normalize canonical aliases (PORT <-> API_PORT, DIRECT_URL <- DATABASE_DIRECT_URL per 03 §1.3)
  //    and non-prod local URL defaults for MCP/API internal bridge.
  const portCandidate = trimToUndefined(raw.PORT) ?? trimToUndefined(raw.API_PORT);
  const apiPortCandidate = trimToUndefined(raw.API_PORT) ?? trimToUndefined(raw.PORT);
  const directUrlCandidate =
    trimToUndefined(raw.DIRECT_URL) ?? trimToUndefined(raw.DATABASE_DIRECT_URL);
  const otpProviderCandidate = trimToUndefined(raw.OTP_PROVIDER) ?? (isProd ? 'msg91' : 'console');
  const mcpPublicUrlCandidate =
    trimToUndefined(raw.MCP_PUBLIC_BASE_URL) ??
    (isProd ? undefined : `http://localhost:${LOCAL_DEV_PORTS.MCP}`);
  const apiInternalUrlCandidate =
    trimToUndefined(raw.API_INTERNAL_BASE_URL) ??
    (isProd ? undefined : `http://localhost:${LOCAL_DEV_PORTS.API}`);

  const normalizedInput: Record<string, unknown> = {
    ...raw,
    PORT: portCandidate,
    API_PORT: apiPortCandidate,
    DIRECT_URL: directUrlCandidate,
    OTP_PROVIDER: otpProviderCandidate,
    MCP_PUBLIC_BASE_URL: mcpPublicUrlCandidate,
    API_INTERNAL_BASE_URL: apiInternalUrlCandidate,
  };

  const schemaWithProfile = baseEnvObjectSchema.superRefine((data, ctx) => {
    const requiredKeys = PROFILE_REQUIRED_FIELDS[profile];
    for (const key of requiredKeys) {
      if (data[key] === undefined) {
        ctx.addIssue({
          code: z.ZodIssueCode.custom,
          path: [key],
          message: `${key} is required for service profile "${profile}"`,
        });
      }
    }

    if (data.OAUTH_ENABLED && data.OAUTH_ISSUER === undefined) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        path: ['OAUTH_ISSUER'],
        message: 'OAUTH_ISSUER is required when OAUTH_ENABLED=true',
      });
    }

    if ((profile === 'all' || profile === 'api') && data.OTP_PROVIDER === 'twilio') {
      for (const key of [
        'TWILIO_ACCOUNT_SID',
        'TWILIO_AUTH_TOKEN',
        'TWILIO_VERIFY_SERVICE_SID',
      ] as const) {
        if (data[key] === undefined) {
          ctx.addIssue({
            code: z.ZodIssueCode.custom,
            path: [key],
            message: `${key} is required when OTP_PROVIDER="twilio"`,
          });
        }
      }
    }

    if (
      (profile === 'all' || profile === 'api') &&
      data.OTP_PROVIDER === 'twofactor' &&
      data.OTP_PROVIDER_API_KEY === undefined
    ) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        path: ['OTP_PROVIDER_API_KEY'],
        message: 'OTP_PROVIDER_API_KEY is required when OTP_PROVIDER="twofactor"',
      });
    }

    const hasAppReviewPhone = data.APP_REVIEW_PHONE_E164 !== undefined;
    const hasAppReviewOtp = data.APP_REVIEW_STATIC_OTP !== undefined;
    if (hasAppReviewPhone !== hasAppReviewOtp) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        path: [hasAppReviewPhone ? 'APP_REVIEW_STATIC_OTP' : 'APP_REVIEW_PHONE_E164'],
        message:
          'APP_REVIEW_PHONE_E164 and APP_REVIEW_STATIC_OTP must both be set together or both omitted',
      });
    }

    if (data.NODE_ENV === 'production') {
      if (
        data.APP_REVIEW_STATIC_OTP !== undefined &&
        FORBIDDEN_PROD_APP_REVIEW_OTP_SET.has(data.APP_REVIEW_STATIC_OTP)
      ) {
        ctx.addIssue({
          code: z.ZodIssueCode.custom,
          path: ['APP_REVIEW_STATIC_OTP'],
          message: `APP_REVIEW_STATIC_OTP cannot use a trivial code (${FORBIDDEN_PROD_APP_REVIEW_OTPS.join(', ')}) in production`,
        });
      }
      if (
        profile !== 'db' &&
        data.AI_PROVIDER === 'gemini' &&
        data.GEMINI_API_KEY === undefined
      ) {
        ctx.addIssue({
          code: z.ZodIssueCode.custom,
          path: ['GEMINI_API_KEY'],
          message: 'GEMINI_API_KEY is required in production when AI_PROVIDER="gemini"',
        });
      }

      if (
        (profile === 'all' || profile === 'api') &&
        (data.OTP_PROVIDER === 'msg91' || data.OTP_PROVIDER === 'twofactor') &&
        data.OTP_PROVIDER_API_KEY === undefined
      ) {
        ctx.addIssue({
          code: z.ZodIssueCode.custom,
          path: ['OTP_PROVIDER_API_KEY'],
          message: `OTP_PROVIDER_API_KEY is required in production when OTP_PROVIDER="${data.OTP_PROVIDER}"`,
        });
      }

      if ((profile === 'all' || profile === 'api') && data.PAYMENT_PROVIDER === 'razorpay') {
        for (const payKey of [
          'PAYMENT_KEY_ID',
          'PAYMENT_KEY_SECRET',
          'PAYMENT_WEBHOOK_SECRET',
        ] as const) {
          if (data[payKey] === undefined) {
            ctx.addIssue({
              code: z.ZodIssueCode.custom,
              path: [payKey],
              message: `${payKey} is required in production when PAYMENT_PROVIDER="razorpay"`,
            });
          }
        }
      }
    }
  });

  const parsed = schemaWithProfile.safeParse(normalizedInput);
  if (!parsed.success) {
    throw new EnvValidationError(parsed.error.issues, profile);
  }

  return Object.freeze(parsed.data) as AppEnv;
}
