import {
  type ApiErrorDetail,
  type ApiErrorEnvelope,
  ERROR_HTTP_STATUS,
  type ErrorCode,
  ErrorCodeSchema,
  type Language,
} from '@sellox/contracts/core';
import type { FastifyInstance } from 'fastify';
import fp from 'fastify-plugin';
import { extractOrGenerateRequestId, parseAcceptLanguage } from './otel.js';
import { extractValidationDetails, isRequestValidationError } from './zod.js';
import { hasMessageCatalog, t } from '../i18n/index.js';

export interface BilingualMessage {
  readonly en: string;
  readonly ml: string;
}

export const DEFAULT_ERROR_MESSAGES: Readonly<Record<ErrorCode, BilingualMessage>> = Object.freeze({
  VALIDATION_ERROR: {
    en: 'Request validation failed',
    ml: 'അഭ്യർത്ഥനയിലെ വിവരങ്ങൾ ശരിയല്ല',
  },
  OTP_INVALID: {
    en: 'Invalid verification code',
    ml: 'നൽകിയ ഒടിപി കോഡ് തെറ്റാണ്',
  },
  OTP_EXPIRED: {
    en: 'Verification code has expired',
    ml: 'ഒടിപി കോഡിന്റെ കാലാവധി അവസാനിച്ചു',
  },
  UNAUTHORIZED: {
    en: 'Authentication required',
    ml: 'തുടരാൻ ലോഗിൻ ചെയ്യേണ്ടതുണ്ട്',
  },
  TOKEN_EXPIRED: {
    en: 'Access token has expired',
    ml: 'സെഷൻ കാലാവധി അവസാനിച്ചു, വീണ്ടും ശ്രമിക്കുക',
  },
  FORBIDDEN: {
    en: 'You do not have permission to perform this action',
    ml: 'ഈ പ്രവർത്തി ചെയ്യാൻ നിങ്ങൾക്ക് അനുമതിയില്ല',
  },
  INSUFFICIENT_SCOPE: {
    en: 'Token lacks required permission scope',
    ml: 'ഈ പ്രവർത്തിക്ക് ആവശ്യമായ ടോക്കൺ അനുമതി ലഭ്യമല്ല',
  },
  NOT_FOUND: {
    en: 'Requested resource was not found',
    ml: 'ആവശ്യപ്പെട്ട വിവരങ്ങൾ കണ്ടെത്താനായില്ല',
  },
  CONFLICT: {
    en: 'Request conflicts with current resource state',
    ml: 'നിലവിലെ വിവരങ്ങളുമായി ഈ അഭ്യർത്ഥന പൊരുത്തപ്പെടുന്നില്ല',
  },
  LISTING_NOT_EDITABLE: {
    en: 'Listing cannot be edited in its current state',
    ml: 'നിലവിലെ അവസ്ഥയിൽ ഈ പരസ്യം തിരുത്താനാകില്ല',
  },
  INVALID_STATE_TRANSITION: {
    en: 'Action is not valid for the current state',
    ml: 'നിലവിലെ അവസ്ഥയിൽ ഈ മാറ്റം അനുവദനീയമല്ല',
  },
  OFFER_NOT_ALLOWED: {
    en: 'Offer cannot be placed on this listing right now',
    ml: 'ഈ പരസ്യത്തിൽ ഇപ്പോൾ ഓഫർ നൽകാൻ കഴിയില്ല',
  },
  APPROVAL_REQUIRED: {
    en: 'Action requires explicit user approval',
    ml: 'ഈ പ്രവർത്തിക്ക് ഉപയോക്താവിന്റെ അനുമതി ആവശ്യമാണ്',
  },
  PAYLOAD_TOO_LARGE: {
    en: 'Request payload exceeds maximum allowed size',
    ml: 'അയച്ച ഫയലിന്റെ വലുപ്പം അനുവദനീയമായ പരിധിയിലധികമാണ്',
  },
  UNSUPPORTED_MEDIA_TYPE: {
    en: 'Unsupported content or media type',
    ml: 'പിന്തുണയ്ക്കാത്ത ഫയൽ അല്ലെങ്കിൽ ഡാറ്റ ഫോർമാറ്റ്',
  },
  RATE_LIMITED: {
    en: 'Too many requests; please retry shortly',
    ml: 'നിരവധി അഭ്യർത്ഥനകൾ; ദയവായി അല്പസമയത്തിന് ശേഷം ശ്രമിക്കുക',
  },
  QUOTA_EXCEEDED: {
    en: 'Account or API quota limit exceeded',
    ml: 'നിങ്ങളുടെ അനുവദനീയമായ പരിധി അവസാനിച്ചിരിക്കുന്നു',
  },
  OTP_TOO_MANY_ATTEMPTS: {
    en: 'Too many OTP attempts; please wait before retrying',
    ml: 'നിരവധി തവണ തെറ്റായ ഒടിപി നൽകി; ദയവായി അല്പസമയം കാത്തിരിക്കുക',
  },
  UPSTREAM_UNAVAILABLE: {
    en: 'Upstream service is temporarily unavailable',
    ml: 'സേവനം താൽക്കാലികമായി ലഭ്യമല്ല, ദയവായി വീണ്ടും ശ്രമിക്കുക',
  },
  INTERNAL_ERROR: {
    en: 'An unexpected internal error occurred',
    ml: 'അപ്രതീക്ഷിതമായ സാങ്കേതിക തകരാർ സംഭവിച്ചു',
  },
});

export interface ApiHttpErrorOptions {
  readonly statusCode?: number;
  readonly localizedMessage?: string;
  readonly details?: readonly ApiErrorDetail[];
  readonly headers?: Readonly<Record<string, string | number>>;
  readonly cause?: unknown;
}

export class ApiHttpError extends Error {
  public readonly code: ErrorCode;
  public readonly statusCode: number;
  public readonly localizedMessage?: string;
  public readonly details?: readonly ApiErrorDetail[];
  public readonly headers?: Readonly<Record<string, string | number>>;

  constructor(code: ErrorCode, message?: string, options: ApiHttpErrorOptions = {}) {
    super(
      message && message.trim().length > 0 ? message.trim() : DEFAULT_ERROR_MESSAGES[code].en,
      options.cause !== undefined ? { cause: options.cause } : undefined,
    );
    this.name = 'ApiHttpError';
    this.code = code;
    this.statusCode = options.statusCode ?? ERROR_HTTP_STATUS[code];
    if (options.localizedMessage !== undefined) {
      this.localizedMessage = options.localizedMessage;
    }
    if (options.details !== undefined) {
      this.details = options.details;
    }
    if (options.headers !== undefined) {
      this.headers = options.headers;
    }
  }
}

export interface ErrorHandlerPluginOptions {
  readonly isProduction?: boolean;
}

function normalizeDetails(raw: unknown): ApiErrorDetail[] {
  if (!Array.isArray(raw)) {
    return [];
  }
  const normalized: ApiErrorDetail[] = [];
  for (const item of raw) {
    if (typeof item !== 'object' || item === null) {
      continue;
    }
    const rec = item as Record<string, unknown>;
    const message =
      typeof rec.message === 'string' && rec.message.trim().length > 0
        ? rec.message.trim()
        : undefined;
    if (!message) {
      continue;
    }
    const field =
      typeof rec.field === 'string' && rec.field.trim().length > 0 ? rec.field.trim() : undefined;
    const issue =
      typeof rec.issue === 'string' && rec.issue.trim().length > 0 ? rec.issue.trim() : undefined;
    normalized.push({
      ...(field !== undefined ? { field } : {}),
      ...(issue !== undefined ? { issue } : {}),
      message,
    });
  }
  return normalized;
}

function resolveLocalizedMessage(
  code: ErrorCode,
  englishMessage: string,
  locale: Language,
  explicitLocalized?: unknown,
): string {
  if (typeof explicitLocalized === 'string' && explicitLocalized.trim().length > 0) {
    return explicitLocalized.trim();
  }
  if (locale !== 'en' && hasMessageCatalog(locale)) {
    return t(locale, `error.${code}`);
  }
  return englishMessage;
}

interface ClassifiedError {
  readonly code: ErrorCode;
  readonly statusCode: number;
  readonly message: string;
  readonly explicitLocalizedMessage?: string;
  readonly details: ApiErrorDetail[];
  readonly headers?: Readonly<Record<string, string | number>>;
  readonly isUnexpected5xx: boolean;
}

function classifyError(err: unknown, isProduction: boolean): ClassifiedError {
  if (err instanceof ApiHttpError) {
    const isInternal = err.code === 'INTERNAL_ERROR';
    const message =
      isInternal && isProduction ? DEFAULT_ERROR_MESSAGES.INTERNAL_ERROR.en : err.message;
    return {
      code: err.code,
      statusCode: err.statusCode,
      message,
      ...(err.localizedMessage !== undefined
        ? { explicitLocalizedMessage: err.localizedMessage }
        : {}),
      details: err.details ? [...err.details] : [],
      ...(err.headers !== undefined ? { headers: err.headers } : {}),
      isUnexpected5xx: false,
    };
  }

  if (isRequestValidationError(err)) {
    const details = extractValidationDetails(err);
    const firstDetailMessage = details[0]?.message;
    return {
      code: 'VALIDATION_ERROR',
      statusCode: ERROR_HTTP_STATUS.VALIDATION_ERROR,
      message: firstDetailMessage ?? DEFAULT_ERROR_MESSAGES.VALIDATION_ERROR.en,
      details,
      isUnexpected5xx: false,
    };
  }

  if (typeof err === 'object' && err !== null) {
    const rec = err as Record<string, unknown>;
    const rawCode = rec.code;
    const rawStatus = typeof rec.statusCode === 'number' ? rec.statusCode : undefined;
    const rawMessage =
      typeof rec.message === 'string' && rec.message.trim().length > 0
        ? rec.message.trim()
        : undefined;

    // Fastify content-type / body size / JSON parse errors
    if (
      rawCode === 'FST_ERR_CTP_INVALID_MEDIA_TYPE' ||
      rawCode === 'FST_ERR_CTP_EMPTY_TYPE' ||
      rawStatus === 415
    ) {
      return {
        code: 'UNSUPPORTED_MEDIA_TYPE',
        statusCode: ERROR_HTTP_STATUS.UNSUPPORTED_MEDIA_TYPE,
        message: rawMessage ?? DEFAULT_ERROR_MESSAGES.UNSUPPORTED_MEDIA_TYPE.en,
        details: [],
        isUnexpected5xx: false,
      };
    }

    if (rawCode === 'FST_ERR_CTP_BODY_TOO_LARGE' || rawStatus === 413) {
      return {
        code: 'PAYLOAD_TOO_LARGE',
        statusCode: ERROR_HTTP_STATUS.PAYLOAD_TOO_LARGE,
        message: rawMessage ?? DEFAULT_ERROR_MESSAGES.PAYLOAD_TOO_LARGE.en,
        details: [],
        isUnexpected5xx: false,
      };
    }

    if (
      rawCode === 'FST_ERR_CTP_INVALID_JSON_BODY' ||
      rawCode === 'FST_ERR_CTP_INVALID_CONTENT_LENGTH' ||
      (err instanceof SyntaxError && rawStatus === 400)
    ) {
      return {
        code: 'VALIDATION_ERROR',
        statusCode: ERROR_HTTP_STATUS.VALIDATION_ERROR,
        message: 'Malformed JSON request body',
        details: [],
        isUnexpected5xx: false,
      };
    }

    // Duck-typed DomainError / contract error carrying a canonical ErrorCode
    const parsedContractCode = ErrorCodeSchema.safeParse(rawCode);
    if (parsedContractCode.success) {
      const code = parsedContractCode.data;
      const statusCode = ERROR_HTTP_STATUS[code];
      const safeMessage =
        code === 'INTERNAL_ERROR' && isProduction
          ? DEFAULT_ERROR_MESSAGES.INTERNAL_ERROR.en
          : (rawMessage ?? DEFAULT_ERROR_MESSAGES[code].en);
      const explicitLocalized =
        typeof rec.localizedMessage === 'string' && rec.localizedMessage.trim().length > 0
          ? rec.localizedMessage.trim()
          : undefined;
      const headers =
        typeof rec.headers === 'object' && rec.headers !== null
          ? (rec.headers as Readonly<Record<string, string | number>>)
          : undefined;

      return {
        code,
        statusCode,
        message: safeMessage,
        ...(explicitLocalized !== undefined ? { explicitLocalizedMessage: explicitLocalized } : {}),
        details: normalizeDetails(rec.details),
        ...(headers !== undefined ? { headers } : {}),
        isUnexpected5xx: code === 'INTERNAL_ERROR',
      };
    }

    // Prisma known constraint errors (duck-typed for Wave 2+ DB routes)
    if (rawCode === 'P2002') {
      return {
        code: 'CONFLICT',
        statusCode: ERROR_HTTP_STATUS.CONFLICT,
        message: DEFAULT_ERROR_MESSAGES.CONFLICT.en,
        details: [],
        isUnexpected5xx: false,
      };
    }

    if (rawCode === 'P2025') {
      return {
        code: 'NOT_FOUND',
        statusCode: ERROR_HTTP_STATUS.NOT_FOUND,
        message: DEFAULT_ERROR_MESSAGES.NOT_FOUND.en,
        details: [],
        isUnexpected5xx: false,
      };
    }

    // Status-based fallbacks (e.g. external rate-limit / HTTP errors)
    if (rawStatus === 429) {
      return {
        code: 'RATE_LIMITED',
        statusCode: ERROR_HTTP_STATUS.RATE_LIMITED,
        message: rawMessage ?? DEFAULT_ERROR_MESSAGES.RATE_LIMITED.en,
        details: [],
        isUnexpected5xx: false,
      };
    }
    if (rawStatus === 401) {
      return {
        code: 'UNAUTHORIZED',
        statusCode: ERROR_HTTP_STATUS.UNAUTHORIZED,
        message: rawMessage ?? DEFAULT_ERROR_MESSAGES.UNAUTHORIZED.en,
        details: [],
        isUnexpected5xx: false,
      };
    }
    if (rawStatus === 403) {
      return {
        code: 'FORBIDDEN',
        statusCode: ERROR_HTTP_STATUS.FORBIDDEN,
        message: rawMessage ?? DEFAULT_ERROR_MESSAGES.FORBIDDEN.en,
        details: [],
        isUnexpected5xx: false,
      };
    }
    if (rawStatus === 404) {
      return {
        code: 'NOT_FOUND',
        statusCode: ERROR_HTTP_STATUS.NOT_FOUND,
        message: rawMessage ?? DEFAULT_ERROR_MESSAGES.NOT_FOUND.en,
        details: [],
        isUnexpected5xx: false,
      };
    }
    if (rawStatus === 409) {
      return {
        code: 'CONFLICT',
        statusCode: ERROR_HTTP_STATUS.CONFLICT,
        message: rawMessage ?? DEFAULT_ERROR_MESSAGES.CONFLICT.en,
        details: [],
        isUnexpected5xx: false,
      };
    }
    if (rawStatus === 503) {
      return {
        code: 'UPSTREAM_UNAVAILABLE',
        statusCode: ERROR_HTTP_STATUS.UPSTREAM_UNAVAILABLE,
        message: rawMessage ?? DEFAULT_ERROR_MESSAGES.UPSTREAM_UNAVAILABLE.en,
        details: [],
        isUnexpected5xx: false,
      };
    }
    if (rawStatus === 400) {
      return {
        code: 'VALIDATION_ERROR',
        statusCode: ERROR_HTTP_STATUS.VALIDATION_ERROR,
        message: rawMessage ?? DEFAULT_ERROR_MESSAGES.VALIDATION_ERROR.en,
        details: [],
        isUnexpected5xx: false,
      };
    }
  }

  const nonProdMessage =
    !isProduction && err instanceof Error && err.message.trim().length > 0
      ? err.message.trim()
      : DEFAULT_ERROR_MESSAGES.INTERNAL_ERROR.en;

  return {
    code: 'INTERNAL_ERROR',
    statusCode: ERROR_HTTP_STATUS.INTERNAL_ERROR,
    message: nonProdMessage,
    details: [],
    isUnexpected5xx: true,
  };
}

const errorHandlerPlugin = fp<ErrorHandlerPluginOptions>(
  async (app: FastifyInstance, opts: ErrorHandlerPluginOptions): Promise<void> => {
    const isProduction = opts.isProduction ?? process.env.NODE_ENV === 'production';

    app.setErrorHandler(async (err, req, reply) => {
      const requestId = req.requestId || extractOrGenerateRequestId(req.headers['x-request-id']);
      const locale = req.locale || parseAcceptLanguage(req.headers['accept-language']);
      const classified = classifyError(err, isProduction);

      if (classified.isUnexpected5xx || classified.statusCode >= 500) {
        req.log.error({ err, requestId, code: classified.code }, 'Request failed with 5xx error');
      } else {
        req.log.warn(
          { requestId, code: classified.code, statusCode: classified.statusCode },
          classified.message,
        );
      }

      if (classified.headers) {
        for (const [headerName, headerVal] of Object.entries(classified.headers)) {
          reply.header(headerName, String(headerVal));
        }
      }
      reply.header('X-Request-Id', requestId);

      const localizedMessage = resolveLocalizedMessage(
        classified.code,
        classified.message,
        locale,
        classified.explicitLocalizedMessage,
      );

      const body: ApiErrorEnvelope = {
        error: {
          code: classified.code,
          message: classified.message,
          localizedMessage,
          details: classified.details,
          requestId,
        },
      };

      return reply.code(classified.statusCode).type('application/json; charset=utf-8').send(body);
    });

    app.setNotFoundHandler(async (req, reply) => {
      const requestId = req.requestId || extractOrGenerateRequestId(req.headers['x-request-id']);
      const locale = req.locale || parseAcceptLanguage(req.headers['accept-language']);
      const message = `Route ${req.method} ${req.url} not found`;
      const localizedMessage = locale === 'ml' ? DEFAULT_ERROR_MESSAGES.NOT_FOUND.ml : message;

      reply.header('X-Request-Id', requestId);

      const body: ApiErrorEnvelope = {
        error: {
          code: 'NOT_FOUND',
          message,
          localizedMessage,
          details: [],
          requestId,
        },
      };

      return reply
        .code(ERROR_HTTP_STATUS.NOT_FOUND)
        .type('application/json; charset=utf-8')
        .send(body);
    });
  },
  {
    name: 'sellox-error-handler',
  },
);

export default errorHandlerPlugin;
