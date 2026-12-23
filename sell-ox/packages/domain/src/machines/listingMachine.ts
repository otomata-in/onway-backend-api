import { LISTING_VALIDITY } from '@sellox/config';
import type {
  BoostPlan,
  CategorySchemaDto,
  ItemCondition,
  ListingStatus,
  ListingType,
  LocationPrecision,
  ModerationActionType,
  NotificationType,
  QuotaTier,
  RiskLevel,
  UserStatus,
} from '@sellox/contracts';
import { DomainError } from '../errors/DomainError.js';
import { createDomainEvent, type DomainEvent } from '../events/DomainEvent.js';
import {
  assertActiveListingQuotaAvailable,
  assertDraftAttributesMatchSchema,
  assertHasReadyPhotoForPublish,
  assertHasTitleForPublish,
  assertListingAttributesMatchSchema,
  assertNewAccountPublishQuotaAvailable,
  assertValidListingCondition,
  assertValidListingPricingAndType,
  detectPriceDropAlert,
  getListingValidityDays,
  isListingEligibleForRenew,
  MAX_DRAFT_LISTINGS_PER_USER,
  validateListingAttributesAgainstSchema,
} from '../guards/listingGuards.js';
import {
  assertValidCoordinates,
  computePublicLocation,
  evaluateLocationMove,
} from '../guards/locationPrivacy.js';
import {
  assertActiveUser,
  assertModeratorOrAdmin,
  assertValidClock,
  createTransitionResult,
  resolveActor,
  type MachineContext,
  type TransitionResult,
} from './types.js';

const MS_PER_HOUR = 3_600_000;
const MS_PER_DAY = 86_400_000;
const RISK_AUTO_HOLD_THRESHOLD = 80;
const VERIFIED_REPORTS_AUTO_HOLD_THRESHOLD = 3;

export interface ListingSnapshot {
  readonly id: string;
  readonly sellerId: string;
  readonly modeKey: string;
  readonly categoryKey: string;
  readonly listingType: ListingType;
  readonly status: ListingStatus;
  readonly title: string;
  readonly description: string;
  readonly priceInr: number;
  readonly negotiable: boolean;
  readonly condition: ItemCondition | null;
  readonly attributes: Readonly<Record<string, unknown>>;
  readonly exactLat: number;
  readonly exactLng: number;
  readonly publicLat: number;
  readonly publicLng: number;
  readonly locationPrecision: LocationPrecision;
  readonly fuzzEpoch: number;
  readonly readyImageCount: number;
  readonly riskScore: number;
  readonly riskLevel: RiskLevel;
  readonly publishedAt: Date | null;
  readonly expiresAt: Date | null;
  readonly soldAt: Date | null;
  readonly deletedAt: Date | null;
  readonly reservedUntil: Date | null;
  readonly reservedOfferId: string | null;
  readonly boostedUntil: Date | null;
  readonly boostPlan: BoostPlan | null;
  readonly version: number;
}

export type ListingSideEffect =
  | { readonly kind: 'ENQUEUE_QUEUE'; readonly queue: 'listing.embed' | 'listing.risk_scan' | 'listing.price_eval' | 'alerts.match' | 'intel.aggregate'; readonly listingId: string; readonly trigger?: string }
  | { readonly kind: 'EMIT_SOCKET_STATUS_CHANGED'; readonly listingId: string; readonly status: ListingStatus }
  | { readonly kind: 'RECORD_PRICE_HISTORY'; readonly listingId: string; readonly oldPriceInr: number; readonly newPriceInr: number }
  | { readonly kind: 'BUST_LISTING_CACHE'; readonly listingId: string }
  | { readonly kind: 'DECLINE_OPEN_OFFERS'; readonly listingId: string; readonly exceptOfferId?: string }
  | { readonly kind: 'CANCEL_OPEN_VISITS'; readonly listingId: string; readonly exceptConversationId?: string }
  | { readonly kind: 'TERMINATE_ACTIVE_BOOST'; readonly listingId: string }
  | { readonly kind: 'COMPLETE_DEAL_CONVERSATION'; readonly conversationId: string }
  | { readonly kind: 'CANCEL_RESERVED_DEAL_CONVERSATION'; readonly listingId: string }
  | { readonly kind: 'NOTIFY_WATCHERS_SOLD'; readonly listingId: string }
  | { readonly kind: 'ENQUEUE_NOTIFICATION'; readonly userId: string; readonly notificationType: Extract<NotificationType, 'LISTING_APPROVED' | 'LISTING_REJECTED' | 'LISTING_EXPIRED' | 'LISTING_EXPIRING' | 'SYSTEM'>; readonly dedupKey?: string }
  | { readonly kind: 'RECORD_MODERATION_ACTION'; readonly targetListingId: string; readonly moderatorId: string; readonly actionType: Extract<ModerationActionType, 'APPROVE' | 'REJECT' | 'REMOVE' | 'RESTORE'>; readonly reasonCode: string };

export interface CreateListingDraftInput {
  readonly id: string;
  readonly sellerId: string;
  readonly modeKey: string;
  readonly categoryKey: string;
  readonly listingType: ListingType;
  readonly title: string;
  readonly description: string;
  readonly priceInr: number;
  readonly negotiable?: boolean;
  readonly condition: ItemCondition | null;
  readonly attributes?: Readonly<Record<string, unknown>>;
  readonly exactLat: number;
  readonly exactLng: number;
  readonly locationPrecision?: LocationPrecision;
  readonly fuzzSecret?: string;
  readonly readyImageCount?: number;
  readonly currentDraftCount?: number;
  readonly categorySchema?: CategorySchemaDto;
}

export interface PublishListingContext {
  readonly activeListingsCount: number;
  readonly quotaTier?: QuotaTier;
  readonly activeListingsLimit?: number;
  readonly publishesInLast24h?: number;
  /** Optional geographic guard (defaults to `true` for pan-India availability). */
  readonly inServiceBoundary?: boolean;
  readonly schemaValid?: boolean;
  readonly categorySchema?: CategorySchemaDto;
  readonly requiresMandatoryReview?: boolean;
  readonly prePublishRiskScore?: number;
}

export type ListingCommand =
  | {
      readonly type: 'EDIT';
      readonly title?: string;
      readonly description?: string;
      readonly listingType?: ListingType;
      readonly categoryKey?: string;
      readonly priceInr?: number;
      readonly negotiable?: boolean;
      readonly condition?: ItemCondition | null;
      readonly attributes?: Readonly<Record<string, unknown>>;
      readonly attributesValid?: boolean;
      readonly categorySchema?: CategorySchemaDto;
      readonly exactLat?: number;
      readonly exactLng?: number;
      readonly locationPrecision?: LocationPrecision;
      readonly fuzzSecret?: string;
      readonly readyImageCount?: number;
      readonly prohibitedPrecheckHit?: boolean;
    }
  | {
      readonly type: 'PUBLISH';
      readonly quota: PublishListingContext;
    }
  | {
      readonly type: 'PAUSE';
      readonly hasAcceptedOffer?: boolean;
    }
  | {
      readonly type: 'RESUME';
      readonly activeListingsCount: number;
      readonly quotaTier?: QuotaTier;
      readonly activeListingsLimit?: number;
    }
  | {
      readonly type: 'RESERVE';
      readonly hours?: number;
      readonly acceptedOfferId?: string;
    }
  | {
      readonly type: 'RELEASE_RESERVATION';
    }
  | {
      readonly type: 'MARK_SOLD';
      readonly buyerConversationId?: string;
    }
  | {
      readonly type: 'RENEW';
      readonly activeListingsCount: number;
      readonly quotaTier?: QuotaTier;
      readonly activeListingsLimit?: number;
    }
  | {
      readonly type: 'EXPIRE';
    }
  | {
      readonly type: 'AUTO_QUARANTINE';
      readonly reason: string;
      readonly riskScore: number;
      readonly verifiedReports24h?: number;
    }
  | {
      readonly type: 'MODERATE';
      readonly action: Extract<ModerationActionType, 'APPROVE' | 'REJECT' | 'REMOVE' | 'RESTORE'>;
      readonly reasonCode: string;
      readonly sellerStatus?: UserStatus;
    }
  | {
      readonly type: 'REMOVE';
    };

/**
 * Returns `true` if a listing can accept owner `EDIT` mutations (`10 §3.4`).
 * Terminal `SOLD` and `REMOVED` states always throw `409 LISTING_NOT_EDITABLE`.
 */
export function isListingEditable(status: ListingStatus): boolean {
  return status !== 'SOLD' && status !== 'REMOVED';
}

/**
 * Evaluates whether an `ACTIVE` listing is inside the 3-day `LISTING_EXPIRING` reminder window
 * (`00 §10`, `10 §3.4`) and computes its idempotent `dedupKey`.
 */
export function evaluateExpiringSoonReminder(
  listing: Pick<ListingSnapshot, 'id' | 'status' | 'expiresAt'>,
  now: Date,
): { readonly shouldNotify: boolean; readonly dedupKey: string | null } {
  assertValidClock(now);
  if (listing.status !== 'ACTIVE' || listing.expiresAt === null) {
    return Object.freeze({ shouldNotify: false, dedupKey: null });
  }

  const remainingMs = listing.expiresAt.getTime() - now.getTime();
  const windowMs = LISTING_VALIDITY.EXPIRING_REMINDER_DAYS * MS_PER_DAY;
  if (remainingMs <= 0 || remainingMs > windowMs) {
    return Object.freeze({ shouldNotify: false, dedupKey: null });
  }

  const expiresAtEpochDay = Math.floor(listing.expiresAt.getTime() / MS_PER_DAY);
  return Object.freeze({
    shouldNotify: true,
    dedupKey: `expiring:${listing.id}:${expiresAtEpochDay}`,
  });
}

function deriveRiskLevel(score: number): RiskLevel {
  if (score >= RISK_AUTO_HOLD_THRESHOLD) {
    return 'HIGH';
  }
  if (score >= 40) {
    return 'MEDIUM';
  }
  return 'LOW';
}

function assertListingOwner(listing: ListingSnapshot, ctx: MachineContext) {
  const actor = assertActiveUser(ctx);
  if (actor.userId !== listing.sellerId) {
    throw DomainError.forbidden('Only the listing owner can perform this action');
  }
  return actor;
}

/**
 * Pure factory creating an initial `DRAFT` listing (`10 §3.3`).
 */
export function createListingDraft(
  input: CreateListingDraftInput,
  ctx: MachineContext,
): TransitionResult<ListingSnapshot, ListingSideEffect> {
  assertValidClock(ctx.now);
  const actor = assertActiveUser(ctx);

  if (actor.userId !== input.sellerId) {
    throw DomainError.forbidden('Cannot create a listing draft on behalf of another seller');
  }

  if (
    input.currentDraftCount !== undefined &&
    input.currentDraftCount >= MAX_DRAFT_LISTINGS_PER_USER
  ) {
    throw DomainError.quotaExceeded(
      `Maximum draft listings (${MAX_DRAFT_LISTINGS_PER_USER}) reached`,
    );
  }

  const trimmedTitle = input.title.trim();
  const trimmedDescription = input.description.trim();
  if (trimmedTitle.length === 0) {
    throw DomainError.validation('Listing title must not be empty', [
      { field: 'title', issue: 'required', message: 'Listing title is required' },
    ]);
  }

  assertValidListingPricingAndType({
    listingType: input.listingType,
    priceInr: input.priceInr,
    modeKey: input.modeKey,
    categoryKey: input.categoryKey,
    allowIncomplete: true,
  });

  assertValidListingCondition({
    modeKey: input.modeKey,
    categoryKey: input.categoryKey,
    condition: input.condition,
    allowIncomplete: true,
    ...(input.categorySchema !== undefined
      ? { requiresCondition: input.categorySchema.requiresCondition }
      : {}),
  });

  assertValidCoordinates(input.exactLat, input.exactLng);

  const rawAttrs = input.attributes ?? {};
  const validatedAttrs = input.categorySchema
    ? assertDraftAttributesMatchSchema(rawAttrs, input.categorySchema, input.listingType)
    : { ...rawAttrs };

  const precision: LocationPrecision = input.locationPrecision ?? 'APPROXIMATE';
  const publicCoords =
    precision === 'APPROXIMATE' && input.fuzzSecret !== undefined
      ? computePublicLocation({
          listingId: input.id,
          exactLat: input.exactLat,
          exactLng: input.exactLng,
          precision,
          fuzzSecret: input.fuzzSecret,
          fuzzEpoch: 0,
        })
      : { publicLat: input.exactLat, publicLng: input.exactLng };

  const snapshot: ListingSnapshot = {
    id: input.id,
    sellerId: input.sellerId,
    modeKey: input.modeKey,
    categoryKey: input.categoryKey,
    listingType: input.listingType,
    status: 'DRAFT',
    title: trimmedTitle,
    description: trimmedDescription,
    priceInr: input.priceInr,
    negotiable: input.negotiable ?? input.listingType !== 'GIVEAWAY',
    condition: input.condition,
    attributes: Object.freeze({ ...validatedAttrs }),
    exactLat: input.exactLat,
    exactLng: input.exactLng,
    publicLat: publicCoords.publicLat,
    publicLng: publicCoords.publicLng,
    locationPrecision: precision,
    fuzzEpoch: 0,
    readyImageCount: input.readyImageCount ?? 0,
    riskScore: 0,
    riskLevel: 'LOW',
    publishedAt: null,
    expiresAt: null,
    soldAt: null,
    deletedAt: null,
    reservedUntil: null,
    reservedOfferId: null,
    boostedUntil: null,
    boostPlan: null,
    version: 1,
  };

  const event = createDomainEvent(
    'ListingDraftCreated',
    {
      listingId: snapshot.id,
      sellerId: snapshot.sellerId,
      categoryKey: snapshot.categoryKey,
    },
    {
      now: ctx.now,
      aggregateType: 'Listing',
      aggregateId: snapshot.id,
      actorId: actor.userId,
      ...(ctx.requestId !== undefined ? { requestId: ctx.requestId } : {}),
    },
  );

  return createTransitionResult({
    state: snapshot,
    events: [event],
    effects: [],
  });
}

/**
 * Pure state machine transitioning `ListingSnapshot` across all 9 canonical `ListingStatus`
 * states (`DRAFT`, `PENDING_REVIEW`, `ACTIVE`, `PAUSED`, `RESERVED`, `SOLD`, `EXPIRED`,
 * `REMOVED`, `REJECTED` per `00 §5`, `DEC-001 REC-05`, `10 §3`).
 */
export function transitionListing(
  listing: ListingSnapshot,
  command: ListingCommand,
  ctx: MachineContext,
): TransitionResult<ListingSnapshot, ListingSideEffect> {
  assertValidClock(ctx.now);
  const validityDays = getListingValidityDays(listing.modeKey, listing.categoryKey);
  const validityMs = validityDays * MS_PER_DAY;

  switch (command.type) {
    case 'EDIT': {
      const actor = assertListingOwner(listing, ctx);

      if (!isListingEditable(listing.status)) {
        throw DomainError.listingNotEditable(
          `Listing in status ${listing.status} cannot be edited`,
        );
      }

      if (
        command.categoryKey !== undefined &&
        command.categoryKey !== listing.categoryKey &&
        listing.publishedAt !== null
      ) {
        throw DomainError.validation('categoryKey is immutable once a listing has been published', [
          {
            field: 'categoryKey',
            issue: 'immutable_after_publish',
            message: 'Create a new listing instead of changing category on a published item',
          },
        ]);
      }

      if (command.attributesValid === false) {
        throw DomainError.validation('Listing attributes failed category schema validation', [
          {
            field: 'attributes',
            issue: 'schema_invalid',
            message: 'Attributes do not conform to category schema',
          },
        ]);
      }

      const nextCategoryKey = command.categoryKey ?? listing.categoryKey;
      const nextListingType = command.listingType ?? listing.listingType;
      const nextPriceInr = command.priceInr ?? listing.priceInr;
      const nextCondition =
        command.condition !== undefined ? command.condition : listing.condition;
      const nextTitle = command.title !== undefined ? command.title.trim() : listing.title;
      const nextDescription =
        command.description !== undefined ? command.description.trim() : listing.description;
      const nextReadyImages = command.readyImageCount ?? listing.readyImageCount;

      if (nextTitle.length === 0) {
        throw DomainError.validation('Listing title must not be empty', [
          { field: 'title', issue: 'required', message: 'Listing title is required' },
        ]);
      }

      // Unpublished drafts may stay incomplete; PUBLISH enforces every required field.
      const allowIncomplete = listing.status === 'DRAFT' || listing.status === 'REJECTED';

      assertValidListingPricingAndType({
        listingType: nextListingType,
        priceInr: nextPriceInr,
        modeKey: listing.modeKey,
        categoryKey: nextCategoryKey,
        allowIncomplete,
      });

      assertValidListingCondition({
        modeKey: listing.modeKey,
        categoryKey: nextCategoryKey,
        condition: nextCondition,
        allowIncomplete,
        ...(command.categorySchema !== undefined
          ? { requiresCondition: command.categorySchema.requiresCondition }
          : {}),
      });

      // On a category change keep only the old attributes that the new schema also accepts.
      const baseAttributes =
        nextCategoryKey !== listing.categoryKey && command.categorySchema
          ? validateListingAttributesAgainstSchema(
              listing.attributes,
              command.categorySchema,
              nextListingType,
            ).sanitizedAttributes
          : listing.attributes;
      const mergedAttributes = { ...baseAttributes, ...(command.attributes ?? {}) };
      const sanitizedAttrs = command.categorySchema
        ? allowIncomplete
          ? assertDraftAttributesMatchSchema(
              mergedAttributes,
              command.categorySchema,
              nextListingType,
            )
          : assertListingAttributesMatchSchema(
              mergedAttributes,
              command.categorySchema,
              nextListingType,
              { priceInr: nextPriceInr, condition: nextCondition },
            )
        : mergedAttributes;

      if (
        (listing.status === 'ACTIVE' ||
          listing.status === 'PAUSED' ||
          listing.status === 'RESERVED') &&
        nextReadyImages < 1
      ) {
        throw DomainError.invalidTransition(
          'Live listings must retain at least 1 READY photo',
        );
      }

      // Evaluate location or precision updates (`10 §19.3`)
      const nextExactLat = command.exactLat ?? listing.exactLat;
      const nextExactLng = command.exactLng ?? listing.exactLng;
      const nextPrecision = command.locationPrecision ?? listing.locationPrecision;
      assertValidCoordinates(nextExactLat, nextExactLng);

      const moveEval = evaluateLocationMove({
        oldLat: listing.exactLat,
        oldLng: listing.exactLng,
        newLat: nextExactLat,
        newLng: nextExactLng,
        currentPrecision: listing.locationPrecision,
        nextPrecision,
        currentFuzzEpoch: listing.fuzzEpoch,
      });

      let nextPublicLat = listing.publicLat;
      let nextPublicLng = listing.publicLng;
      const locationOrPrecisionChanged =
        nextExactLat !== listing.exactLat ||
        nextExactLng !== listing.exactLng ||
        nextPrecision !== listing.locationPrecision;

      if (locationOrPrecisionChanged) {
        if (nextPrecision === 'EXACT') {
          nextPublicLat = nextExactLat;
          nextPublicLng = nextExactLng;
        } else if (command.fuzzSecret !== undefined) {
          const computed = computePublicLocation({
            listingId: listing.id,
            exactLat: nextExactLat,
            exactLng: nextExactLng,
            precision: 'APPROXIMATE',
            fuzzSecret: command.fuzzSecret,
            fuzzEpoch: moveEval.nextFuzzEpoch,
          });
          nextPublicLat = computed.publicLat;
          nextPublicLng = computed.publicLng;
        }
      }

      let nextStatus: ListingStatus = listing.status;
      if (listing.status === 'REJECTED') {
        nextStatus = 'DRAFT';
      } else if (listing.status === 'ACTIVE' && command.prohibitedPrecheckHit) {
        nextStatus = 'PENDING_REVIEW';
      }

      const nextVersion = listing.version + 1;
      const events: DomainEvent[] = [];
      const effects: ListingSideEffect[] = [{ kind: 'BUST_LISTING_CACHE', listingId: listing.id }];

      if (listing.status === 'REJECTED') {
        events.push(
          createDomainEvent(
            'ListingReopenedAsDraft',
            { listingId: listing.id },
            {
              now: ctx.now,
              aggregateType: 'Listing',
              aggregateId: listing.id,
              actorId: actor.userId,
              ...(ctx.requestId !== undefined ? { requestId: ctx.requestId } : {}),
            },
          ),
        );
      }

      events.push(
        createDomainEvent(
          'ListingUpdated',
          { listingId: listing.id, version: nextVersion },
          {
            now: ctx.now,
            aggregateType: 'Listing',
            aggregateId: listing.id,
            actorId: actor.userId,
            ...(ctx.requestId !== undefined ? { requestId: ctx.requestId } : {}),
          },
        ),
      );

      if (nextPrecision !== listing.locationPrecision) {
        events.push(
          createDomainEvent(
            'LocationPrecisionChanged',
            { listingId: listing.id, precision: nextPrecision },
            {
              now: ctx.now,
              aggregateType: 'Listing',
              aggregateId: listing.id,
              actorId: actor.userId,
              ...(ctx.requestId !== undefined ? { requestId: ctx.requestId } : {}),
            },
          ),
        );
      }

      if (nextPriceInr !== listing.priceInr && listing.publishedAt !== null) {
        effects.push({
          kind: 'RECORD_PRICE_HISTORY',
          listingId: listing.id,
          oldPriceInr: listing.priceInr,
          newPriceInr: nextPriceInr,
        });
      }

      if (listing.status === 'ACTIVE' && nextStatus === 'PENDING_REVIEW') {
        events.push(
          createDomainEvent(
            'ListingQuarantined',
            {
              listingId: listing.id,
              riskScore: Math.max(listing.riskScore, RISK_AUTO_HOLD_THRESHOLD),
              reason: 'PROHIBITED_EDIT_PRECHECK',
            },
            {
              now: ctx.now,
              aggregateType: 'Listing',
              aggregateId: listing.id,
              actorId: actor.userId,
              ...(ctx.requestId !== undefined ? { requestId: ctx.requestId } : {}),
            },
          ),
        );
        effects.push(
          { kind: 'EMIT_SOCKET_STATUS_CHANGED', listingId: listing.id, status: 'PENDING_REVIEW' },
          { kind: 'ENQUEUE_QUEUE', queue: 'listing.risk_scan', listingId: listing.id, trigger: 'EDIT' },
        );
      } else if (nextStatus === 'ACTIVE') {
        effects.push(
          { kind: 'ENQUEUE_QUEUE', queue: 'listing.embed', listingId: listing.id },
          { kind: 'ENQUEUE_QUEUE', queue: 'listing.risk_scan', listingId: listing.id, trigger: 'EDIT' },
          { kind: 'ENQUEUE_QUEUE', queue: 'listing.price_eval', listingId: listing.id },
        );

        const priceDrop = detectPriceDropAlert({
          oldPriceInr: listing.priceInr,
          newPriceInr: nextPriceInr,
        });
        if (priceDrop.shouldAlert) {
          events.push(
            createDomainEvent(
              'ListingPriceDropped',
              {
                listingId: listing.id,
                oldPriceInr: listing.priceInr,
                newPriceInr: nextPriceInr,
              },
              {
                now: ctx.now,
                aggregateType: 'Listing',
                aggregateId: listing.id,
                actorId: actor.userId,
                ...(ctx.requestId !== undefined ? { requestId: ctx.requestId } : {}),
              },
            ),
          );
          effects.push({
            kind: 'ENQUEUE_QUEUE',
            queue: 'alerts.match',
            listingId: listing.id,
            trigger: 'PRICE_DROP',
          });
        } else if (moveEval.requiresServiceBoundaryRecheck || nextPrecision !== listing.locationPrecision) {
          effects.push({
            kind: 'ENQUEUE_QUEUE',
            queue: 'alerts.match',
            listingId: listing.id,
            trigger: 'LOCATION_CHANGED',
          });
        }
      }

      const nextState: ListingSnapshot = {
        ...listing,
        categoryKey: nextCategoryKey,
        listingType: nextListingType,
        status: nextStatus,
        title: nextTitle,
        description: nextDescription,
        priceInr: nextPriceInr,
        negotiable: command.negotiable ?? listing.negotiable,
        condition: nextCondition,
        attributes: Object.freeze(sanitizedAttrs),
        exactLat: nextExactLat,
        exactLng: nextExactLng,
        publicLat: nextPublicLat,
        publicLng: nextPublicLng,
        locationPrecision: nextPrecision,
        fuzzEpoch: moveEval.nextFuzzEpoch,
        readyImageCount: nextReadyImages,
        ...(nextStatus === 'PENDING_REVIEW' && command.prohibitedPrecheckHit
          ? {
              riskScore: Math.max(listing.riskScore, RISK_AUTO_HOLD_THRESHOLD),
              riskLevel: 'HIGH' as const,
            }
          : {}),
        version: nextVersion,
      };

      return createTransitionResult({
        state: nextState,
        events,
        effects,
      });
    }

    case 'PUBLISH': {
      const actor = assertListingOwner(listing, ctx);

      if (listing.status !== 'DRAFT') {
        throw DomainError.invalidTransition(
          `Cannot publish listing from status ${listing.status}`,
        );
      }

      if (!actor.phoneVerified) {
        throw DomainError.forbidden(
          'Phone OTP verification is required before publishing a listing',
        );
      }

      assertHasTitleForPublish(listing.title);

      assertValidListingPricingAndType({
        listingType: listing.listingType,
        priceInr: listing.priceInr,
        modeKey: listing.modeKey,
        categoryKey: listing.categoryKey,
      });

      assertValidListingCondition({
        modeKey: listing.modeKey,
        categoryKey: listing.categoryKey,
        condition: listing.condition,
        ...(command.quota.categorySchema !== undefined
          ? { requiresCondition: command.quota.categorySchema.requiresCondition }
          : {}),
      });

      if (command.quota.schemaValid === false) {
        throw DomainError.validation(
          'Listing attributes must satisfy all required category fields before publishing',
          [
            {
              field: 'attributes',
              issue: 'incomplete_schema',
              message: 'Complete all required category attributes before publishing',
            },
          ],
        );
      }

      const validatedAttrs = command.quota.categorySchema
        ? assertListingAttributesMatchSchema(
            listing.attributes,
            command.quota.categorySchema,
            listing.listingType,
            { priceInr: listing.priceInr, condition: listing.condition },
          )
        : listing.attributes;

      assertHasReadyPhotoForPublish(listing.readyImageCount);

      if (command.quota.inServiceBoundary === false) {
        throw DomainError.forbidden('Listing location must have valid coordinates within India');
      }

      assertActiveListingQuotaAvailable({
        activeListingsCount: command.quota.activeListingsCount,
        ...(command.quota.quotaTier !== undefined ? { quotaTier: command.quota.quotaTier } : {}),
        ...(actor.isPro !== undefined ? { isPro: actor.isPro } : {}),
        ...(command.quota.activeListingsLimit !== undefined
          ? { customLimit: command.quota.activeListingsLimit }
          : {}),
      });

      if (
        actor.accountCreatedAt !== undefined &&
        command.quota.publishesInLast24h !== undefined
      ) {
        assertNewAccountPublishQuotaAvailable({
          accountCreatedAt: actor.accountCreatedAt,
          now: ctx.now,
          publishesInLast24h: command.quota.publishesInLast24h,
        });
      }

      const effectiveRiskScore = command.quota.prePublishRiskScore ?? listing.riskScore;
      const holdForReview =
        Boolean(command.quota.requiresMandatoryReview) ||
        listing.modeKey === 'pets' ||
        effectiveRiskScore >= RISK_AUTO_HOLD_THRESHOLD;

      const targetStatus: ListingStatus = holdForReview ? 'PENDING_REVIEW' : 'ACTIVE';
      const publishedAt = listing.publishedAt ?? ctx.now;
      const expiresAt = new Date(ctx.now.getTime() + validityMs);

      const nextState: ListingSnapshot = {
        ...listing,
        status: targetStatus,
        attributes: Object.freeze({ ...validatedAttrs }),
        publishedAt,
        expiresAt,
        riskScore: effectiveRiskScore,
        riskLevel: deriveRiskLevel(effectiveRiskScore),
        version: listing.version + 1,
      };

      const event =
        targetStatus === 'ACTIVE'
          ? createDomainEvent(
              'ListingPublished',
              {
                listingId: listing.id,
                sellerId: listing.sellerId,
                categoryKey: listing.categoryKey,
                expiresAt: expiresAt.toISOString(),
              },
              {
                now: ctx.now,
                aggregateType: 'Listing',
                aggregateId: listing.id,
                actorId: actor.userId,
                ...(ctx.requestId !== undefined ? { requestId: ctx.requestId } : {}),
              },
            )
          : createDomainEvent(
              'ListingHeldForReview',
              {
                listingId: listing.id,
                sellerId: listing.sellerId,
                reason:
                  listing.modeKey === 'pets'
                    ? 'PETS_MANDATORY_REVIEW'
                    : effectiveRiskScore >= RISK_AUTO_HOLD_THRESHOLD
                      ? 'HIGH_RISK_PRECHECK'
                      : 'MANDATORY_POLICY_REVIEW',
              },
              {
                now: ctx.now,
                aggregateType: 'Listing',
                aggregateId: listing.id,
                actorId: actor.userId,
                ...(ctx.requestId !== undefined ? { requestId: ctx.requestId } : {}),
              },
            );

      const effects: ListingSideEffect[] =
        targetStatus === 'ACTIVE'
          ? [
              { kind: 'BUST_LISTING_CACHE', listingId: listing.id },
              { kind: 'EMIT_SOCKET_STATUS_CHANGED', listingId: listing.id, status: 'ACTIVE' },
              { kind: 'ENQUEUE_QUEUE', queue: 'listing.embed', listingId: listing.id },
              { kind: 'ENQUEUE_QUEUE', queue: 'listing.risk_scan', listingId: listing.id, trigger: 'PUBLISH' },
              { kind: 'ENQUEUE_QUEUE', queue: 'listing.price_eval', listingId: listing.id },
              { kind: 'ENQUEUE_QUEUE', queue: 'alerts.match', listingId: listing.id, trigger: 'NEW_MATCH' },
            ]
          : [
              { kind: 'BUST_LISTING_CACHE', listingId: listing.id },
              { kind: 'EMIT_SOCKET_STATUS_CHANGED', listingId: listing.id, status: 'PENDING_REVIEW' },
              { kind: 'ENQUEUE_QUEUE', queue: 'listing.risk_scan', listingId: listing.id, trigger: 'PUBLISH_HOLD' },
            ];

      return createTransitionResult({
        state: nextState,
        events: [event],
        effects,
      });
    }

    case 'PAUSE': {
      const actor = assertListingOwner(listing, ctx);

      if (listing.status !== 'ACTIVE') {
        throw DomainError.invalidTransition(
          `Only ACTIVE listings can be paused (current status: ${listing.status})`,
        );
      }

      if (command.hasAcceptedOffer || listing.reservedOfferId !== null) {
        throw DomainError.invalidTransition(
          'Cannot pause a listing while an accepted offer is active',
        );
      }

      // DEC-001 REC-05: Reversible seller pause preserving `expiresAt` unchanged!
      const nextState: ListingSnapshot = {
        ...listing,
        status: 'PAUSED',
        version: listing.version + 1,
      };

      const event = createDomainEvent(
        'ListingPaused',
        { listingId: listing.id },
        {
          now: ctx.now,
          aggregateType: 'Listing',
          aggregateId: listing.id,
          actorId: actor.userId,
          ...(ctx.requestId !== undefined ? { requestId: ctx.requestId } : {}),
        },
      );

      return createTransitionResult({
        state: nextState,
        events: [event],
        effects: [
          { kind: 'BUST_LISTING_CACHE', listingId: listing.id },
          { kind: 'EMIT_SOCKET_STATUS_CHANGED', listingId: listing.id, status: 'PAUSED' },
        ],
      });
    }

    case 'RESUME': {
      const actor = assertListingOwner(listing, ctx);

      if (listing.status !== 'PAUSED') {
        throw DomainError.invalidTransition(
          `Only PAUSED listings can be resumed (current status: ${listing.status})`,
        );
      }

      if (listing.expiresAt === null || listing.expiresAt.getTime() <= ctx.now.getTime()) {
        throw DomainError.invalidTransition(
          'Paused listing validity has expired; renew the listing instead of resuming',
        );
      }

      assertHasReadyPhotoForPublish(listing.readyImageCount);

      assertActiveListingQuotaAvailable({
        activeListingsCount: command.activeListingsCount,
        ...(command.quotaTier !== undefined ? { quotaTier: command.quotaTier } : {}),
        ...(actor.isPro !== undefined ? { isPro: actor.isPro } : {}),
        ...(command.activeListingsLimit !== undefined
          ? { customLimit: command.activeListingsLimit }
          : {}),
      });

      const nextState: ListingSnapshot = {
        ...listing,
        status: 'ACTIVE',
        version: listing.version + 1,
      };

      const event = createDomainEvent(
        'ListingResumed',
        { listingId: listing.id },
        {
          now: ctx.now,
          aggregateType: 'Listing',
          aggregateId: listing.id,
          actorId: actor.userId,
          ...(ctx.requestId !== undefined ? { requestId: ctx.requestId } : {}),
        },
      );

      return createTransitionResult({
        state: nextState,
        events: [event],
        effects: [
          { kind: 'BUST_LISTING_CACHE', listingId: listing.id },
          { kind: 'EMIT_SOCKET_STATUS_CHANGED', listingId: listing.id, status: 'ACTIVE' },
          { kind: 'ENQUEUE_QUEUE', queue: 'listing.risk_scan', listingId: listing.id, trigger: 'RESUME' },
        ],
      });
    }

    case 'RESERVE': {
      const actor = resolveActor(ctx);
      if (actor.kind !== 'SYSTEM_WORKER') {
        assertListingOwner(listing, ctx);
      }

      if (listing.status !== 'ACTIVE') {
        throw DomainError.invalidTransition(
          `Cannot reserve listing in status ${listing.status}`,
        );
      }

      const holdHours = command.hours ?? 48;
      if (!Number.isInteger(holdHours) || holdHours < 1 || holdHours > 72) {
        throw DomainError.validation('Reservation duration must be an integer between 1 and 72 hours', [
          {
            field: 'hours',
            issue: 'out_of_range',
            message: 'Reservation hold hours must be in 1..72',
          },
        ]);
      }

      const reservedUntil = new Date(ctx.now.getTime() + holdHours * MS_PER_HOUR);
      const nextState: ListingSnapshot = {
        ...listing,
        status: 'RESERVED',
        reservedUntil,
        reservedOfferId: command.acceptedOfferId ?? null,
        version: listing.version + 1,
      };

      const event = createDomainEvent(
        'ListingReserved',
        {
          listingId: listing.id,
          ...(command.acceptedOfferId !== undefined
            ? { acceptedOfferId: command.acceptedOfferId }
            : {}),
        },
        {
          now: ctx.now,
          aggregateType: 'Listing',
          aggregateId: listing.id,
          ...(actor.userId !== undefined ? { actorId: actor.userId } : {}),
          ...(ctx.requestId !== undefined ? { requestId: ctx.requestId } : {}),
        },
      );

      const effects: ListingSideEffect[] = [
        { kind: 'BUST_LISTING_CACHE', listingId: listing.id },
        { kind: 'EMIT_SOCKET_STATUS_CHANGED', listingId: listing.id, status: 'RESERVED' },
      ];
      if (command.acceptedOfferId !== undefined) {
        effects.push({
          kind: 'DECLINE_OPEN_OFFERS',
          listingId: listing.id,
          exceptOfferId: command.acceptedOfferId,
        });
      }

      return createTransitionResult({
        state: nextState,
        events: [event],
        effects,
      });
    }

    case 'RELEASE_RESERVATION': {
      const actor = assertListingOwner(listing, ctx);

      if (listing.status !== 'RESERVED') {
        throw DomainError.invalidTransition(
          `Cannot release reservation from status ${listing.status}`,
        );
      }

      if (listing.expiresAt !== null && listing.expiresAt.getTime() <= ctx.now.getTime()) {
        throw DomainError.invalidTransition(
          'Listing validity expired while reserved; expire or renew listing instead',
        );
      }

      const nextState: ListingSnapshot = {
        ...listing,
        status: 'ACTIVE',
        reservedUntil: null,
        reservedOfferId: null,
        version: listing.version + 1,
      };

      const event = createDomainEvent(
        'ListingReservationReleased',
        { listingId: listing.id },
        {
          now: ctx.now,
          aggregateType: 'Listing',
          aggregateId: listing.id,
          actorId: actor.userId,
          ...(ctx.requestId !== undefined ? { requestId: ctx.requestId } : {}),
        },
      );

      return createTransitionResult({
        state: nextState,
        events: [event],
        effects: [
          { kind: 'BUST_LISTING_CACHE', listingId: listing.id },
          { kind: 'EMIT_SOCKET_STATUS_CHANGED', listingId: listing.id, status: 'ACTIVE' },
          { kind: 'CANCEL_RESERVED_DEAL_CONVERSATION', listingId: listing.id },
        ],
      });
    }

    case 'MARK_SOLD': {
      const actor = assertListingOwner(listing, ctx);

      if (listing.status !== 'ACTIVE' && listing.status !== 'RESERVED') {
        throw DomainError.invalidTransition(
          `Cannot mark listing SOLD from status ${listing.status}`,
        );
      }

      const nextState: ListingSnapshot = {
        ...listing,
        status: 'SOLD',
        soldAt: ctx.now,
        reservedUntil: null,
        boostedUntil: null,
        boostPlan: null,
        version: listing.version + 1,
      };

      const event = createDomainEvent(
        'ListingMarkedSold',
        {
          listingId: listing.id,
          ...(command.buyerConversationId !== undefined
            ? { buyerConversationId: command.buyerConversationId }
            : {}),
        },
        {
          now: ctx.now,
          aggregateType: 'Listing',
          aggregateId: listing.id,
          actorId: actor.userId,
          ...(ctx.requestId !== undefined ? { requestId: ctx.requestId } : {}),
        },
      );

      const effects: ListingSideEffect[] = [
        { kind: 'BUST_LISTING_CACHE', listingId: listing.id },
        { kind: 'EMIT_SOCKET_STATUS_CHANGED', listingId: listing.id, status: 'SOLD' },
        { kind: 'DECLINE_OPEN_OFFERS', listingId: listing.id },
        {
          kind: 'CANCEL_OPEN_VISITS',
          listingId: listing.id,
          ...(command.buyerConversationId !== undefined
            ? { exceptConversationId: command.buyerConversationId }
            : {}),
        },
        { kind: 'TERMINATE_ACTIVE_BOOST', listingId: listing.id },
        { kind: 'NOTIFY_WATCHERS_SOLD', listingId: listing.id },
      ];

      if (command.buyerConversationId !== undefined) {
        effects.push({
          kind: 'COMPLETE_DEAL_CONVERSATION',
          conversationId: command.buyerConversationId,
        });
      }

      return createTransitionResult({
        state: nextState,
        events: [event],
        effects,
      });
    }

    case 'RENEW': {
      const actor = assertListingOwner(listing, ctx);

      if (
        !isListingEligibleForRenew({
          status: listing.status,
          expiresAt: listing.expiresAt,
          deletedAt: listing.deletedAt,
          now: ctx.now,
        })
      ) {
        throw DomainError.invalidTransition(
          'Listing can only be renewed when EXPIRED or within 7 days before expiry',
        );
      }

      assertHasReadyPhotoForPublish(listing.readyImageCount);

      // Re-entering ACTIVE from EXPIRED consumes an active listing slot (`10 §3.3`)
      if (listing.status === 'EXPIRED') {
        assertActiveListingQuotaAvailable({
          activeListingsCount: command.activeListingsCount,
          ...(command.quotaTier !== undefined ? { quotaTier: command.quotaTier } : {}),
          ...(actor.isPro !== undefined ? { isPro: actor.isPro } : {}),
          ...(command.activeListingsLimit !== undefined
            ? { customLimit: command.activeListingsLimit }
            : {}),
        });
      }

      const anchorMs = Math.max(
        ctx.now.getTime(),
        listing.expiresAt !== null ? listing.expiresAt.getTime() : ctx.now.getTime(),
      );
      const nextExpiresAt = new Date(anchorMs + validityMs);

      const nextState: ListingSnapshot = {
        ...listing,
        status: 'ACTIVE',
        expiresAt: nextExpiresAt,
        version: listing.version + 1,
      };

      const event = createDomainEvent(
        'ListingRenewed',
        {
          listingId: listing.id,
          expiresAt: nextExpiresAt.toISOString(),
        },
        {
          now: ctx.now,
          aggregateType: 'Listing',
          aggregateId: listing.id,
          actorId: actor.userId,
          ...(ctx.requestId !== undefined ? { requestId: ctx.requestId } : {}),
        },
      );

      return createTransitionResult({
        state: nextState,
        events: [event],
        effects: [
          { kind: 'BUST_LISTING_CACHE', listingId: listing.id },
          { kind: 'EMIT_SOCKET_STATUS_CHANGED', listingId: listing.id, status: 'ACTIVE' },
          { kind: 'ENQUEUE_QUEUE', queue: 'listing.risk_scan', listingId: listing.id, trigger: 'RENEW' },
          { kind: 'ENQUEUE_QUEUE', queue: 'intel.aggregate', listingId: listing.id },
        ],
      });
    }

    case 'EXPIRE': {
      const actor = resolveActor(ctx);
      if (actor.kind !== 'SYSTEM_WORKER') {
        throw DomainError.forbidden('Only SYSTEM_WORKER can expire listings');
      }

      if (
        listing.status !== 'ACTIVE' &&
        listing.status !== 'PAUSED' &&
        listing.status !== 'RESERVED'
      ) {
        throw DomainError.invalidTransition(
          `Cannot expire listing in status ${listing.status}`,
        );
      }

      if (listing.expiresAt === null || listing.expiresAt.getTime() > ctx.now.getTime()) {
        throw DomainError.invalidTransition('Listing expiresAt is still in the future');
      }

      const nextState: ListingSnapshot = {
        ...listing,
        status: 'EXPIRED',
        reservedUntil: null,
        reservedOfferId: null,
        version: listing.version + 1,
      };

      const event = createDomainEvent(
        'ListingExpired',
        { listingId: listing.id },
        {
          now: ctx.now,
          aggregateType: 'Listing',
          aggregateId: listing.id,
          ...(ctx.requestId !== undefined ? { requestId: ctx.requestId } : {}),
        },
      );

      return createTransitionResult({
        state: nextState,
        events: [event],
        effects: [
          { kind: 'BUST_LISTING_CACHE', listingId: listing.id },
          { kind: 'EMIT_SOCKET_STATUS_CHANGED', listingId: listing.id, status: 'EXPIRED' },
          { kind: 'DECLINE_OPEN_OFFERS', listingId: listing.id },
          {
            kind: 'ENQUEUE_NOTIFICATION',
            userId: listing.sellerId,
            notificationType: 'LISTING_EXPIRED',
          },
        ],
      });
    }

    case 'AUTO_QUARANTINE': {
      const actor = resolveActor(ctx);
      if (actor.kind !== 'SYSTEM_WORKER') {
        throw DomainError.forbidden('Only SYSTEM_WORKER can trigger auto-quarantine');
      }

      if (listing.status !== 'ACTIVE') {
        throw DomainError.invalidTransition(
          `Auto-quarantine applies to ACTIVE listings (current: ${listing.status})`,
        );
      }

      const verifiedReports = command.verifiedReports24h ?? 0;
      if (
        command.riskScore < RISK_AUTO_HOLD_THRESHOLD &&
        verifiedReports < VERIFIED_REPORTS_AUTO_HOLD_THRESHOLD
      ) {
        throw DomainError.invalidTransition(
          'Risk score (< 80) and verified reports (< 3) are below auto-quarantine threshold',
        );
      }

      const cappedScore = Math.min(100, Math.max(listing.riskScore, command.riskScore, 80));
      const nextState: ListingSnapshot = {
        ...listing,
        status: 'PENDING_REVIEW',
        riskScore: cappedScore,
        riskLevel: 'HIGH',
        version: listing.version + 1,
      };

      const event = createDomainEvent(
        'ListingQuarantined',
        {
          listingId: listing.id,
          riskScore: cappedScore,
          reason: command.reason,
        },
        {
          now: ctx.now,
          aggregateType: 'Listing',
          aggregateId: listing.id,
          ...(ctx.requestId !== undefined ? { requestId: ctx.requestId } : {}),
        },
      );

      return createTransitionResult({
        state: nextState,
        events: [event],
        effects: [
          { kind: 'BUST_LISTING_CACHE', listingId: listing.id },
          { kind: 'EMIT_SOCKET_STATUS_CHANGED', listingId: listing.id, status: 'PENDING_REVIEW' },
          {
            kind: 'ENQUEUE_NOTIFICATION',
            userId: listing.sellerId,
            notificationType: 'SYSTEM',
          },
        ],
      });
    }

    case 'MODERATE': {
      const moderator = assertModeratorOrAdmin(ctx);
      const reasonCode = command.reasonCode.trim();
      if (reasonCode.length === 0) {
        throw DomainError.validation('Moderation action requires a non-empty reasonCode', [
          { field: 'reasonCode', issue: 'required', message: 'reasonCode is required' },
        ]);
      }

      if (command.action === 'APPROVE') {
        if (listing.status !== 'PENDING_REVIEW') {
          throw DomainError.invalidTransition(
            `MODERATE APPROVE requires PENDING_REVIEW status (current: ${listing.status})`,
          );
        }

        const publishedAt = listing.publishedAt ?? ctx.now;
        const expiresAt =
          listing.expiresAt !== null && listing.expiresAt.getTime() > ctx.now.getTime()
            ? listing.expiresAt
            : new Date(ctx.now.getTime() + validityMs);

        const nextState: ListingSnapshot = {
          ...listing,
          status: 'ACTIVE',
          publishedAt,
          expiresAt,
          riskLevel: listing.riskLevel === 'HIGH' ? 'LOW' : listing.riskLevel,
          riskScore: listing.riskScore >= RISK_AUTO_HOLD_THRESHOLD ? 0 : listing.riskScore,
          version: listing.version + 1,
        };

        const event = createDomainEvent(
          'ListingApproved',
          { listingId: listing.id, moderatorId: moderator.userId },
          {
            now: ctx.now,
            aggregateType: 'Listing',
            aggregateId: listing.id,
            actorId: moderator.userId,
            ...(ctx.requestId !== undefined ? { requestId: ctx.requestId } : {}),
          },
        );

        return createTransitionResult({
          state: nextState,
          events: [event],
          effects: [
            { kind: 'BUST_LISTING_CACHE', listingId: listing.id },
            { kind: 'EMIT_SOCKET_STATUS_CHANGED', listingId: listing.id, status: 'ACTIVE' },
            {
              kind: 'RECORD_MODERATION_ACTION',
              targetListingId: listing.id,
              moderatorId: moderator.userId,
              actionType: 'APPROVE',
              reasonCode,
            },
            { kind: 'ENQUEUE_QUEUE', queue: 'listing.embed', listingId: listing.id },
            { kind: 'ENQUEUE_QUEUE', queue: 'alerts.match', listingId: listing.id, trigger: 'MOD_APPROVED' },
            {
              kind: 'ENQUEUE_NOTIFICATION',
              userId: listing.sellerId,
              notificationType: 'LISTING_APPROVED',
            },
          ],
        });
      }

      if (command.action === 'REJECT') {
        if (listing.status !== 'PENDING_REVIEW') {
          throw DomainError.invalidTransition(
            `MODERATE REJECT requires PENDING_REVIEW status (current: ${listing.status})`,
          );
        }

        const nextState: ListingSnapshot = {
          ...listing,
          status: 'REJECTED',
          version: listing.version + 1,
        };

        const event = createDomainEvent(
          'ListingRejected',
          {
            listingId: listing.id,
            moderatorId: moderator.userId,
            reasonCode,
          },
          {
            now: ctx.now,
            aggregateType: 'Listing',
            aggregateId: listing.id,
            actorId: moderator.userId,
            ...(ctx.requestId !== undefined ? { requestId: ctx.requestId } : {}),
          },
        );

        return createTransitionResult({
          state: nextState,
          events: [event],
          effects: [
            { kind: 'BUST_LISTING_CACHE', listingId: listing.id },
            { kind: 'EMIT_SOCKET_STATUS_CHANGED', listingId: listing.id, status: 'REJECTED' },
            {
              kind: 'RECORD_MODERATION_ACTION',
              targetListingId: listing.id,
              moderatorId: moderator.userId,
              actionType: 'REJECT',
              reasonCode,
            },
            {
              kind: 'ENQUEUE_NOTIFICATION',
              userId: listing.sellerId,
              notificationType: 'LISTING_REJECTED',
            },
          ],
        });
      }

      if (command.action === 'REMOVE') {
        if (listing.status === 'REMOVED') {
          throw DomainError.invalidTransition('Listing is already REMOVED');
        }

        const nextState: ListingSnapshot = {
          ...listing,
          status: 'REMOVED',
          deletedAt: ctx.now,
          reservedUntil: null,
          reservedOfferId: null,
          boostedUntil: null,
          boostPlan: null,
          version: listing.version + 1,
        };

        const event = createDomainEvent(
          'ListingRemoved',
          { listingId: listing.id, byModerator: true },
          {
            now: ctx.now,
            aggregateType: 'Listing',
            aggregateId: listing.id,
            actorId: moderator.userId,
            ...(ctx.requestId !== undefined ? { requestId: ctx.requestId } : {}),
          },
        );

        return createTransitionResult({
          state: nextState,
          events: [event],
          effects: [
            { kind: 'BUST_LISTING_CACHE', listingId: listing.id },
            { kind: 'EMIT_SOCKET_STATUS_CHANGED', listingId: listing.id, status: 'REMOVED' },
            { kind: 'DECLINE_OPEN_OFFERS', listingId: listing.id },
            { kind: 'CANCEL_OPEN_VISITS', listingId: listing.id },
            { kind: 'TERMINATE_ACTIVE_BOOST', listingId: listing.id },
            {
              kind: 'RECORD_MODERATION_ACTION',
              targetListingId: listing.id,
              moderatorId: moderator.userId,
              actionType: 'REMOVE',
              reasonCode,
            },
            {
              kind: 'ENQUEUE_NOTIFICATION',
              userId: listing.sellerId,
              notificationType: 'LISTING_REJECTED',
            },
          ],
        });
      }

      // command.action === 'RESTORE'
      if (listing.status !== 'REMOVED') {
        throw DomainError.invalidTransition(
          `MODERATE RESTORE requires REMOVED status (current: ${listing.status})`,
        );
      }
      if (command.sellerStatus !== undefined && command.sellerStatus !== 'ACTIVE') {
        throw DomainError.invalidTransition(
          `Cannot restore listing while seller status is ${command.sellerStatus}`,
        );
      }

      const canRestoreActive =
        listing.expiresAt !== null &&
        listing.expiresAt.getTime() > ctx.now.getTime() &&
        listing.readyImageCount >= 1;
      const targetStatus: ListingStatus = canRestoreActive ? 'ACTIVE' : 'DRAFT';

      const nextState: ListingSnapshot = {
        ...listing,
        status: targetStatus,
        deletedAt: null,
        version: listing.version + 1,
      };

      const event = createDomainEvent(
        'ListingRestored',
        { listingId: listing.id, targetStatus },
        {
          now: ctx.now,
          aggregateType: 'Listing',
          aggregateId: listing.id,
          actorId: moderator.userId,
          ...(ctx.requestId !== undefined ? { requestId: ctx.requestId } : {}),
        },
      );

      return createTransitionResult({
        state: nextState,
        events: [event],
        effects: [
          { kind: 'BUST_LISTING_CACHE', listingId: listing.id },
          { kind: 'EMIT_SOCKET_STATUS_CHANGED', listingId: listing.id, status: targetStatus },
          {
            kind: 'RECORD_MODERATION_ACTION',
            targetListingId: listing.id,
            moderatorId: moderator.userId,
            actionType: 'RESTORE',
            reasonCode,
          },
          {
            kind: 'ENQUEUE_NOTIFICATION',
            userId: listing.sellerId,
            notificationType: 'LISTING_APPROVED',
          },
        ],
      });
    }

    case 'REMOVE': {
      const actor = assertListingOwner(listing, ctx);

      if (listing.status === 'SOLD') {
        throw DomainError.listingNotEditable('SOLD listings cannot be deleted by owner');
      }
      if (listing.status === 'REMOVED') {
        throw DomainError.invalidTransition('Listing is already REMOVED');
      }

      const nextState: ListingSnapshot = {
        ...listing,
        status: 'REMOVED',
        deletedAt: ctx.now,
        reservedUntil: null,
        reservedOfferId: null,
        boostedUntil: null,
        boostPlan: null,
        version: listing.version + 1,
      };

      const event = createDomainEvent(
        'ListingRemoved',
        { listingId: listing.id, byModerator: false },
        {
          now: ctx.now,
          aggregateType: 'Listing',
          aggregateId: listing.id,
          actorId: actor.userId,
          ...(ctx.requestId !== undefined ? { requestId: ctx.requestId } : {}),
        },
      );

      return createTransitionResult({
        state: nextState,
        events: [event],
        effects: [
          { kind: 'BUST_LISTING_CACHE', listingId: listing.id },
          { kind: 'EMIT_SOCKET_STATUS_CHANGED', listingId: listing.id, status: 'REMOVED' },
          { kind: 'DECLINE_OPEN_OFFERS', listingId: listing.id },
          { kind: 'CANCEL_OPEN_VISITS', listingId: listing.id },
          { kind: 'TERMINATE_ACTIVE_BOOST', listingId: listing.id },
        ],
      });
    }
  }
}

