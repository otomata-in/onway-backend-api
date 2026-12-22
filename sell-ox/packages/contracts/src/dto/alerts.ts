import { z } from 'zod';
import { CATEGORY_KEY_REGEX } from '../categorySchema.js';
import {
  AlertFrequencySchema,
  ModeKeySchema,
  NotificationTypeSchema,
} from '../enums.js';
import {
  DEFAULT_PAGE_LIMIT,
  GeoPointSchema,
  GeoPolygonSchema,
  InrAmountSchema,
  MAX_PAGE_LIMIT,
} from '../envelopes.js';
import { ListingCardDtoSchema } from './listings.js';

// ============================================================================
// Watchlist, Saved Searches & In-App Notifications DTOs
// (00 §5, 00 §7, 04 §1.7, 04 §2.8, DEC-001 REC-02, 09 §7–8)
// ============================================================================

/** Canonical saved search quota caps ratified in `DEC-001 REC-02` (`04 §2.8`). */
export const MAX_SAVED_SEARCHES_FREE = 25;
export const MAX_SAVED_SEARCHES_PRO = 100;

// ============================================================================
// 1. Watchlist (`GET /v1/watchlist`, `PUT|DELETE /v1/watchlist/:listingId`)
// ============================================================================

export const WatchlistListingParamSchema = z.object({
  listingId: z.string().uuid(),
});
export type WatchlistListingParam = z.infer<typeof WatchlistListingParamSchema>;

export const WatchlistItemDtoSchema = z.object({
  listingId: z.string().uuid(),
  priceAtWatchInr: InrAmountSchema,
  currentPriceInr: InrAmountSchema,
  priceDropInr: InrAmountSchema,
  priceDropPct: z.number().finite().min(0).max(100),
  notifyOnPriceDrop: z.boolean().default(true).optional(),
  watchedAt: z.string().datetime(),
  listing: ListingCardDtoSchema,
});
export type WatchlistItemDto = z.infer<typeof WatchlistItemDtoSchema>;

export const WatchUpsertResponseSchema = z.object({
  listingId: z.string().uuid(),
  priceAtWatchInr: InrAmountSchema,
  watchedAt: z.string().datetime(),
});
export type WatchUpsertResponse = z.infer<typeof WatchUpsertResponseSchema>;

export const WatchRemoveResponseSchema = z.object({
  removed: z.boolean(),
});
export type WatchRemoveResponse = z.infer<typeof WatchRemoveResponseSchema>;

// ============================================================================
// 2. Saved Searches (`GET|POST|PATCH|DELETE /v1/saved-searches` — DEC-001: 25/100)
// ============================================================================

export const SavedSearchIdParamSchema = z.object({
  id: z.string().uuid(),
});
export type SavedSearchIdParam = z.infer<typeof SavedSearchIdParamSchema>;

export const CreateSavedSearchBodySchema = z
  .object({
    name: z.string().trim().min(1).max(80),
    modeKey: ModeKeySchema,
    categoryKey: z.string().regex(CATEGORY_KEY_REGEX).nullable().optional(),
    queryText: z.string().trim().max(200).nullable().optional(),
    filtersJson: z.record(z.string(), z.unknown()).default({}),
    center: GeoPointSchema.nullable().optional(),
    radiusKm: z.number().finite().min(1).max(100).nullable().optional(),
    polygon: GeoPolygonSchema.nullable().optional(),
    alertFrequency: AlertFrequencySchema.default('INSTANT'),
  })
  .superRefine((body, ctx) => {
    const hasPolygon = body.polygon !== undefined && body.polygon !== null;
    const hasCenter = body.center !== undefined && body.center !== null;
    const hasRadius = body.radiusKm !== undefined && body.radiusKm !== null;

    if (hasCenter !== hasRadius) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        path: [hasCenter ? 'radiusKm' : 'center'],
        message: 'center and radiusKm must both be provided together',
      });
      return;
    }

    if (!hasPolygon && !(hasCenter && hasRadius)) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        path: ['center'],
        message: 'Provide either polygon or center + radiusKm',
      });
    }
  });
export type CreateSavedSearchBody = z.infer<typeof CreateSavedSearchBodySchema>;

export const UpdateSavedSearchBodySchema = z
  .object({
    name: z.string().trim().min(1).max(80).optional(),
    categoryKey: z.string().regex(CATEGORY_KEY_REGEX).nullable().optional(),
    queryText: z.string().trim().max(200).nullable().optional(),
    filtersJson: z.record(z.string(), z.unknown()).optional(),
    center: GeoPointSchema.nullable().optional(),
    radiusKm: z.number().finite().min(1).max(100).nullable().optional(),
    polygon: GeoPolygonSchema.nullable().optional(),
    alertFrequency: AlertFrequencySchema.optional(),
    isPaused: z.boolean().optional(),
    expectedVersion: z.number().int().positive().optional(),
  })
  .superRefine((body, ctx) => {
    const centerSet = body.center !== undefined;
    const radiusSet = body.radiusKm !== undefined;
    if (centerSet || radiusSet) {
      const centerNonNull = body.center !== undefined && body.center !== null;
      const radiusNonNull =
        body.radiusKm !== undefined && body.radiusKm !== null;
      if (centerSet && radiusSet && centerNonNull !== radiusNonNull) {
        ctx.addIssue({
          code: z.ZodIssueCode.custom,
          path: [centerNonNull ? 'radiusKm' : 'center'],
          message: 'center and radiusKm must either both be set or both be null',
        });
      }
    }
  });
export type UpdateSavedSearchBody = z.infer<typeof UpdateSavedSearchBodySchema>;

export const SavedSearchDtoSchema = z.object({
  id: z.string().uuid(),
  name: z.string().min(1).max(80),
  modeKey: ModeKeySchema,
  categoryKey: z.string().regex(CATEGORY_KEY_REGEX).nullable(),
  queryText: z.string().nullable().optional(),
  filtersJson: z.record(z.string(), z.unknown()),
  center: GeoPointSchema.nullable(),
  radiusKm: z.number().finite().min(1).max(100).nullable(),
  polygon: GeoPolygonSchema.nullable(),
  alertFrequency: AlertFrequencySchema,
  isPaused: z.boolean().default(false),
  unreadMatchesCount: z.number().int().min(0),
  lastMatchedAt: z.string().datetime().nullable(),
  createdAt: z.string().datetime(),
  updatedAt: z.string().datetime().optional(),
});
export type SavedSearchDto = z.infer<typeof SavedSearchDtoSchema>;

export const DeleteSavedSearchResponseSchema = z.object({
  deleted: z.boolean(),
});
export type DeleteSavedSearchResponse = z.infer<
  typeof DeleteSavedSearchResponseSchema
>;

// ============================================================================
// 3. In-App Notifications (`GET /v1/notifications`, `POST /v1/notifications/read`)
// ============================================================================

export const NotificationsQuerySchema = z.object({
  unreadOnly: z
    .preprocess(
      (val) =>
        val === 'true' || val === true
          ? true
          : val === 'false' || val === false
            ? false
            : val,
      z.boolean(),
    )
    .default(false),
  type: NotificationTypeSchema.optional(),
  limit: z.coerce
    .number()
    .int()
    .min(1)
    .max(MAX_PAGE_LIMIT)
    .default(DEFAULT_PAGE_LIMIT),
  cursor: z.string().min(1).max(512).optional(),
});
export type NotificationsQuery = z.infer<typeof NotificationsQuerySchema>;

export const NotificationDtoSchema = z.object({
  id: z.string().uuid(),
  type: NotificationTypeSchema,
  title: z.string().min(1),
  body: z.string().min(1),
  deepLink: z.string().startsWith('sellox://').nullable(),
  entityType: z.string().min(1).nullable().optional(),
  entityId: z.string().min(1).nullable().optional(),
  isRead: z.boolean(),
  readAt: z.string().datetime().nullable().optional(),
  createdAt: z.string().datetime(),
});
export type NotificationDto = z.infer<typeof NotificationDtoSchema>;

export const MarkNotificationsReadBodySchema = z
  .object({
    all: z.boolean().optional(),
    notificationIds: z.array(z.string().uuid()).min(1).max(100).optional(),
  })
  .superRefine((body, ctx) => {
    const hasIds =
      body.notificationIds !== undefined && body.notificationIds.length > 0;
    if (body.all !== true && !hasIds) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        path: ['notificationIds'],
        message:
          'Provide either { all: true } or at least one UUID in notificationIds',
      });
    }
  });
export type MarkNotificationsReadBody = z.infer<
  typeof MarkNotificationsReadBodySchema
>;

export const MarkNotificationsReadResponseSchema = z.object({
  markedCount: z.number().int().min(0),
  unreadCount: z.number().int().min(0),
});
export type MarkNotificationsReadResponse = z.infer<
  typeof MarkNotificationsReadResponseSchema
>;

export const UnreadCountDtoSchema = z.object({
  unreadNotifications: z.number().int().min(0),
  pendingAgentActions: z.number().int().min(0),
  unreadMessages: z.number().int().min(0),
});
export type UnreadCountDto = z.infer<typeof UnreadCountDtoSchema>;
