import { MAX_PRICE_INR, TTLS } from '@sellox/config';
import { DomainError } from '../errors/DomainError.js';
import { assertValidClock } from '../machines/types.js';

const MS_PER_HOUR = 3_600_000;

/** Canonical offer expiration window in hours (`48h` per `00 §14`). */
export const OFFER_EXPIRY_HOURS = TTLS.OFFER_HOURS;

/** Maximum allowed length of a sanitized exchange/offer note. */
export const MAX_EXCHANGE_NOTE_LENGTH = 500;

/** Maximum allowed whole-rupee INR offer amount (`MAX_PRICE_INR`). */
export const MAX_OFFER_AMOUNT_INR = MAX_PRICE_INR;

export interface OfferAmountBounds {
  readonly minAmountInr?: number;
  readonly maxAmountInr?: number;
}

/**
 * Blocks a seller from submitting an offer on their own listing.
 */
export function assertNotSelfOffer(buyerId: string, sellerId: string): void {
  if (buyerId === sellerId) {
    throw DomainError.forbidden('Sellers cannot submit an offer on their own listing');
  }
}

/**
 * Blocks the proposer of an offer from accepting or declining their own offer.
 */
export function assertNotSelfAccept(actorId: string, proposerId: string): void {
  if (actorId === proposerId) {
    throw DomainError.forbidden('Cannot accept or respond to your own offer');
  }
}

/**
 * Validates that an offer amount is a positive whole-rupee integer within bounds.
 */
export function assertValidOfferAmount(
  amountInr: number,
  bounds?: OfferAmountBounds,
): void {
  const minAmountInr = bounds?.minAmountInr ?? 1;
  const maxAmountInr = bounds?.maxAmountInr ?? MAX_OFFER_AMOUNT_INR;

  if (
    typeof amountInr !== 'number' ||
    !Number.isInteger(amountInr) ||
    Number.isNaN(amountInr)
  ) {
    throw DomainError.validation('Offer amount must be a whole-rupee integer', [
      {
        field: 'amountInr',
        issue: 'invalid_integer_inr',
        message: 'Offer amount must be a whole integer in INR',
      },
    ]);
  }

  if (amountInr <= 0 || amountInr < minAmountInr) {
    throw DomainError.validation(
      `Offer amount must be at least ${minAmountInr} INR`,
      [
        {
          field: 'amountInr',
          issue: 'below_minimum',
          message: `Offer amount must be >= ${minAmountInr}`,
        },
      ],
    );
  }

  if (amountInr > maxAmountInr) {
    throw DomainError.validation(
      `Offer amount must not exceed ${maxAmountInr} INR`,
      [
        {
          field: 'amountInr',
          issue: 'above_maximum',
          message: `Offer amount must be <= ${maxAmountInr}`,
        },
      ],
    );
  }
}

/**
 * Computes the UTC expiry timestamp for an offer using injected `now`.
 */
export function computeOfferExpiresAt(
  now: Date,
  expiryHours: number = OFFER_EXPIRY_HOURS,
): Date {
  assertValidClock(now);
  if (!Number.isFinite(expiryHours) || expiryHours <= 0) {
    throw DomainError.validation('Offer expiry hours must be a positive number', [
      { field: 'expiryHours', issue: 'invalid_duration', message: 'Duration must be > 0' },
    ]);
  }
  return new Date(now.getTime() + expiryHours * MS_PER_HOUR);
}

/**
 * Returns `true` when an offer has reached or passed its expiry timestamp.
 */
export function isOfferExpired(expiresAt: Date, now: Date): boolean {
  assertValidClock(expiresAt);
  assertValidClock(now);
  return now.getTime() >= expiresAt.getTime();
}

/**
 * Throws `INVALID_STATE_TRANSITION` if the offer has expired.
 */
export function assertOfferNotExpired(expiresAt: Date, now: Date): void {
  if (isOfferExpired(expiresAt, now)) {
    throw DomainError.invalidTransition('Offer has expired');
  }
}

/**
 * Enforces strict alternating turn-taking for counter-offers between buyer and seller.
 */
export function assertCounterTurnAllowed(params: {
  readonly actorId: string;
  readonly lastProposerId: string;
  readonly buyerId: string;
  readonly sellerId: string;
}): void {
  const { actorId, lastProposerId, buyerId, sellerId } = params;
  if (actorId !== buyerId && actorId !== sellerId) {
    throw DomainError.forbidden('Only offer participants can counter this offer');
  }
  if (actorId === lastProposerId) {
    throw DomainError.invalidTransition(
      'Wait for the counterparty to respond before submitting another counter-offer',
    );
  }
}

/**
 * Sanitizes an optional exchange/offer note:
 * - strips ASCII control characters (except spaces) and HTML tags
 * - collapses excessive whitespace
 * - enforces `MAX_EXCHANGE_NOTE_LENGTH`
 */
export function sanitizeExchangeNote(note: string | null | undefined): string | null {
  if (note === null || note === undefined) {
    return null;
  }

  let withoutControl = '';
  for (let i = 0; i < note.length; i += 1) {
    const code = note.charCodeAt(i);
    if ((code >= 0 && code <= 8) || code === 11 || code === 12 || (code >= 14 && code <= 31) || code === 127) {
      continue;
    }
    withoutControl += note[i];
  }
  const withoutTags = withoutControl.replace(/<[^>]*>/g, '');
  const normalized = withoutTags.replace(/\s+/g, ' ').trim();

  if (normalized.length === 0) {
    return null;
  }

  if (normalized.length > MAX_EXCHANGE_NOTE_LENGTH) {
    throw DomainError.validation(
      `Exchange note must be at most ${MAX_EXCHANGE_NOTE_LENGTH} characters`,
      [
        {
          field: 'exchangeNote',
          issue: 'too_long',
          message: `Exchange note exceeds ${MAX_EXCHANGE_NOTE_LENGTH} characters`,
        },
      ],
    );
  }

  return normalized;
}
