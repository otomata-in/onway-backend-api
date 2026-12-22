/**
 * Canonical English (`en`) Error Message & Parameterized Template Catalogs.
 *
 * Covers all 20 canonical ErrorCode values from docs/00_FOUNDATION_DECISIONS.md §8
 * and docs/04_BACKEND_API_SPEC.md §1.5.
 *
 * Leaf-package rule (AGENTS.md §3): @sellox/config MUST NOT import @sellox/contracts.
 * Parity with @sellox/contracts ERROR_CODES is enforced via automated unit tests.
 */

export const I18N_ERROR_CODES = [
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

export type I18nErrorCode = (typeof I18N_ERROR_CODES)[number];

/**
 * Default standalone English error messages (safe when rendered with zero template vars).
 */
export const ERROR_MESSAGES_EN: Readonly<Record<I18nErrorCode, string>> = Object.freeze({
  VALIDATION_ERROR: 'Please check the highlighted fields and try again.',
  UNAUTHORIZED: 'Please sign in to continue.',
  TOKEN_EXPIRED: 'Your session has expired. Please refresh or sign in again.',
  FORBIDDEN: 'You do not have permission to perform this action.',
  INSUFFICIENT_SCOPE: 'This token does not have the required permission scope for this action.',
  NOT_FOUND: 'The requested item could not be found or is no longer available.',
  CONFLICT: 'This action conflicts with the current state. Please refresh and try again.',
  LISTING_NOT_EDITABLE: 'This listing can no longer be edited in its current status.',
  INVALID_STATE_TRANSITION: 'This action is not valid for the current status. Please refresh and try again.',
  OFFER_NOT_ALLOWED: 'Offers are not available on this listing right now.',
  APPROVAL_REQUIRED: 'This AI action requires your approval in the Agent Action Inbox.',
  PAYLOAD_TOO_LARGE: 'The uploaded file or request exceeds the maximum allowed size.',
  UNSUPPORTED_MEDIA_TYPE: 'This file format is not supported. Use JPEG, PNG, WebP, or MP4.',
  RATE_LIMITED: 'Too many requests right now. Please wait a moment before trying again.',
  QUOTA_EXCEEDED: 'You have reached your account limit for this action.',
  OTP_INVALID: 'The verification code you entered is incorrect. Please try again.',
  OTP_EXPIRED: 'This verification code has expired. Please request a new code.',
  OTP_TOO_MANY_ATTEMPTS: 'Too many verification attempts. Please wait before requesting a new code.',
  UPSTREAM_UNAVAILABLE: 'A required service is temporarily unavailable. Please try again shortly.',
  INTERNAL_ERROR: 'Something went wrong on our end. Please try again in a moment.',
});

/**
 * Context-aware English error templates with `{{placeholder}}` interpolation.
 * Used automatically by `formatLocalizedError` whenever all required placeholders are supplied.
 */
export const ERROR_TEMPLATES_EN: Readonly<Record<I18nErrorCode, string>> = Object.freeze({
  VALIDATION_ERROR: 'Invalid value for {{field}}. Please review and try again.',
  UNAUTHORIZED: 'Authentication failed for {{reason}}. Please sign in again.',
  TOKEN_EXPIRED: 'Your session expired at {{expiredAt}}. Please sign in again.',
  FORBIDDEN: 'Access denied: {{reason}}.',
  INSUFFICIENT_SCOPE: 'Missing required permission scope: {{requiredScope}}.',
  NOT_FOUND: '{{resource}} could not be found or is no longer available.',
  CONFLICT: 'Conflict detected on {{resource}}. Please refresh and try again.',
  LISTING_NOT_EDITABLE: 'Listing {{publicCode}} cannot be edited while its status is {{status}}.',
  INVALID_STATE_TRANSITION: 'Cannot move {{resource}} from {{fromStatus}} to {{toStatus}}.',
  OFFER_NOT_ALLOWED: 'Cannot place an offer on {{listingTitle}}: {{reason}}.',
  APPROVAL_REQUIRED: 'Approve "{{actionLabel}}" in your Agent Action Inbox before execution.',
  PAYLOAD_TOO_LARGE: 'File exceeds the maximum allowed size of {{maxSizeMb}} MB.',
  UNSUPPORTED_MEDIA_TYPE: 'Unsupported format "{{mimeType}}". Allowed formats: JPEG, PNG, WebP, MP4.',
  RATE_LIMITED: 'Too many requests. Please try again in {{retryAfterSec}} seconds.',
  QUOTA_EXCEEDED: 'You have reached the limit of {{limit}} for {{quotaName}}.',
  OTP_INVALID: 'Incorrect verification code. {{remainingAttempts}} attempts remaining.',
  OTP_EXPIRED: 'Verification code expired after {{ttlMinutes}} minutes. Request a new code.',
  OTP_TOO_MANY_ATTEMPTS: 'Too many OTP attempts. Please try again in {{retryAfterSec}} seconds.',
  UPSTREAM_UNAVAILABLE: '{{serviceName}} is temporarily unavailable. Please retry shortly.',
  INTERNAL_ERROR: 'Something went wrong on our end (ref: {{requestId}}). Please try again.',
});

