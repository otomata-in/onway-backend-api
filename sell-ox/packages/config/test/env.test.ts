import { Writable } from 'node:stream';
import { describe, expect, it } from 'vitest';
import {
  ACTIVE_LISTING_LIMITS,
  CANONICAL_MODES,
  CANONICAL_MODES_BY_KEY,
  createLogger,
  DEFAULT_REDACT_CENSOR,
  EMBEDDING_DIM,
  EnvValidationError,
  IMAGE_VARIANTS,
  LISTING_VALIDITY,
  LOCATION_FUZZING,
  LOGGER_REDACT_PATHS,
  MVP_MODE_KEYS,
  NEW_ACCOUNT_LIMITS,
  parseEnv,
  ProdConfigSecurityError,
  RATE_LIMITS,
  SAVED_SEARCH_LIMITS,
  TECHNOPARK_CENTER,
  TTLS,
} from '../src/index.js';

const SECRET_32_A = 'a1b2c3d4e5f6g7h8i9j0k1l2m3n4o5p6';
const SECRET_32_B = 'q1w2e3r4t5y6u7i8o9p0a1s2d3f4g5h6';
const SECRET_32_C = 'z1x2c3v4b5n6m7q8w9e0r1t2y3u4i5o6';
const SECRET_32_D = 'p0o9i8u7y6t5r4e3w2q1m0n9b8v7c6x5';

function makeValidDevRaw(): NodeJS.ProcessEnv {
  return {
    NODE_ENV: 'development',
    DATABASE_URL: 'postgresql://sellox:sellox_dev@localhost:5433/sellox?schema=public',
    DIRECT_URL: 'postgresql://sellox:sellox_dev@localhost:5433/sellox?schema=public',
    REDIS_URL: 'redis://localhost:6380',
    JWT_ACCESS_SECRET: SECRET_32_A,
    JWT_REFRESH_PEPPER: SECRET_32_B,
    LOCATION_FUZZ_SECRET: SECRET_32_C,
    OTP_PROVIDER: 'console',
    OTP_BYPASS_TEST_CODE: '123456',
    GOOGLE_OAUTH_CLIENT_IDS: 'android-client.apps.googleusercontent.com, web-client.apps.googleusercontent.com',
    S3_ENDPOINT: 'http://localhost:9000',
    S3_REGION: 'auto',
    S3_BUCKET: 'sellox-media',
    S3_ACCESS_KEY_ID: 'selloxminio',
    S3_SECRET_ACCESS_KEY: 'selloxminiosecret123',
    S3_FORCE_PATH_STYLE: 'true',
    CDN_BASE_URL: 'http://localhost:9000/sellox-media',
    AI_PROVIDER: 'mock',
    MOCK_AI_FAULT: 'none',
    FCM_MODE: 'mock',
    MCP_PUBLIC_BASE_URL: 'http://localhost:4200',
    API_INTERNAL_BASE_URL: 'http://localhost:4100',
    MCP_INTERNAL_SERVICE_TOKEN: SECRET_32_D,
    PAYMENT_PROVIDER: 'mock',
  };
}

function makeValidProdRaw(): NodeJS.ProcessEnv {
  return {
    NODE_ENV: 'production',
    PORT: '4100',
    MCP_PORT: '4200',
    LOG_LEVEL: 'info',
    DATABASE_URL:
      'postgresql://sellox_prod:strongpass@ep-cool-pooler.ap-southeast-1.aws.neon.tech/sellox?pgbouncer=true&sslmode=require',
    DIRECT_URL:
      'postgresql://sellox_prod:strongpass@ep-cool.ap-southeast-1.aws.neon.tech/sellox?sslmode=require',
    REDIS_URL: 'rediss://default:upstashpass@apn1-sellox.upstash.io:6379',
    JWT_ACCESS_SECRET: 'prod_jwt_access_secret_with_at_least_32_bytes_entropy_01',
    JWT_REFRESH_PEPPER: 'prod_jwt_refresh_pepper_with_at_least_32_bytes_entropy_02',
    LOCATION_FUZZ_SECRET: 'prod_location_fuzz_secret_with_at_least_32_bytes_entropy_03',
    IDENTITY_BAN_PEPPER: 'prod_identity_ban_pepper_with_at_least_32_bytes_entropy_04',
    OTP_PROVIDER: 'msg91',
    OTP_PROVIDER_API_KEY: 'msg91_live_api_key_xyz',
    GOOGLE_OAUTH_CLIENT_IDS: 'prod-android.apps.googleusercontent.com,prod-ios.apps.googleusercontent.com',
    S3_ENDPOINT: 'https://accountid.r2.cloudflarestorage.com',
    S3_REGION: 'auto',
    S3_BUCKET: 'sellox-media-prod',
    S3_ACCESS_KEY_ID: 'r2_live_key_id',
    S3_SECRET_ACCESS_KEY: 'r2_live_secret_access_key',
    S3_FORCE_PATH_STYLE: 'false',
    CDN_BASE_URL: 'https://cdn.onwaymarket.in',
    AI_PROVIDER: 'gemini',
    GEMINI_API_KEY: 'AIzaSyProdGeminiKeyExample123456789',
    FCM_MODE: 'fcm',
    FCM_PROJECT_ID: 'sellox-prod',
    FCM_CLIENT_EMAIL: 'firebase-adminsdk@sellox-prod.iam.gserviceaccount.com',
    FCM_PRIVATE_KEY: '-----BEGIN PRIVATE KEY-----\\nMIIEvQIBADANBg\\n-----END PRIVATE KEY-----\\n',
    MCP_PUBLIC_BASE_URL: 'https://mcp.onwaymarket.in',
    API_INTERNAL_BASE_URL: 'http://sellox-api:4100',
    MCP_INTERNAL_SERVICE_TOKEN: 'prod_mcp_internal_service_token_min_32_bytes_entropy_05',
    FEATURE_MCP_WRITES: 'false',
    OAUTH_ENABLED: 'false',
    METRICS_AUTH_TOKEN: 'prod_metrics_scrape_bearer_token_32_chars_minimum',
    SENTRY_DSN: 'https://public@o123.ingest.sentry.io/456',
    CORS_ALLOWED_ORIGINS: 'https://onwaymarket.in,https://claude.ai,https://chatgpt.com',
  };
}

describe('@sellox/config — Canonical Constants (00 §4.1, §14 & DEC-001)', () => {
  it('exposes ratified DEC-001 image variants (320 / 720 / 1440) and saved search caps (25 / 100)', () => {
    expect(IMAGE_VARIANTS).toEqual({
      thumb_320: 320,
      card_720: 720,
      full_1440: 1440,
    });
    expect(SAVED_SEARCH_LIMITS).toEqual({ FREE: 25, PRO: 100 });
  });

  it('exposes canonical quotas, rate limits, TTLs, location fuzzing, and Technopark launch center', () => {
    expect(ACTIVE_LISTING_LIMITS).toEqual({ FREE: 20, PRO: 200 });
    expect(LISTING_VALIDITY).toMatchObject({ DEFAULT_DAYS: 30, REAL_ESTATE_DAYS: 60 });
    expect(NEW_ACCOUNT_LIMITS).toMatchObject({
      FIRST_24H_LISTINGS: 3,
      FIRST_7D_NEW_CHATS_PER_DAY: 20,
    });
    expect(RATE_LIMITS).toEqual({
      REST_AUTH_RPM: 120,
      REST_ANON_RPM: 60,
      CHAT_MSG_PER_MIN: 60,
      MCP_ANON_RPH: 30,
      MCP_FREE_RPD: 600,
      MCP_PRO_RPD: 10_000,
      MCP_FREE_EXPORT_CALL: 200,
      MCP_FREE_EXPORT_DAY: 2_000,
      MCP_PRO_EXPORT_CALL: 1_000,
      MCP_PRO_EXPORT_DAY: 20_000,
    });
    expect(TTLS).toMatchObject({
      JWT_ACCESS_SEC: 900,
      REFRESH_DAYS: 30,
      AGENT_ACTION_HOURS: 24,
      OFFER_HOURS: 48,
      OTP_DIGITS: 6,
      OTP_TTL_SEC: 300,
      OTP_MAX_ATTEMPTS: 5,
      OTP_MAX_REQ_15M: 3,
    });
    expect(LOCATION_FUZZING).toMatchObject({ MIN_METERS: 250, MAX_METERS: 600 });
    expect(TECHNOPARK_CENTER).toEqual({ LAT: 8.5581, LNG: 76.8816, ZOOM: 14 });
    expect(EMBEDDING_DIM).toBe(768);
  });

  it('defines all 11 canonical modes with 6 MVP modes, bilingual labels, and hex themes', () => {
    expect(CANONICAL_MODES).toHaveLength(11);
    const mvpModes = CANONICAL_MODES.filter((m) => m.isMvp).map((m) => m.key);
    expect(mvpModes).toEqual([...MVP_MODE_KEYS]);
    expect(CANONICAL_MODES_BY_KEY.all.isVirtual).toBe(true);
    expect(CANONICAL_MODES_BY_KEY.real_estate.themePrimaryHex).toBe('#059669');
    expect(CANONICAL_MODES_BY_KEY.motors.defaultRadiusKm).toBe(15);

    for (const mode of CANONICAL_MODES) {
      expect(mode.nameEn.length).toBeGreaterThan(0);
      expect(mode.nameMl.length).toBeGreaterThan(0);
      expect(mode.themePrimaryHex).toMatch(/^#[0-9A-F]{6}$/i);
    }
  });
});

describe('@sellox/config — parseEnv Validation & Service Profiles', () => {
  it('parses a valid development configuration with coerced ports, booleans, and CSV lists', () => {
    const env = parseEnv(makeValidDevRaw());

    expect(env.NODE_ENV).toBe('development');
    expect(env.PORT).toBe(4100);
    expect(env.MCP_PORT).toBe(4200);
    expect(env.EMBEDDING_DIM).toBe(768);
    expect(env.LOG_LEVEL).toBe('info');
    expect(env.S3_FORCE_PATH_STYLE).toBe(true);
    expect(env.FEATURE_MCP_WRITES).toBe(false);
    expect(env.OAUTH_ENABLED).toBe(false);
    expect(env.OTP_BYPASS_TEST_CODE).toBe('123456');
    expect(env.AI_PROVIDER).toBe('mock');
    expect(env.MOCK_AI_FAULT).toBe('none');
    expect(env.GOOGLE_OAUTH_CLIENT_IDS).toEqual([
      'android-client.apps.googleusercontent.com',
      'web-client.apps.googleusercontent.com',
    ]);
    expect(env.GEMINI_TEXT_MODEL).toBe('gemini-2.5-flash');
    expect(env.GEMINI_EMBED_MODEL).toBe('text-embedding-004');
    expect(Object.isFrozen(env)).toBe(true);
  });

  it('parses a valid production configuration and unescapes multiline FCM_PRIVATE_KEY', () => {
    const env = parseEnv(makeValidProdRaw());

    expect(env.NODE_ENV).toBe('production');
    expect(env.AI_PROVIDER).toBe('gemini');
    expect(env.OTP_PROVIDER).toBe('msg91');
    expect(env.FCM_MODE).toBe('fcm');
    expect(env.S3_FORCE_PATH_STYLE).toBe(false);
    expect(env.OTP_BYPASS_TEST_CODE).toBeUndefined();
    expect(env.MOCK_AI_FAULT).toBeUndefined();
    expect(env.FCM_PRIVATE_KEY).toContain('\nMIIEvQIBADANBg\n');
    expect(env.CORS_ALLOWED_ORIGINS).toEqual([
      'https://onwaymarket.in',
      'https://claude.ai',
      'https://chatgpt.com',
    ]);
  });

  it('supports API_PORT -> PORT and DATABASE_DIRECT_URL -> DIRECT_URL aliases', () => {
    const raw = makeValidDevRaw();
    delete raw.DIRECT_URL;
    raw.DATABASE_DIRECT_URL = 'postgresql://sellox:sellox_dev@localhost:5433/sellox_direct';
    raw.API_PORT = '4199';

    const env = parseEnv(raw);
    expect(env.PORT).toBe(4199);
    expect(env.API_PORT).toBe(4199);
    expect(env.DIRECT_URL).toBe('postgresql://sellox:sellox_dev@localhost:5433/sellox_direct');
  });

  it('supports scoped service profiles (db, mcp, workers, api)', () => {
    const dbEnv = parseEnv(
      {
        NODE_ENV: 'production',
        DATABASE_URL: 'postgresql://u:p@pooler.neon.tech/sellox?sslmode=require',
        DIRECT_URL: 'postgresql://u:p@direct.neon.tech/sellox?sslmode=require',
      },
      'db',
    );
    expect(dbEnv.DATABASE_URL).toContain('pooler.neon.tech');
    expect(dbEnv.DIRECT_URL).toContain('direct.neon.tech');

    const mcpEnv = parseEnv(
      {
        NODE_ENV: 'development',
        DATABASE_URL: 'postgresql://sellox:dev@localhost:5433/sellox',
        REDIS_URL: 'redis://localhost:6380',
        JWT_ACCESS_SECRET: SECRET_32_A,
        JWT_REFRESH_PEPPER: SECRET_32_B,
        LOCATION_FUZZ_SECRET: SECRET_32_C,
        MCP_INTERNAL_SERVICE_TOKEN: SECRET_32_D,
      },
      { profile: 'mcp' },
    );
    expect(mcpEnv.MCP_PUBLIC_BASE_URL).toBe('http://localhost:4200');
    expect(mcpEnv.S3_BUCKET).toBeUndefined();

    const workersEnv = parseEnv(
      {
        NODE_ENV: 'development',
        DATABASE_URL: 'postgresql://sellox:dev@localhost:5433/sellox',
        REDIS_URL: 'redis://localhost:6380',
        LOCATION_FUZZ_SECRET: SECRET_32_C,
        S3_ENDPOINT: 'http://localhost:9000',
        S3_BUCKET: 'sellox-media',
        S3_ACCESS_KEY_ID: 'minio',
        S3_SECRET_ACCESS_KEY: 'miniosecret',
        CDN_BASE_URL: 'http://localhost:9000/sellox-media',
        AI_PROVIDER: 'mock',
      },
      'workers',
    );
    expect(workersEnv.S3_BUCKET).toBe('sellox-media');
    expect(workersEnv.JWT_ACCESS_SECRET).toBeUndefined();
  });

  it('rejects missing required secrets and LOCATION_FUZZ_SECRET shorter than 32 characters', () => {
    const missingJwt = makeValidDevRaw();
    delete missingJwt.JWT_ACCESS_SECRET;
    expect(() => parseEnv(missingJwt)).toThrow(EnvValidationError);

    const shortFuzz = makeValidDevRaw();
    shortFuzz.LOCATION_FUZZ_SECRET = 'too-short-31-chars-123456789012'; // 31 chars
    expect(shortFuzz.LOCATION_FUZZ_SECRET).toHaveLength(31);
    expect(() => parseEnv(shortFuzz)).toThrow(/LOCATION_FUZZ_SECRET must be at least 32 characters/);

    const shortRotatedServiceToken = makeValidDevRaw();
    shortRotatedServiceToken.MCP_INTERNAL_SERVICE_TOKEN = `${SECRET_32_D},short_old_token`;
    expect(() => parseEnv(shortRotatedServiceToken)).toThrow(
      /MCP_INTERNAL_SERVICE_TOKEN entries must each be at least 32 characters/,
    );
  });

  it('rejects non-canonical EMBEDDING_DIM and OAUTH_ENABLED without OAUTH_ISSUER', () => {
    const wrongDim = makeValidDevRaw();
    wrongDim.EMBEDDING_DIM = '1536';
    expect(() => parseEnv(wrongDim)).toThrow(/EMBEDDING_DIM must equal canonical dimension 768/);

    const missingIssuer = makeValidDevRaw();
    missingIssuer.OAUTH_ENABLED = 'true';
    delete missingIssuer.OAUTH_ISSUER;
    expect(() => parseEnv(missingIssuer)).toThrow(/OAUTH_ISSUER is required when OAUTH_ENABLED=true/);
  });

  it('validates scoped APP_REVIEW_PHONE_E164 and APP_REVIEW_STATIC_OTP pairing and trivial prod rejection', () => {
    const emptyStrings = parseEnv({
      ...makeValidDevRaw(),
      APP_REVIEW_PHONE_E164: '   ',
      APP_REVIEW_STATIC_OTP: '',
    });
    expect(emptyStrings.APP_REVIEW_PHONE_E164).toBeUndefined();
    expect(emptyStrings.APP_REVIEW_STATIC_OTP).toBeUndefined();

    expect(() =>
      parseEnv({
        ...makeValidDevRaw(),
        APP_REVIEW_PHONE_E164: '+919999000111',
      }),
    ).toThrow(
      /APP_REVIEW_PHONE_E164 and APP_REVIEW_STATIC_OTP must both be set together or both omitted/,
    );

    expect(() =>
      parseEnv({
        ...makeValidDevRaw(),
        APP_REVIEW_STATIC_OTP: '739184',
      }),
    ).toThrow(
      /APP_REVIEW_PHONE_E164 and APP_REVIEW_STATIC_OTP must both be set together or both omitted/,
    );

    for (const trivialCode of ['000000', '111111', '123456', '654321', '999999']) {
      expect(() =>
        parseEnv({
          ...makeValidProdRaw(),
          APP_REVIEW_PHONE_E164: '+919999000111',
          APP_REVIEW_STATIC_OTP: trivialCode,
        }),
      ).toThrow(/APP_REVIEW_STATIC_OTP cannot use a trivial code/);
    }

    const validProdWithReviewer = parseEnv({
      ...makeValidProdRaw(),
      APP_REVIEW_PHONE_E164: '+919999000111',
      APP_REVIEW_STATIC_OTP: '739184',
    });
    expect(validProdWithReviewer.APP_REVIEW_PHONE_E164).toBe('+919999000111');
    expect(validProdWithReviewer.APP_REVIEW_STATIC_OTP).toBe('739184');
  });
});

describe('@sellox/config — Production Fail-Closed Security Guard', () => {
  it('throws fatal ProdConfigSecurityError if OTP_BYPASS_TEST_CODE is set in production', () => {
    const raw = { ...makeValidProdRaw(), OTP_BYPASS_TEST_CODE: '123456' };
    expect(() => parseEnv(raw)).toThrow(ProdConfigSecurityError);
    expect(() => parseEnv(raw)).toThrow(/OTP_BYPASS_TEST_CODE/);
  });

  it('throws fatal ProdConfigSecurityError if MOCK_AI_FAULT is set in production', () => {
    for (const fault of ['timeout', 'http_503', 'malformed_json', 'none']) {
      const raw = { ...makeValidProdRaw(), MOCK_AI_FAULT: fault };
      expect(() => parseEnv(raw)).toThrow(ProdConfigSecurityError);
      expect(() => parseEnv(raw)).toThrow(/MOCK_AI_FAULT/);
    }
  });

  it('throws fatal ProdConfigSecurityError if AI_PROVIDER="mock" in production', () => {
    const raw = { ...makeValidProdRaw(), AI_PROVIDER: 'mock' };
    expect(() => parseEnv(raw)).toThrow(ProdConfigSecurityError);
    expect(() => parseEnv(raw)).toThrow(/AI_PROVIDER="mock"/);
  });

  it('throws fatal ProdConfigSecurityError if OTP_PROVIDER="console" or omitted in production', () => {
    const explicitConsole = { ...makeValidProdRaw(), OTP_PROVIDER: 'console' };
    expect(() => parseEnv(explicitConsole)).toThrow(ProdConfigSecurityError);
    expect(() => parseEnv(explicitConsole)).toThrow(/OTP_PROVIDER="console"/);

    const omittedOnApi = makeValidProdRaw();
    delete omittedOnApi.OTP_PROVIDER;
    expect(() => parseEnv(omittedOnApi, 'api')).toThrow(ProdConfigSecurityError);
  });

  it('throws fatal ProdConfigSecurityError if FCM_MODE="mock" or PAYMENT_PROVIDER="mock" in production', () => {
    const mockFcm = { ...makeValidProdRaw(), FCM_MODE: 'mock' };
    expect(() => parseEnv(mockFcm)).toThrow(ProdConfigSecurityError);
    expect(() => parseEnv(mockFcm)).toThrow(/FCM_MODE="mock"/);

    const mockPay = { ...makeValidProdRaw(), PAYMENT_PROVIDER: 'mock' };
    expect(() => parseEnv(mockPay)).toThrow(ProdConfigSecurityError);
    expect(() => parseEnv(mockPay)).toThrow(/PAYMENT_PROVIDER="mock"/);
  });

  it('requires GEMINI_API_KEY and OTP_PROVIDER_API_KEY in production', () => {
    const missingGeminiKey = makeValidProdRaw();
    delete missingGeminiKey.GEMINI_API_KEY;
    expect(() => parseEnv(missingGeminiKey)).toThrow(/GEMINI_API_KEY is required in production/);

    const missingOtpKey = makeValidProdRaw();
    delete missingOtpKey.OTP_PROVIDER_API_KEY;
    expect(() => parseEnv(missingOtpKey)).toThrow(/OTP_PROVIDER_API_KEY is required in production/);
  });
});

describe('@sellox/config — Pino Redacting Logger (02 §6.5, 13 §6.1)', () => {
  it('registers all mandatory redaction paths', () => {
    const requiredPaths = [
      'req.headers.authorization',
      'req.headers.cookie',
      '*.authorization',
      '*.otp',
      '*.code',
      '*.token',
      '*.accessToken',
      '*.refreshToken',
      '*.pat',
      '*.phone',
      '*.phoneE164',
      '*.email',
      '*.secret',
      '*.password',
      '*.exactLocation',
      '*.location',
    ];
    for (const path of requiredPaths) {
      expect(LOGGER_REDACT_PATHS).toContain(path);
    }
  });

  it('redacts sensitive tokens, OTPs, PII, and exact locations while preserving public metadata', () => {
    const chunks: string[] = [];
    const sink = new Writable({
      write(chunk, _encoding, callback) {
        chunks.push(Buffer.isBuffer(chunk) ? chunk.toString('utf8') : String(chunk));
        callback();
      },
    });

    const logger = createLogger({
      service: 'sellox-api',
      env: 'production',
      level: 'info',
      destination: sink,
    });

    logger.info(
      {
        requestId: 'req_01JTESTXYZ',
        listingId: '4e8c9e12-1234-4a56-89ab-001122334455',
        publicLocation: { lat: 8.5612, lng: 76.8841 },
        phone: '+919876543210',
        otp: '948271',
        req: {
          headers: {
            authorization: 'Bearer eyJhbGciOiJIUzI1NiJ9.supersecret',
            cookie: 'sx_refresh=raw_cookie_secret',
            'x-internal-service-token': 'internal_bridge_secret_token_value',
          },
          body: {
            phoneE164: '+919998887776',
            code: '654321',
            location: { lat: 8.5581234, lng: 76.8816789 },
            exactLocation: { lat: 8.5581234, lng: 76.8816789 },
          },
        },
        auth: {
          authorization: 'Bearer nested_header_token',
          token: 'opaque_token_xyz',
          accessToken: 'jwt_access_xyz',
          refreshToken: 'sx_rt_rotating_secret',
          pat: 'sx_pat_12345678_rawsecret',
          secret: 'hmac_fuzz_secret_leak',
          password: 'hunter2_password',
        },
        seller: {
          email: 'seller.private@example.com',
        },
      },
      'listing publish request processed',
    );

    const rawOutput = chunks.join('');
    expect(rawOutput.length).toBeGreaterThan(0);

    // Zero raw sensitive values anywhere in serialized JSON output
    const forbiddenSubstrings = [
      'eyJhbGciOiJIUzI1NiJ9.supersecret',
      'raw_cookie_secret',
      'internal_bridge_secret_token_value',
      '+919876543210',
      '+919998887776',
      '948271',
      '654321',
      '8.5581234',
      '76.8816789',
      'nested_header_token',
      'opaque_token_xyz',
      'jwt_access_xyz',
      'sx_rt_rotating_secret',
      'sx_pat_12345678_rawsecret',
      'hmac_fuzz_secret_leak',
      'hunter2_password',
      'seller.private@example.com',
    ];
    for (const secretValue of forbiddenSubstrings) {
      expect(rawOutput).not.toContain(secretValue);
    }

    const parsed = JSON.parse(rawOutput.trim()) as Record<string, unknown>;
    expect(parsed.service).toBe('sellox-api');
    expect(parsed.env).toBe('production');
    expect(parsed.level).toBe('info');
    expect(parsed.requestId).toBe('req_01JTESTXYZ');
    expect(parsed.publicLocation).toEqual({ lat: 8.5612, lng: 76.8841 });
    expect(parsed.phone).toBe(DEFAULT_REDACT_CENSOR);
    expect(parsed.otp).toBe(DEFAULT_REDACT_CENSOR);

    const reqObj = parsed.req as {
      headers: Record<string, unknown>;
      body: Record<string, unknown>;
    };
    expect(reqObj.headers.authorization).toBe(DEFAULT_REDACT_CENSOR);
    expect(reqObj.headers.cookie).toBe(DEFAULT_REDACT_CENSOR);
    expect(reqObj.headers['x-internal-service-token']).toBe(DEFAULT_REDACT_CENSOR);
    expect(reqObj.body.phoneE164).toBe(DEFAULT_REDACT_CENSOR);
    expect(reqObj.body.code).toBe(DEFAULT_REDACT_CENSOR);
    expect(reqObj.body.location).toBe(DEFAULT_REDACT_CENSOR);
    expect(reqObj.body.exactLocation).toBe(DEFAULT_REDACT_CENSOR);

    const authObj = parsed.auth as Record<string, unknown>;
    expect(authObj.authorization).toBe(DEFAULT_REDACT_CENSOR);
    expect(authObj.token).toBe(DEFAULT_REDACT_CENSOR);
    expect(authObj.accessToken).toBe(DEFAULT_REDACT_CENSOR);
    expect(authObj.refreshToken).toBe(DEFAULT_REDACT_CENSOR);
    expect(authObj.pat).toBe(DEFAULT_REDACT_CENSOR);
    expect(authObj.secret).toBe(DEFAULT_REDACT_CENSOR);
    expect(authObj.password).toBe(DEFAULT_REDACT_CENSOR);

    const sellerObj = parsed.seller as Record<string, unknown>;
    expect(sellerObj.email).toBe(DEFAULT_REDACT_CENSOR);
  });

  it('redacts APP_REVIEW_STATIC_OTP when config dumps are logged', () => {
    const chunks: string[] = [];
    const sink = new Writable({
      write(chunk, _encoding, callback) {
        chunks.push(Buffer.isBuffer(chunk) ? chunk.toString('utf8') : String(chunk));
        callback();
      },
    });

    const logger = createLogger({
      service: 'sellox-api',
      env: 'production',
      level: 'info',
      destination: sink,
    });

    const env = parseEnv({
      ...makeValidProdRaw(),
      APP_REVIEW_PHONE_E164: '+919999000111',
      APP_REVIEW_STATIC_OTP: '739184',
    });

    logger.info({ config: { ...env } }, 'startup config dump');

    const rawOutput = chunks.join('');
    expect(rawOutput).not.toContain('739184');
    const parsed = JSON.parse(rawOutput.trim()) as { config: Record<string, unknown> };
    expect(parsed.config.APP_REVIEW_STATIC_OTP).toBe(DEFAULT_REDACT_CENSOR);
  });
});
