import { z } from 'zod';

// ============================================================================
// Canonical Error Codes & HTTP Status Mappings (00 §8, 04 §1.5, DEC-001)
// ============================================================================

export const ERROR_CODES = [
  'VALIDATION_ERROR',
  'UNAUTHORIZED',
  'TOKEN_EXPIRED',
  'FORBIDDEN',
  'INSUFFICIENT_SCOPE',
  'NOT_FOUND',
  'CONFLICT',
  'LISTING_NOT_EDITABLE',
  'INVALID_STATE_TRANSITION',
  'OFFER_NOT_ALLOWED',
  'APPROVAL_REQUIRED',
  'PAYLOAD_TOO_LARGE',
  'UNSUPPORTED_MEDIA_TYPE',
  'RATE_LIMITED',
  'QUOTA_EXCEEDED',
  'OTP_INVALID',
  'OTP_EXPIRED',
  'OTP_TOO_MANY_ATTEMPTS',
  'UPSTREAM_UNAVAILABLE',
  'INTERNAL_ERROR',
] as const;

export const ErrorCodeSchema = z.enum(ERROR_CODES);
export type ErrorCode = z.infer<typeof ErrorCodeSchema>;
export const ErrorCode = ErrorCodeSchema.enum;

export const ERROR_HTTP_STATUS = {
  VALIDATION_ERROR: 400,
  OTP_INVALID: 400,
  OTP_EXPIRED: 400,
  UNAUTHORIZED: 401,
  TOKEN_EXPIRED: 401,
  FORBIDDEN: 403,
  INSUFFICIENT_SCOPE: 403,
  NOT_FOUND: 404,
  CONFLICT: 409,
  LISTING_NOT_EDITABLE: 409,
  INVALID_STATE_TRANSITION: 409,
  OFFER_NOT_ALLOWED: 409,
  APPROVAL_REQUIRED: 202,
  PAYLOAD_TOO_LARGE: 413,
  UNSUPPORTED_MEDIA_TYPE: 415,
  RATE_LIMITED: 429,
  QUOTA_EXCEEDED: 429,
  OTP_TOO_MANY_ATTEMPTS: 429,
  UPSTREAM_UNAVAILABLE: 503,
  INTERNAL_ERROR: 500,
} as const satisfies Record<ErrorCode, number>;

export type ErrorHttpStatus = (typeof ERROR_HTTP_STATUS)[ErrorCode];

export function getHttpStatusForErrorCode<C extends ErrorCode>(
  code: C,
): (typeof ERROR_HTTP_STATUS)[C] {
  return ERROR_HTTP_STATUS[code];
}

// ============================================================================
// Canonical Error Envelopes (00 §8 + DEC-001 PCC-08-Conventions)
// ============================================================================

export const ApiErrorDetailSchema = z.object({
  field: z.string().min(1).optional(),
  issue: z.string().min(1).optional(),
  message: z.string().min(1),
});
export type ApiErrorDetail = z.infer<typeof ApiErrorDetailSchema>;

export const ApiErrorBodySchema = z.object({
  code: ErrorCodeSchema,
  message: z.string().min(1),
  localizedMessage: z.string().min(1).optional(),
  details: z.array(ApiErrorDetailSchema).optional(),
  requestId: z.string().min(1),
});
export type ApiErrorBody = z.infer<typeof ApiErrorBodySchema>;

export const ApiErrorEnvelopeSchema = z.object({
  error: ApiErrorBodySchema,
});
export type ApiErrorEnvelope = z.infer<typeof ApiErrorEnvelopeSchema>;
