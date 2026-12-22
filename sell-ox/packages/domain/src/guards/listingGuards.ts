import {
  ACTIVE_LISTING_LIMITS,
  LISTING_VALIDITY,
  MAX_PRICE_INR,
  MEDIA_LIMITS,
  NEW_ACCOUNT_LIMITS,
} from '@sellox/config';
import {
  evaluateVisibleWhen,
  ItemConditionSchema,
  validateListingAttributesAgainstSchema,
  type CategorySchemaDto,
  type ItemCondition,
  type ListingAttributeValidationResult,
  type ListingType,
  type ListingValidationContext,
  type QuotaTier,
} from '@sellox/contracts';
import { DomainError, type ErrorDetail } from '../errors/DomainError.js';
import { assertValidClock } from '../machines/types.js';

export {
  evaluateVisibleWhen,
  validateListingAttributesAgainstSchema,
  type CategorySchemaDto,
  type ListingAttributeValidationResult,
  type ListingValidationContext,
};

const MS_PER_DAY = 86_400_000;

/** Early renewal window before `expiresAt` (`7 days` per `10 §3.1, §3.3`). */
export const LISTING_EARLY_RENEW_WINDOW_DAYS = 7;

/** Maximum unpublished drafts allowed per seller (`10 §3.3`). */
export const MAX_DRAFT_LISTINGS_PER_USER = 100;

/** Minimum percentage price drop (`5%`) required to trigger `PRICE_DROP` alerts (`10 §3.3, §10.3`). */
export const MIN_PRICE_DROP_ALERT_PCT = 5;

/**
 * Title stored for a draft whose seller has not written one yet (`ListingCardDto.title` is non-empty).
 * `PUBLISH` treats it as missing.
 */
export const DRAFT_TITLE_PLACEHOLDER = 'Untitled Draft';

export interface ValidatePricingAndTypeInput {
  readonly listingType: ListingType;
  readonly priceInr: number;
  readonly modeKey: string;
  readonly categoryKey?: string;
  /** Phase 3 override if non-real-estate rentals are enabled; defaults to `false` (MVP `01 §2.2`). */
  readonly allowNonRealEstateRent?: boolean;
  /** Unpublished drafts may omit the price (`priceInr === 0`); `PUBLISH` re-checks it. */
  readonly allowIncomplete?: boolean;
}

export interface ValidateConditionInput {
  readonly modeKey: string;
  readonly categoryKey?: string;
  readonly condition: ItemCondition | null | undefined;
  /** Defaults to `true` for non-`real_estate` categories (`01 §18 PCC-03`). */
  readonly requiresCondition?: boolean;
  /** Unpublished drafts may omit the condition; `PUBLISH` re-checks it. */
  readonly allowIncomplete?: boolean;
}

export interface ActiveQuotaCheckInput {
  readonly activeListingsCount: number;
  readonly quotaTier?: QuotaTier;
  readonly isPro?: boolean;
  readonly isDealerVerified?: boolean;
  readonly customLimit?: number;
}

export interface NewAccountPublishVelocityInput {
  readonly accountCreatedAt: Date;
  readonly now: Date;
  readonly publishesInLast24h: number;
}

export interface RenewEligibilityInput {
  readonly status: string;
  readonly expiresAt: Date | null;
  readonly deletedAt?: Date | null;
  readonly now: Date;
}

export interface DetectPriceDropAlertInput {
  readonly oldPriceInr: number;
  readonly newPriceInr: number;
  /**
   * Optional baseline price (`Watch.priceAtWatchInr` or `lastNotifiedPriceInr`) for
   * anti-oscillation hysteresis (`10 §10.4`).
   */
  readonly baselinePriceInr?: number;
}

export interface PriceDropAlertEvaluation {
  readonly shouldAlert: boolean;
  readonly dropAmountInr: number;
  readonly dropRatio: number;
  readonly dropPercent: number;
  readonly nextBaselineInr: number;
}

/**
 * Returns `true` when `modeKey` or `categoryKey` belongs to `real_estate`.
 */
export function isRealEstateListing(modeKey: string, categoryKey?: string): boolean {
  return (
    modeKey === 'real_estate' ||
    (categoryKey !== undefined && categoryKey.startsWith('real_estate.'))
  );
}

/**
 * Returns canonical validity duration in days (`60` for `real_estate`, `30` for all other modes per `00 §14`).
 */
export function getListingValidityDays(modeKey: string, categoryKey?: string): number {
  return isRealEstateListing(modeKey, categoryKey)
    ? LISTING_VALIDITY.REAL_ESTATE_DAYS
    : LISTING_VALIDITY.DEFAULT_DAYS;
}

/**
 * Pure guard enforcing money & `ListingType` invariants (`00 D-21`, `01 §18 PCC-03`, `DEC-001`):
 * - `priceInr` must be an integer whole rupee in `[0, MAX_PRICE_INR]`
 * - `GIVEAWAY => priceInr === 0`
 * - `SALE | RENT => priceInr > 0`
 * - `RENT => modeKey === 'real_estate'` in MVP
 */
export function assertValidListingPricingAndType(
  input: ValidatePricingAndTypeInput,
): void {
  const details: ErrorDetail[] = [];

  if (
    typeof input.priceInr !== 'number' ||
    !Number.isInteger(input.priceInr) ||
    input.priceInr < 0 ||
    input.priceInr > MAX_PRICE_INR
  ) {
    details.push({
      field: 'priceInr',
      issue: 'invalid_integer_inr',
      message: `priceInr must be a whole integer rupee amount between 0 and ${MAX_PRICE_INR}`,
    });
  } else if (input.listingType === 'GIVEAWAY' && input.priceInr !== 0) {
    details.push({
      field: 'priceInr',
      issue: 'giveaway_must_be_zero',
      message: 'GIVEAWAY listings must have priceInr === 0',
    });
  } else if (
    (input.listingType === 'SALE' || input.listingType === 'RENT') &&
    input.priceInr <= 0 &&
    !input.allowIncomplete
  ) {
    details.push({
      field: 'priceInr',
      issue: 'must_be_positive',
      message: `${input.listingType} listings must have priceInr > 0`,
    });
  }

  if (
    input.listingType === 'RENT' &&
    !input.allowNonRealEstateRent &&
    !isRealEstateListing(input.modeKey, input.categoryKey)
  ) {
    details.push({
      field: 'listingType',
      issue: 'rent_restricted_to_real_estate',
      message: 'RENT listings are restricted to real_estate mode in MVP',
    });
  }

  if (details.length > 0) {
    throw DomainError.validation(details[0]?.message ?? 'Invalid listing pricing or type', details);
  }
}

/**
 * Pure guard enforcing `ItemCondition` invariants (`00 §5`, `AGENTS.md §4`, `DEC-001`):
 * - `real_estate => condition === null`
 * - `non-real_estate => condition !== null` (when `requiresCondition !== false`) and valid `ItemCondition`
 */
export function assertValidListingCondition(input: ValidateConditionInput): void {
  const realEstate = isRealEstateListing(input.modeKey, input.categoryKey);

  if (realEstate) {
    if (input.condition !== null) {
      throw DomainError.validation('condition must be null for real_estate listings', [
        {
          field: 'condition',
          issue: 'must_be_null',
          message: 'condition must be null for all real_estate listings',
        },
      ]);
    }
    return;
  }

  const requiresCondition = input.requiresCondition ?? true;
  if (input.condition === null || input.condition === undefined) {
    if (requiresCondition && !input.allowIncomplete) {
      throw DomainError.validation('condition is required for non-real_estate listings', [
        {
          field: 'condition',
          issue: 'required',
          message: 'condition must not be null for non-real_estate listings',
        },
      ]);
    }
    return;
  }

  const parsed = ItemConditionSchema.safeParse(input.condition);
  if (!parsed.success) {
    throw DomainError.validation(`Invalid item condition "${String(input.condition)}"`, [
      {
        field: 'condition',
        issue: 'invalid_enum',
        message: 'condition must be one of NEW, LIKE_NEW, GOOD, FAIR, FOR_PARTS',
      },
    ]);
  }
}

/**
 * Validates dynamic `attributes` against a `CategorySchemaDto` and throws `DomainError.validation`
 * with structured field details on failure.
 */
export function assertListingAttributesMatchSchema(
  attributes: Readonly<Record<string, unknown>>,
  schema: CategorySchemaDto,
  listingType: ListingType,
  context?: ListingValidationContext,
): Record<string, unknown> {
  const validation = validateListingAttributesAgainstSchema(
    attributes,
    schema,
    listingType,
    context,
  );
  if (!validation.valid) {
    const details: ErrorDetail[] = validation.errors.map((err) => ({
      ...(err.field !== undefined ? { field: err.field } : {}),
      ...(err.issue !== undefined ? { issue: err.issue } : {}),
      message: err.message,
    }));
    throw DomainError.validation(
      details[0]?.message ?? `Listing attributes failed '${schema.categoryKey}' schema validation`,
      details,
    );
  }
  return validation.sanitizedAttributes;
}

/** Attribute validation issues that mean "not filled in yet" rather than "wrong". */
const INCOMPLETE_ATTRIBUTE_ISSUES: ReadonlySet<string> = new Set([
  'required',
  'must_be_positive',
  'invalid_listing_type',
]);

/**
 * Draft variant of `assertListingAttributesMatchSchema`: missing values are allowed because the
 * seller is still filling the form in, but any value that is present must be valid.
 */
export function assertDraftAttributesMatchSchema(
  attributes: Readonly<Record<string, unknown>>,
  schema: CategorySchemaDto,
  listingType: ListingType,
): Record<string, unknown> {
  const validation = validateListingAttributesAgainstSchema(attributes, schema, listingType);
  const invalid = validation.errors.filter(
    (err) => err.issue === undefined || !INCOMPLETE_ATTRIBUTE_ISSUES.has(err.issue),
  );
  if (invalid.length > 0) {
    const details: ErrorDetail[] = invalid.map((err) => ({
      ...(err.field !== undefined ? { field: err.field } : {}),
      ...(err.issue !== undefined ? { issue: err.issue } : {}),
      message: err.message,
    }));
    throw DomainError.validation(details[0]?.message ?? 'Invalid listing attributes', details);
  }
  return validation.sanitizedAttributes;
}

/** Requires a seller-written title before a listing goes live. */
export function assertHasTitleForPublish(title: string): void {
  const trimmed = title.trim();
  if (trimmed.length === 0 || trimmed === DRAFT_TITLE_PLACEHOLDER) {
    throw DomainError.validation('Add a title before publishing', [
      { field: 'title', issue: 'required', message: 'Add a title before publishing' },
    ]);
  }
}

/**
 * Resolves concurrent active-listing cap (`20` Free / `200` Pro per `00 §14`).
 */
export function resolveActiveListingLimit(
  input: Pick<ActiveQuotaCheckInput, 'quotaTier' | 'isPro' | 'isDealerVerified' | 'customLimit'>,
): number {
  if (input.customLimit !== undefined) {
    return input.customLimit;
  }
  if (input.quotaTier === 'PRO' || input.isPro === true || input.isDealerVerified === true) {
    return ACTIVE_LISTING_LIMITS.PRO;
  }
  return ACTIVE_LISTING_LIMITS.FREE;
}

/**
 * Pure guard enforcing active listing quota (`20` Free / `200` Pro per `00 §14`).
 */
export function assertActiveListingQuotaAvailable(input: ActiveQuotaCheckInput): number {
  const limit = resolveActiveListingLimit(input);
  if (input.activeListingsCount >= limit) {
    throw DomainError.quotaExceeded(
      `Active listing quota (${limit}) reached; archive, pause, or mark an item sold first`,
    );
  }
  return limit;
}

/**
 * Pure guard enforcing new-account `< 24h` publish cap (`3` listings in first 24 hours per `00 §14`).
 */
export function assertNewAccountPublishQuotaAvailable(
  input: NewAccountPublishVelocityInput,
): void {
  assertValidClock(input.now);
  assertValidClock(input.accountCreatedAt);

  const accountAgeMs = input.now.getTime() - input.accountCreatedAt.getTime();
  if (
    accountAgeMs < MS_PER_DAY &&
    input.publishesInLast24h >= NEW_ACCOUNT_LIMITS.FIRST_24H_LISTINGS
  ) {
    throw DomainError.quotaExceeded(
      `New accounts (< 24h) can publish at most ${NEW_ACCOUNT_LIMITS.FIRST_24H_LISTINGS} listings in 24 hours`,
    );
  }
}

/**
 * Pure guard requiring `>= 1` `READY` photo before publishing or keeping a live listing (`00 §14`, `10 §3.3`).
 */
export function assertHasReadyPhotoForPublish(readyImageCount: number): void {
  if (!Number.isInteger(readyImageCount) || readyImageCount < MEDIA_LIMITS.MIN_PHOTOS_PER_LISTING) {
    throw DomainError.invalidTransition(
      `Listing requires at least ${MEDIA_LIMITS.MIN_PHOTOS_PER_LISTING} READY photo to publish`,
    );
  }
}

/**
 * Evaluates whether a listing is eligible for renewal (`10 §3.1, §3.3`):
 * - Not soft-deleted (`deletedAt == null`)
 * - Either already `EXPIRED` OR (`ACTIVE` and within `7 days` before `expiresAt`)
 */
export function isListingEligibleForRenew(input: RenewEligibilityInput): boolean {
  assertValidClock(input.now);
  if (input.deletedAt !== undefined && input.deletedAt !== null) {
    return false;
  }
  if (input.status === 'EXPIRED') {
    return true;
  }
  if (input.status === 'ACTIVE' && input.expiresAt !== null) {
    const remainingMs = input.expiresAt.getTime() - input.now.getTime();
    return remainingMs <= LISTING_EARLY_RENEW_WINDOW_DAYS * MS_PER_DAY;
  }
  return false;
}

/**
 * Pure `>= 5%` price-drop delta detector (`10 §3.3, §10.3–10.4`).
 *
 * Uses exact integer arithmetic (`drop * 100 >= base * 5`) to eliminate IEEE-754 boundary drift
 * and optionally checks against `baselinePriceInr` (`Watch.priceAtWatchInr` / last alerted baseline)
 * to prevent seller price-toggle spam (`₹50,000 -> ₹55,000 -> ₹49,500`).
 */
export function detectPriceDropAlert(
  input: DetectPriceDropAlertInput,
): PriceDropAlertEvaluation {
  const { oldPriceInr, newPriceInr, baselinePriceInr } = input;
  const currentBaseline = baselinePriceInr ?? oldPriceInr;

  if (
    !Number.isInteger(oldPriceInr) ||
    !Number.isInteger(newPriceInr) ||
    oldPriceInr <= 0 ||
    newPriceInr < 0 ||
    newPriceInr >= oldPriceInr
  ) {
    return Object.freeze({
      shouldAlert: false,
      dropAmountInr: 0,
      dropRatio: 0,
      dropPercent: 0,
      nextBaselineInr: currentBaseline,
    });
  }

  const stepDropInr = oldPriceInr - newPriceInr;
  const meetsStepThreshold = stepDropInr * 100 >= oldPriceInr * MIN_PRICE_DROP_ALERT_PCT;

  let meetsBaselineThreshold = true;
  if (baselinePriceInr !== undefined) {
    if (baselinePriceInr <= 0 || newPriceInr >= baselinePriceInr) {
      meetsBaselineThreshold = false;
    } else {
      const baselineDropInr = baselinePriceInr - newPriceInr;
      meetsBaselineThreshold =
        baselineDropInr * 100 >= baselinePriceInr * MIN_PRICE_DROP_ALERT_PCT;
    }
  }

  const shouldAlert = meetsStepThreshold && meetsBaselineThreshold;
  const referenceBase = baselinePriceInr !== undefined ? baselinePriceInr : oldPriceInr;
  const effectiveDropInr = Math.max(0, referenceBase - newPriceInr);
  const dropRatio = referenceBase > 0 ? effectiveDropInr / referenceBase : 0;
  const dropPercent = Number((dropRatio * 100).toFixed(2));

  return Object.freeze({
    shouldAlert,
    dropAmountInr: shouldAlert ? effectiveDropInr : stepDropInr,
    dropRatio,
    dropPercent,
    nextBaselineInr: shouldAlert ? newPriceInr : currentBaseline,
  });
}

