import {
  ERROR_CODES,
  ERROR_HTTP_STATUS,
  type ApiErrorBody,
  type ApiErrorDetail,
  type ErrorCode,
  type ErrorHttpStatus,
  getHttpStatusForErrorCode,
} from '@sellox/contracts';

export {
  ERROR_CODES,
  ERROR_HTTP_STATUS,
  getHttpStatusForErrorCode,
  type ErrorCode,
  type ErrorHttpStatus,
};

/**
 * Structured validation / invariant detail attached to a DomainError.
 * Compatible 1:1 with `@sellox/contracts` `ApiErrorDetail`.
 */
export interface ErrorDetail {
  readonly field?: string;
  readonly issue?: string;
  readonly message: string;
}

export interface DomainErrorOptions {
  readonly messageKey?: string;
  readonly details?: readonly ErrorDetail[];
  readonly cause?: unknown;
}

/**
 * Canonical pure-domain exception mapping 1:1 to all 20 Sell-Ox `ErrorCode`s
 * (`00_FOUNDATION_DECISIONS.md §8`, `10_DOMAIN_LIFECYCLES.md §22.3`).
 */
export class DomainError extends Error {
  public readonly code: ErrorCode;
  public readonly httpStatus: ErrorHttpStatus;
  public readonly messageKey: string;
  public readonly details?: readonly ErrorDetail[];

  constructor(code: ErrorCode, message: string, options?: DomainErrorOptions) {
    super(message, options?.cause !== undefined ? { cause: options.cause } : undefined);
    this.name = 'DomainError';
    Object.setPrototypeOf(this, new.target.prototype);

    if (!(code in ERROR_HTTP_STATUS)) {
      throw new TypeError(`Unknown canonical ErrorCode: "${String(code)}"`);
    }

    this.code = code;
    this.httpStatus = ERROR_HTTP_STATUS[code];
    this.messageKey = options?.messageKey ?? `errors.${code.toLowerCase()}`;
    if (options?.details !== undefined) {
      this.details = Object.freeze(options.details.map((detail) => Object.freeze({ ...detail })));
    }
  }

  /**
   * Serializes this `DomainError` into the canonical API error body (`00 §8`).
   */
  public toApiErrorBody(requestId: string, localizedMessage?: string): ApiErrorBody {
    const mappedDetails: ApiErrorDetail[] | undefined =
      this.details && this.details.length > 0
        ? this.details.map((d) => ({
            ...(d.field !== undefined ? { field: d.field } : {}),
            ...(d.issue !== undefined ? { issue: d.issue } : {}),
            message: d.message,
          }))
        : undefined;

    return {
      code: this.code,
      message: this.message,
      ...(localizedMessage !== undefined ? { localizedMessage } : {}),
      ...(mappedDetails !== undefined ? { details: mappedDetails } : {}),
      requestId,
    };
  }

  public static validation(
    message: string,
    details?: readonly ErrorDetail[],
    messageKey?: string,
  ): DomainError {
    return new DomainError('VALIDATION_ERROR', message, {
      ...(details !== undefined ? { details } : {}),
      ...(messageKey !== undefined ? { messageKey } : {}),
    });
  }

  public static unauthorized(message = 'Authentication required', options?: DomainErrorOptions): DomainError {
    return new DomainError('UNAUTHORIZED', message, options);
  }

  public static tokenExpired(message = 'Token has expired', options?: DomainErrorOptions): DomainError {
    return new DomainError('TOKEN_EXPIRED', message, options);
  }

  public static forbidden(message = 'Access denied', options?: DomainErrorOptions): DomainError {
    return new DomainError('FORBIDDEN', message, options);
  }

  public static insufficientScope(
    message = 'Insufficient token scope',
    options?: DomainErrorOptions,
  ): DomainError {
    return new DomainError('INSUFFICIENT_SCOPE', message, options);
  }

  public static notFound(message = 'Resource not found', options?: DomainErrorOptions): DomainError {
    return new DomainError('NOT_FOUND', message, options);
  }

  public static conflict(message = 'Resource state conflict', options?: DomainErrorOptions): DomainError {
    return new DomainError('CONFLICT', message, options);
  }

  public static listingNotEditable(
    message = 'Listing cannot be edited in its current state',
    options?: DomainErrorOptions,
  ): DomainError {
    return new DomainError('LISTING_NOT_EDITABLE', message, options);
  }

  public static invalidTransition(
    message: string,
    options?: DomainErrorOptions,
  ): DomainError {
    return new DomainError('INVALID_STATE_TRANSITION', message, options);
  }

  public static offerNotAllowed(
    message = 'Offers are not allowed on this listing',
    options?: DomainErrorOptions,
  ): DomainError {
    return new DomainError('OFFER_NOT_ALLOWED', message, options);
  }

  public static approvalRequired(
    message = 'Human approval is required before executing this action',
    options?: DomainErrorOptions,
  ): DomainError {
    return new DomainError('APPROVAL_REQUIRED', message, options);
  }

  public static payloadTooLarge(
    message = 'Payload exceeds maximum allowed size',
    options?: DomainErrorOptions,
  ): DomainError {
    return new DomainError('PAYLOAD_TOO_LARGE', message, options);
  }

  public static unsupportedMediaType(
    message = 'Media type is not supported',
    options?: DomainErrorOptions,
  ): DomainError {
    return new DomainError('UNSUPPORTED_MEDIA_TYPE', message, options);
  }

  public static rateLimited(message = 'Too many requests', options?: DomainErrorOptions): DomainError {
    return new DomainError('RATE_LIMITED', message, options);
  }

  public static quotaExceeded(message = 'Quota limit exceeded', options?: DomainErrorOptions): DomainError {
    return new DomainError('QUOTA_EXCEEDED', message, options);
  }

  public static otpInvalid(message = 'Invalid OTP code', options?: DomainErrorOptions): DomainError {
    return new DomainError('OTP_INVALID', message, options);
  }

  public static otpExpired(message = 'OTP code has expired', options?: DomainErrorOptions): DomainError {
    return new DomainError('OTP_EXPIRED', message, options);
  }

  public static otpTooManyAttempts(
    message = 'Maximum OTP attempts or requests exceeded',
    options?: DomainErrorOptions,
  ): DomainError {
    return new DomainError('OTP_TOO_MANY_ATTEMPTS', message, options);
  }

  public static upstreamUnavailable(
    message = 'Upstream service is temporarily unavailable',
    options?: DomainErrorOptions,
  ): DomainError {
    return new DomainError('UPSTREAM_UNAVAILABLE', message, options);
  }

  public static internal(message = 'Internal server error', options?: DomainErrorOptions): DomainError {
    return new DomainError('INTERNAL_ERROR', message, options);
  }
}

export function isDomainError(err: unknown): err is DomainError {
  return err instanceof DomainError;
}
